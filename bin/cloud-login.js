#!/usr/bin/env node
'use strict';

const fs = require('fs/promises');
const path = require('path');
const qrcode = require('qrcode-terminal');
const MiCloud = require('../lib/micloud/MiCloud');
const { DEVICE_MODEL } = require('../lib/miot-spec');

const logger = {
  debug: (...args) => console.log('[MiCloud]', ...args),
  deepDebug: () => undefined
};

function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

async function main() {
  const storageRoot = path.resolve(arg('--storage', process.env.HOMEBRIDGE_STORAGE_PATH || '/var/lib/homebridge'));
  const preferredCountry = arg('--country', 'cn').toLowerCase();
  const cacheDir = path.join(storageRoot, '.xiaomi-washer');
  await fs.mkdir(cacheDir, { recursive: true, mode: 0o700 });

  const cloud = new MiCloud(logger);
  cloud.setRequestTimeout(15000);
  cloud.setCountry(preferredCountry);

  console.log('\n正在创建小米账号二维码登录...');
  const qr = await cloud.createQrLogin('zh_CN');
  console.log('\n请使用米家 App 扫描下面的二维码，并在手机上确认登录：\n');
  qrcode.generate(qr.loginUrl || qr.qr, { small: true });
  console.log('\n二维码登录等待中，请勿关闭此窗口。');

  const timeoutAt = Date.now() + (Number(qr.timeout || 300) * 1000);
  const interval = Math.max(Number(qr.timeInterval || 3), 2) * 1000;
  let loginData;

  while (Date.now() < timeoutAt) {
    await new Promise(resolve => setTimeout(resolve, interval));
    const result = await cloud.pollQrLogin(qr.lp);
    if (result.success) {
      loginData = result;
      break;
    }
    if (result.desc) console.log('登录状态：' + result.desc);
  }

  if (!loginData) throw new Error('二维码登录超时，请重新运行命令。');

  await cloud.completeQrLogin(loginData);
  const session = cloud.getServiceToken();
  const sessionPath = path.join(cacheDir, 'micloud-session.json');
  await fs.writeFile(sessionPath, JSON.stringify(session, null, 2), { mode: 0o600 });
  await fs.chmod(sessionPath, 0o600);
  console.log('\n小米账号登录成功，会话已安全保存在 Homebridge 本机。');

  const countries = [...new Set([preferredCountry, ...cloud.availableCountries])];
  const matches = [];
  for (const country of countries) {
    try {
      cloud.setCountry(country);
      const devices = await cloud.getDevices();
      for (const device of devices || []) {
        if (device.model === DEVICE_MODEL && device.token && device.localip) {
          if (!matches.some(item => String(item.did) === String(device.did))) {
            matches.push({ ...device, country });
          }
        }
      }
    } catch (error) {
      console.log('区域 ' + country + ' 查询未成功：' + error.message);
    }
  }

  if (matches.length === 0) {
    throw new Error('账号已登录，但没有发现型号为 ' + DEVICE_MODEL + ' 且包含局域网 IP/Token 的设备。请确认洗衣机已绑定到当前米家账号，并检查账号服务器区域。');
  }

  const devicesPath = path.join(cacheDir, 'devices.json');
  const safeDevices = matches.map(device => ({
    did: String(device.did),
    model: device.model,
    name: device.name || '米家洗衣机',
    localip: device.localip,
    token: device.token,
    mac: device.mac || '',
    country: device.country,
    isOnline: Boolean(device.isOnline)
  }));
  await fs.writeFile(devicesPath, JSON.stringify(safeDevices, null, 2), { mode: 0o600 });
  await fs.chmod(devicesPath, 0o600);

  console.log('\n发现以下洗衣机（Token 不会显示在终端）：');
  for (const device of safeDevices) {
    console.log('- ' + device.name + ' | 型号: ' + device.model + ' | IP: ' + device.localip + ' | DID: ' + device.did + ' | 区域: ' + device.country);
  }
  console.log('\n设备凭证已保存到：' + devicesPath);
  console.log('重启 Homebridge 后，插件会自动读取凭证并尝试连接上下筒。');
}

main().catch(error => {
  console.error('\n登录/发现失败：' + error.message);
  process.exitCode = 1;
});
