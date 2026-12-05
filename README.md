# Homebridge Xiaomi Washer

Homebridge plugin for 米家洗衣机 双区洗 双洗烘 (MIoT model mibx5.washer.v05).

Repository: https://github.com/zwb124/homebridge-plugin-xiaomi-washer

## Development status

- [x] Identify upper and lower drum MIoT services
- [x] Add MIoT service/property/action definitions
- [x] Add local MIoT connection and property-read layer
- [x] Add initial read-only HomeKit status sensors
- [ ] Verify local connection against the real washer
- [ ] Verify upper/lower status, door and remaining-time values
- [ ] Add safe HomeKit start/pause/stop controls
- [ ] Add wash-program and drying configuration
- [ ] Add diagnostics and documentation
- [ ] Publish stable npm release

The first stage is read-only. No wash or dry action is triggered automatically.

## Requirements

- Homebridge 2.x
- Node.js 20+
- Washer reachable on the same LAN as Homebridge
- Device LAN IP address and 32-character MIoT token

## Configuration

Add the XiaomiWasher platform in Homebridge Config UI X:

- address: washer LAN IP address
- token: 32-character hexadecimal MIoT token

Never publish the token in GitHub issues, screenshots, or chat messages.

## HomeKit representation

Two separate accessories are exposed: 米家洗衣机（上筒） and 米家洗衣机（下筒）. Each initially exposes read-only running and door sensors. Program, remaining time and detailed status are logged during the first communication-validation stage.

## MIoT specification

Model: mibx5.washer.v05

URN: urn:miot-spec-v2:device:washer:0000A01F:mibx5-v05:5

Specification: https://home.miot-spec.com/spec/mibx5.washer.v05

## License

MIT
