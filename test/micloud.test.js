'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const MiCloud = require('../lib/micloud/MiCloud');
const CustomCryptRC4 = require('../lib/micloud/CustomCryptRC4');

test('MiCloud QR login client exposes the expected login and discovery API', () => {
  const logger = { debug() {}, deepDebug() {} };
  const cloud = new MiCloud(logger);
  assert.equal(cloud.isLoggedIn(), false);
  assert.equal(cloud.getServiceToken(), undefined);
  assert.ok(cloud.availableCountries.includes('cn'));
  assert.equal(typeof cloud.createQrLogin, 'function');
  assert.equal(typeof cloud.pollQrLogin, 'function');
  assert.equal(typeof cloud.completeQrLogin, 'function');
  assert.equal(typeof cloud.getDevices, 'function');
  assert.equal(typeof cloud.miotGetProps, 'function');
});

test('MiCloud RC4 helper round-trips text using the Xiaomi protocol cipher', () => {
  const key = Buffer.from('test-session-key');
  const source = 'MIoT cloud session test';
  const encrypted = CustomCryptRC4.create(key, 1024).encode(source);
  const decoded = CustomCryptRC4.create(key, 1024).decode(encrypted);
  assert.equal(decoded, source);
});
