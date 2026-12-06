'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { WasherAccessory } = require('../lib/washer-accessory');

function makeAccessory() {
  const accessory = Object.create(WasherAccessory.prototype);
  accessory.definition = { name: '测试洗衣机' };
  accessory.log = { info() {} };
  accessory.completionConfirmations = 0;
  accessory.completed = false;
  accessory.readyToHang = false;
  accessory.lastState = {};
  return accessory;
}

test('requires two consecutive runStatus 15 readings to confirm completion', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  assert.equal(accessory.completed, false);
  accessory.updateCompletionState(15);
  assert.equal(accessory.completed, true);
});

test('does not trigger until both completion and the matching door-open state are true', () => {
  const accessory = makeAccessory();
  accessory.lastState.doorState = 0;
  accessory.updateCompletionState(15);
  accessory.updateReadyToHangState();
  assert.equal(accessory.readyToHang, false);
  accessory.updateCompletionState(15);
  accessory.updateReadyToHangState();
  assert.equal(accessory.readyToHang, true);
});

test('triggers when the door is opened after the washer has completed', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(15);
  accessory.updateReadyToHangState();
  assert.equal(accessory.readyToHang, false);
  accessory.lastState.doorState = 0;
  accessory.updateReadyToHangState();
  assert.equal(accessory.readyToHang, true);
});

test('keeps the virtual sensor latched until a new cycle starts', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(15);
  accessory.lastState.doorState = 0;
  accessory.updateReadyToHangState();
  assert.equal(accessory.readyToHang, true);

  accessory.lastState.doorState = 2;
  accessory.updateReadyToHangState();
  assert.equal(accessory.readyToHang, true);

  accessory.updateCompletionState(1);
  assert.equal(accessory.completed, false);
  assert.equal(accessory.readyToHang, false);
});

test('keeps completion through idle and waiting states', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(0);
  assert.equal(accessory.completed, true);
  accessory.updateCompletionState(16);
  assert.equal(accessory.completed, true);
});

test('does not clear completion on idle, waiting, or missing values', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(0);
  assert.equal(accessory.completed, true);
  accessory.updateCompletionState(16);
  assert.equal(accessory.completed, true);
  accessory.updateCompletionState(undefined);
  assert.equal(accessory.completed, true);
});
