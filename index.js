'use strict';
const fs = require('fs').promises;
const path = require('path');
const { WasherAccessory } = require('./lib/washer-accessory');

const PLUGIN_NAME = 'homebridge-plugin-xiaomi-washer';
const PLATFORM_NAME = 'XiaomiWasher';

class XiaomiWasherPlatform {
  constructor(log, config, api) {
    this.log = log;
    this.config = config || {};
    this.api = api;
    this.cachedAccessories = new Map();
    this.log.info('Initializing Xiaomi Dual-Zone Washer platform');

    api.on('didFinishLaunching', () => {
      this.discoverDevices().catch((error) => {
        this.log.error('Washer initialization failed: %s', error.message);
      });
    });
  }

  async loadCloudDiscoveredCredentials() {
    if (this.config.address && this.config.token) return true;

    const storagePath = this.api.user && typeof this.api.user.storagePath === 'function'
      ? this.api.user.storagePath()
      : (process.env.HOMEBRIDGE_STORAGE_PATH || '/var/lib/homebridge');
    const devicesPath = path.join(storagePath, '.xiaomi-washer', 'devices.json');

    try {
      const devices = JSON.parse(await fs.readFile(devicesPath, 'utf8'));
      const device = devices.find((item) =>
        item.model === 'mibx5.washer.v05' && item.localip && item.token
      );
      if (!device) {
        this.log.warn('No matching washer found in the MiCloud discovery cache. Run: xiaomi-washer-cloud-login');
        return false;
      }

      this.config.address = device.localip;
      this.config.token = device.token;
      this.config.deviceId = device.did;
      this.log.info('Loaded washer credentials from the local MiCloud discovery cache (IP: %s).', device.localip);
      return true;
    } catch (error) {
      this.log.warn('Washer credentials are not configured. Run xiaomi-washer-cloud-login in the Homebridge container, or enter IP and Token manually.');
      return false;
    }
  }

  async discoverDevices() {
    if (!(await this.loadCloudDiscoveredCredentials())) return;

    for (const definition of [
      { key: 'upper', name: '米家洗衣机（上筒）' },
      { key: 'lower', name: '米家洗衣机（下筒）' },
    ]) {
      const accessory = new WasherAccessory(this, definition);
      await accessory.initialize();
    }
  }

  configureAccessory(accessory) {
    this.cachedAccessories.set(accessory.UUID, accessory);
    this.log.info('Restored cached accessory: %s', accessory.displayName);
  }

  getCachedAccessory(uuid) {
    return this.cachedAccessories.get(uuid);
  }

  registerAccessory(accessory) {
    this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
  }
}

module.exports = (api) => api.registerPlatform(PLUGIN_NAME, PLATFORM_NAME, XiaomiWasherPlatform);
