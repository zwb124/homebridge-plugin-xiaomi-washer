'use strict';
const { MiotWasherClient } = require('./miot-client');
const { RUN_STATUS, MODE_NAMES } = require('./miot-spec');
const COMPLETION_CONFIRMATIONS = 2;
const READ_PROPERTIES = ['mode', 'fault', 'doorState', 'leftTime', 'runStatus', 'status', 'targetTemperature', 'rinseTimes', 'spinSpeed', 'dryingLevel'];

class WasherAccessory {
  constructor(platform, definition) {
    this.platform = platform;
    this.log = platform.log;
    this.api = platform.api;
    this.definition = definition;
    this.client = new MiotWasherClient({ address: platform.config.address, token: platform.config.token, log: this.log });
    this.timer = null;
    this.refreshInProgress = false;
    this.stopped = false;
    this.lastState = {};
    this.completionConfirmations = 0;
    this.completed = false;
    this.readyToHang = false;
    this.accessory = null;
  }

  async initialize() {
    const { platformAccessory, hap } = this.api;
    const { Service, Characteristic, uuid } = hap;
    const identity = this.platform.config.deviceId || this.platform.config.address;
    const id = uuid.generate('xiaomi-washer-' + this.definition.key + '-' + identity);
    this.accessory = this.platform.getCachedAccessory(id) || new platformAccessory(this.definition.name, id);
    this.accessory.displayName = this.definition.name;
    this.accessory.category = hap.Categories.SENSOR;
    this.accessory.getService(Service.AccessoryInformation)
      .setCharacteristic(Characteristic.Manufacturer, 'Xiaomi')
      .setCharacteristic(Characteristic.Model, 'Mijia Dual-Zone Washer Dryer')
      .setCharacteristic(Characteristic.SerialNumber, this.definition.key + '-' + identity);
    this.addReadyToHangSensor(Service, Characteristic);
    await this.client.connect();
    await this.refresh();
    this.scheduleNextPoll();
    this.api.on('shutdown', () => {
      this.stopped = true;
      if (this.timer) clearTimeout(this.timer);
      this.client.destroy().catch(() => undefined);
    });
    if (!this.platform.getCachedAccessory(id)) this.platform.registerAccessory(this.accessory);
    this.log.info('%s initialized', this.definition.name);
  }

  getNextPollInterval() {
    const runStatus = this.lastState.runStatus;

    // Active washing: detect state transitions within about 10 seconds.
    if (Number.isInteger(runStatus) && runStatus >= 1 && runStatus <= 14) return 10000;

    // Completion confirmation and waiting for the door: keep updates responsive.
    if (runStatus === 15 && !this.completed) return 5000;
    if (this.completed && !this.readyToHang) return 5000;

    // Once triggered, or while idle, reduce background MIoT traffic.
    if (this.readyToHang) return 60000;
    return 15000;
  }

  scheduleNextPoll() {
    if (this.stopped) return;
    if (this.timer) clearTimeout(this.timer);

    this.timer = setTimeout(async () => {
      if (this.refreshInProgress || this.stopped) return;
      this.refreshInProgress = true;
      try {
        await this.refresh();
      } catch (error) {
        this.log.warn('%s update failed: %s', this.definition.name, error.message);
      } finally {
        this.refreshInProgress = false;
        this.scheduleNextPoll();
      }
    }, this.getNextPollInterval());
  }

  addReadyToHangSensor(Service, Characteristic) {
    // Remove the previous running, completion, and door services from cached accessories.
    for (const service of this.accessory.services.slice()) {
      if (service.UUID === Service.OccupancySensor.UUID || service.UUID === Service.ContactSensor.UUID) {
        this.accessory.removeService(service);
      }
    }

    const sensor = this.accessory.addService(
      Service.OccupancySensor,
      this.definition.name,
      'ready-to-hang'
    );
    sensor.setCharacteristic(Characteristic.Name, this.definition.name);
    sensor.getCharacteristic(Characteristic.OccupancyDetected).onGet(() =>
      this.readyToHang
        ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
        : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED);
  }

  updateCompletionState(runStatus) {
    if (runStatus === 15) {
      this.completionConfirmations += 1;
      if (this.completionConfirmations >= COMPLETION_CONFIRMATIONS && !this.completed) {
        this.completed = true;
        this.log.info('%s 洗衣已完成', this.definition.name);
      }
      return;
    }
    if (Number.isInteger(runStatus) && runStatus >= 1 && runStatus <= 14) {
      this.completionConfirmations = 0;
      this.completed = false;
      this.readyToHang = false;
    }
    // Idle (0), waiting (16), and missing values do not clear completion.
  }

  updateReadyToHangState() {
    if (!this.readyToHang && this.completed && this.lastState.doorState === 0) {
      this.readyToHang = true;
      this.log.info('%s 洗衣完成且舱门已打开，可以晾衣', this.definition.name);
    }
  }

  async refresh() {
    const state = await this.client.getProperties(this.definition.key, READ_PROPERTIES);
    this.lastState = { ...this.lastState, ...state };
    if (state.runStatus !== undefined) this.updateCompletionState(state.runStatus);
    this.updateReadyToHangState();
    this.log.info(
      '%s: 状态=%s，程序=%s，剩余=%s分钟，门状态=%s，故障=%s，洗衣完成=%s，可晾衣=%s',
      this.definition.name,
      RUN_STATUS[this.lastState.runStatus] || '未知',
      MODE_NAMES[this.lastState.mode] || '未知程序',
      this.lastState.leftTime ?? '未知',
      this.lastState.doorState ?? '未知',
      this.lastState.fault ?? '未知',
      this.completed ? '是' : '否',
      this.readyToHang ? '是' : '否'
    );
    this.updateSensors();
  }

  updateSensors() {
    if (!this.accessory) return;
    const { Service, Characteristic } = this.api.hap;
    const sensor = this.accessory.getServiceById(Service.OccupancySensor, 'ready-to-hang');
    if (sensor) {
      sensor.updateCharacteristic(
        Characteristic.OccupancyDetected,
        this.readyToHang
          ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED
          : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED
      );
    }
  }
}
module.exports = { WasherAccessory };
