'use strict';
const miio = require('miio');
const { SERVICES } = require('./miot-spec');

class MiotWasherClient {
  constructor({ address, token, log }) {
    this.address = address;
    this.token = token;
    this.log = log;
    this.device = null;
  }

  async connect() {
    this.device = await miio.device({ address: this.address, token: this.token });
    this.log.info('Connected to Xiaomi washer at %s', this.address);
  }

  async getProperties(serviceKey, propertyNames) {
    if (!this.device) throw new Error('MIoT device is not connected');
    const service = SERVICES[serviceKey];
    if (!service) throw new Error('Unknown washer service: ' + serviceKey);

    const requested = propertyNames
      .filter((name) => service.properties[name] !== undefined)
      .map((name) => ({
        did: service.siid + '-' + service.properties[name],
        siid: service.siid,
        piid: service.properties[name]
      }));

    const response = await this.device.call('get_properties', requested);
    const values = new Map();
    for (const item of response || []) {
      if (item && item.code === 0) values.set(item.did, item.value);
      else if (item) this.log.debug('MIoT read error code %s for %s', item.code, item.did);
    }

    const result = {};
    for (const name of propertyNames) {
      const piid = service.properties[name];
      if (piid !== undefined) {
        const key = service.siid + '-' + piid;
        if (values.has(key)) result[name] = values.get(key);
      }
    }
    return result;
  }

  async callAction(serviceKey, actionName, input = []) {
    if (!this.device) throw new Error('MIoT device is not connected');
    const service = SERVICES[serviceKey];
    const aiid = service && service.actions && service.actions[actionName];
    if (!aiid) throw new Error('Unknown MIoT action: ' + serviceKey + '.' + actionName);
    const payload = {
      did: 'action-' + service.siid + '-' + aiid,
      siid: service.siid,
      aiid,
      in: input
    };
    return this.device.call('action', [payload]);
  }

  async destroy() {
    if (this.device && typeof this.device.destroy === 'function') this.device.destroy();
    this.device = null;
  }
}
module.exports = { MiotWasherClient };
