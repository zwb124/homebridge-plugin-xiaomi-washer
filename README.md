# Homebridge Xiaomi Washer

Homebridge plugin for 米家洗衣机双区洗、双洗烘设备，尝试通过 MIoT 将上下筒状态接入 Apple Home。

Repository: https://github.com/zwb124/homebridge-plugin-xiaomi-washer

## Development status

<badge>暂停开发 · 后续是否继续待定</badge>

本项目目前暂停开发，后续是否继续维护或开发新功能尚未确定。

在实际设备测试中，发现上下筒的运行状态和舱门开关状态显示不正确。当前版本中的 MIoT 属性值与 HomeKit 状态映射尚未得到实机验证，因此**目前不能保证状态显示准确，也不建议将这些状态用于自动化或其他依赖准确状态的场景**。

洗衣完成状态传感器虽然已经加入代码，但其状态判定同样尚未在真实设备上完成验证。项目暂停期间不会主动推进修复、增加功能或发布新版本；如果未来继续开发，将优先重新核对设备实际返回的 MIoT 数据，再修正状态映射并进行实机验证。

### 当前实现内容（不代表已验证可用）

- Xiaomi MiCloud QR 登录及设备发现
- 读取并缓存设备局域网 IP 和 Token
- 通过局域网 MIoT 读取设备属性
- 尝试分别暴露上筒、下筒的运行状态、舱门状态和洗衣完成状态传感器

当前插件为只读实现，不会自动触发洗涤或烘干操作，也不提供启动、暂停、停止或程序设置控制。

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

## HomeKit representation

代码当前尝试暴露两个独立配件：米家洗衣机（上筒）和米家洗衣机（下筒）。每个配件包含以下只读传感器：

- **运行状态**：根据 MIoT 属性映射为运行状态传感器。
- **洗衣完成**：尝试根据连续读取到的 `runStatus=15` 判断洗衣完成。
- **舱门**：根据 MIoT 门状态属性映射为门磁传感器。

**重要：以上状态映射尚未通过真实设备验证。** 实测发现运行状态和舱门状态显示不正确，洗衣完成判定也尚未确认可靠。请勿将当前传感器状态视为设备真实状态。

## MIoT specification reference

当前参考的设备规格条目：

- Model: `mibx5.washer.v05`
- URN: `urn:miot-spec-v2:device:washer:0000A01F:mibx5-v05:5`
- Specification: https://home.miot-spec.com/spec/mibx5.washer.v05

该规格页面为第三方资料，属性定义和状态值仍需结合真实设备返回数据核实。

## Third-party code

The MiCloud protocol helper in `lib/micloud/` is adapted from the MIT-licensed `merdok/homebridge-miot` project. Attribution is recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

MIT
