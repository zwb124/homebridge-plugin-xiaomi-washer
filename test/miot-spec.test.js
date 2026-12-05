'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { DEVICE_MODEL, SERVICES, RUN_STATUS, MODE_NAMES } = require('../lib/miot-spec');

test('defines the expected dual-zone washer model', () => {
  assert.equal(DEVICE_MODEL, 'mibx5.washer.v05');
});
test('maps upper and lower drums to separate MIoT services', () => {
  assert.equal(SERVICES.upper.siid, 12);
  assert.equal(SERVICES.lower.siid, 13);
  assert.notEqual(SERVICES.upper.siid, SERVICES.lower.siid);
});
test('maps documented start, pause and stop action IDs', () => {
  for (const key of ['upper', 'lower']) {
    assert.equal(SERVICES[key].actions.stop, 1);
    assert.equal(SERVICES[key].actions.start, 2);
    assert.equal(SERVICES[key].actions.pause, 3);
  }
});
test('contains representative run-state and program labels', () => {
  assert.equal(RUN_STATUS[5], '主洗中');
  assert.equal(RUN_STATUS[9], '烘干中');
  assert.equal(MODE_NAMES[46], '内裤');
  assert.equal(MODE_NAMES[63], '洗烘45');
});
