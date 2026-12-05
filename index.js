'use strict';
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

    if (!this.config.address || !this.config.token) {
      this.log.warn('Configure the washer LAN IP address and 32-character MIoT token.');
      return;
    }

    api.on('didFinishLaunching', () => {
      this.discoverDevices().catch((error) => {
        this.log.error('Washer initialization failed: %s', error.message);
      });
    });
  }

  async discoverDevices() {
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
