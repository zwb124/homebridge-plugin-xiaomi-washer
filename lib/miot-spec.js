'use strict';

// MIoT-Spec: mibx5.washer.v05
// URN: urn:miot-spec-v2:device:washer:0000A01F:mibx5-v05:5
// Source: https://home.miot-spec.com/spec/mibx5.washer.v05
const DEVICE_MODEL = 'mibx5.washer.v05';

const SERVICES = {
  upper: {
    siid: 12,
    properties: {
      mode: 3, fault: 4, targetTemperature: 5, rinseTimes: 6, spinSpeed: 7,
      dryingTime: 8, doorState: 9, leftTime: 10, runStatus: 11, soakTime: 12,
      washedTimes: 13, dryingLevel: 14, reservationStatus: 16,
      reservationLeftTime: 17, highWater: 19, runStatusList: 20, washTime: 21,
      sleepMode: 23, shakeTime: 24, filterNeedsCleaning: 25,
      shakeDisperseNotify: 26, status: 28, dryingDegree: 29, driedTimes: 30,
      steamTime: 31, laundryBeads: 32, quickWashLevel: 33, dryOnly: 34
    },
    actions: { stop: 1, start: 2, pause: 3, setCustomParameters: 4, stopShakeDisperse: 5, startShakeDisperse: 6 }
  },
  lower: {
    siid: 13,
    properties: {
      mode: 3, fault: 4, targetTemperature: 5, rinseTimes: 6, spinSpeed: 7,
      dryingTime: 8, doorState: 9, leftTime: 10, runStatus: 11, soakTime: 12,
      washedTimes: 13, dryingLevel: 14, reservationStatus: 16,
      reservationLeftTime: 17, steamSterilization: 18, highWater: 19,
      runStatusList: 20, washTime: 21, sleepMode: 23, shakeTime: 24,
      filterNeedsCleaning: 25, shakeDisperseNotify: 26, laundryBeads: 27,
      status: 28, dryingDegree: 29, driedTimes: 30, quickWashLevel: 31, dryOnly: 32
    },
    actions: { stop: 1, start: 2, pause: 3, setCustomParameters: 4, stopShakeDisperse: 5, startShakeDisperse: 6 }
  }
};

const RUN_STATUS = {
  0: '未运行', 1: '预约执行中', 2: '称重中', 3: '蒸汽除菌中',
  4: '洗涤浸泡', 5: '主洗中', 6: '漂洗中', 7: '防皱浸泡',
  8: '脱水中', 9: '烘干中', 10: '烘干后冷却', 11: '等待吹风抖散',
  12: '吹风抖散', 13: '预洗中', 14: '衣物护理', 15: '洗衣结束', 16: '等待中'
};

const MODE_NAMES = {
  1: '混合', 3: '快速', 4: '轻柔', 5: '大件', 6: '漂洗+脱水',
  7: '单脱水', 10: '自定义', 11: '强力', 12: '婴童', 13: '筒清洁',
  15: '羊毛', 16: '羽绒服', 17: '轻干洗', 18: '棉麻', 24: '智能',
  28: '真丝', 44: '袜子', 46: '内裤', 47: '文胸', 49: '蕾丝',
  51: '丝袜', 57: '香薰洗', 58: '随心洗烘', 62: '除菌螨',
  63: '洗烘45', 66: '速干衣'
};

module.exports = { DEVICE_MODEL, SERVICES, RUN_STATUS, MODE_NAMES };
