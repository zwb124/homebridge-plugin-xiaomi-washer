# Homebridge Xiaomi Washer

Homebridge plugin for 米家洗衣机双区洗、双洗烘设备，通过 MIoT 将上下筒的“洗衣完成并且舱门打开”状态接入 Apple Home，供晾衣架自动化使用。

Repository: https://github.com/zwb124/homebridge-plugin-xiaomi-washer

## Current development

插件目前专注于为 HomeKit 提供两个独立的虚拟传感器：

- **上筒洗衣完成可晾衣**
- **下筒洗衣完成可晾衣**

每个虚拟传感器只在对应筒同时满足以下条件时触发：

1. 对应筒洗衣完成（连续两次读取到 `runStatus=15`）。
2. 对应筒舱门打开（`doorState=0`）。

两个条件不要求同时发生：如果洗衣完成时门还关着，之后打开门仍会触发；如果门先打开，则在洗衣完成被确认后触发。

传感器触发后会保持激活，不会因关门或设备进入待机而重复触发。检测到对应筒开始新一轮洗衣（`runStatus=1..14`）时，传感器复位，等待下一次完成和开门。

每个筒在 HomeKit 中作为一个独立的传感器配件，仅暴露一个 Occupancy Sensor。旧版运行状态、洗衣完成和舱门传感器会从缓存配件中移除。

## Requirements

- Homebridge 2.x
- Node.js 20+
- Washer bound to the Xiaomi Home account

## Automatic setup

插件包含二维码登录辅助命令。需要在 Homebridge Docker 容器内运行：

```sh
xiaomi-washer-cloud-login
```

如果命令不在 PATH 中，可运行插件目录内的脚本：

```sh
node /var/lib/homebridge/node_modules/homebridge-plugin-xiaomi-washer/bin/cloud-login.js
```

使用米家 App 扫描二维码并确认登录。辅助程序会在小米云服务区域中查找型号为 `mibx5.washer.v05` 的设备，并将匹配设备的 IP 和 Token 保存到：

```
/var/lib/homebridge/.xiaomi-washer/devices.json
```

缓存目录和凭据文件会使用仅所有者可访问的权限。Token 不会输出到终端，也不应提交到 GitHub。成功发现设备后，重启 Homebridge，插件会自动读取缓存的凭据。

可以通过 `--storage /path/to/homebridge` 覆盖存储目录，并通过 `--country cn` 指定优先查询的区域。

## Manual configuration

如果自动发现不可用，可手动提供：

- address：洗衣机局域网 IP 地址
- token：32 位十六进制 MIoT Token

请勿在 GitHub Issues、截图或聊天消息中公开 Token。

## HomeKit automation

在 Apple Home 中分别创建自动化：

- 当“上筒洗衣完成可晾衣”传感器检测到占用时，控制晾衣架下降。
- 当“下筒洗衣完成可晾衣”传感器检测到占用时，控制晾衣架下降。

插件只负责提供传感器状态，不会直接控制晾衣架，也不会向洗衣机发送洗涤或烘干控制命令。

MIoT 属性采用动态轮询，减少空闲时的无效请求，同时保持洗衣完成和开门检测的响应速度：

- 正在洗衣：每 10 秒读取一次。
- 洗衣完成、等待开门：每 5 秒读取一次。
- 已触发可晾衣传感器：每 60 秒读取一次。
- 空闲或其他等待状态：每 15 秒读取一次。

洗衣完成仍需连续两次读取确认，以降低误判；每次读取完成后才安排下一次轮询，不会重叠执行。

## MIoT specification reference

当前参考的设备规格条目：

- Model: `mibx5.washer.v05`
- URN: `urn:miot-spec-v2:device:washer:0000A01F:mibx5-v05:5`
- Specification: https://home.miot-spec.com/spec/mibx5.washer.v05

该规格页面为第三方资料。

## Third-party code

The MiCloud protocol helper in `lib/micloud/` is adapted from the MIT-licensed `merdok/homebridge-miot` project. Attribution is recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

MIT
