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
  return accessory;
}

test('requires two consecutive runStatus 15 readings to confirm completion', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  assert.equal(accessory.completed, false);
  accessory.updateCompletionState(15);
  assert.equal(accessory.completed, true);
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

test('clears completion when a new cycle is scheduled or running', () => {
  const accessory = makeAccessory();
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(1);
  assert.equal(accessory.completed, false);
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(15);
  accessory.updateCompletionState(5);
  assert.equal(accessory.completed, false);
});
