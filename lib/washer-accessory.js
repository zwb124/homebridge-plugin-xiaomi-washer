'use strict';
const { MiotWasherClient } = require('./miot-client');
const { RUN_STATUS, MODE_NAMES } = require('./miot-spec');
const POLL_INTERVAL_MS = 30000;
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
    this.lastState = {};
    this.completionConfirmations = 0;
    this.completed = false;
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
    this.addReadOnlySensors(Service, Characteristic);
    await this.client.connect();
    await this.refresh();
    this.timer = setInterval(() => {
      this.refresh().catch((error) => this.log.warn('%s update failed: %s', this.definition.name, error.message));
    }, POLL_INTERVAL_MS);
    this.api.on('shutdown', () => {
      if (this.timer) clearInterval(this.timer);
      this.client.destroy().catch(() => undefined);
    });
    if (!this.platform.getCachedAccessory(id)) this.platform.registerAccessory(this.accessory);
    this.log.info('%s initialized', this.definition.name);
  }

  addReadOnlySensors(Service, Characteristic) {
    const key = this.definition.key;
    let running = this.accessory.getServiceById(Service.OccupancySensor, 'running');
    if (!running) running = this.accessory.addService(Service.OccupancySensor, key + '-running', 'running');
    running.setCharacteristic(Characteristic.Name, this.definition.name + '运行状态');
    running.getCharacteristic(Characteristic.OccupancyDetected).onGet(() =>
      this.isRunning() ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED);

    let completed = this.accessory.getServiceById(Service.OccupancySensor, 'completed');
    if (!completed) completed = this.accessory.addService(Service.OccupancySensor, key + '-completed', 'completed');
    completed.setCharacteristic(Characteristic.Name, this.definition.name + '洗衣完成');
    completed.getCharacteristic(Characteristic.OccupancyDetected).onGet(() =>
      this.completed ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED);

    let door = this.accessory.getServiceById(Service.ContactSensor, 'door');
    if (!door) door = this.accessory.addService(Service.ContactSensor, key + '-door', 'door');
    door.setCharacteristic(Characteristic.Name, this.definition.name + '舱门');
    door.getCharacteristic(Characteristic.ContactSensorState).onGet(() =>
      this.isDoorOpen() ? Characteristic.ContactSensorState.CONTACT_NOT_DETECTED : Characteristic.ContactSensorState.CONTACT_DETECTED);
  }

  isRunning() {
    const status = this.lastState.status;
    if (status !== undefined) return status === 3;
    const runStatus = this.lastState.runStatus;
    return runStatus !== undefined && runStatus > 0 && runStatus < 15;
  }

  isDoorOpen() {
    return this.lastState.doorState === 0;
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
    }
    // Idle (0), waiting (16), and missing values do not clear completion.
  }

  async refresh() {
    const state = await this.client.getProperties(this.definition.key, READ_PROPERTIES);
    this.lastState = { ...this.lastState, ...state };
    if (state.runStatus !== undefined) this.updateCompletionState(state.runStatus);
    this.log.info(
      '%s: 状态=%s，程序=%s，剩余=%s分钟，门状态=%s，故障=%s，洗衣完成=%s',
      this.definition.name,
      RUN_STATUS[this.lastState.runStatus] || '未知',
      MODE_NAMES[this.lastState.mode] || '未知程序',
      this.lastState.leftTime ?? '未知',
      this.lastState.doorState ?? '未知',
      this.lastState.fault ?? '未知',
      this.completed ? '是' : '否'
    );
    this.updateSensors();
  }

  updateSensors() {
    if (!this.accessory) return;
    const { Service, Characteristic } = this.api.hap;
    const running = this.accessory.getServiceById(Service.OccupancySensor, 'running');
    if (running) running.updateCharacteristic(Characteristic.OccupancyDetected,
      this.isRunning() ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED);
    const completed = this.accessory.getServiceById(Service.OccupancySensor, 'completed');
    if (completed) completed.updateCharacteristic(Characteristic.OccupancyDetected,
      this.completed ? Characteristic.OccupancyDetected.OCCUPANCY_DETECTED : Characteristic.OccupancyDetected.OCCUPANCY_NOT_DETECTED);
    const door = this.accessory.getServiceById(Service.ContactSensor, 'door');
    if (door) door.updateCharacteristic(Characteristic.ContactSensorState,
      this.isDoorOpen() ? Characteristic.ContactSensorState.CONTACT_NOT_DETECTED : Characteristic.ContactSensorState.CONTACT_DETECTED);
  }
}
module.exports = { WasherAccessory };
