# Homebridge Xiaomi Washer

Homebridge plugin for 米家洗衣机 双区洗 双洗烘 (MIoT model `mibx5.washer.v05`).

Repository: https://github.com/zwb124/homebridge-plugin-xiaomi-washer

## Development status

- [x] Identify upper and lower drum MIoT services
- [x] Add MIoT service/property/action definitions
- [x] Add local MIoT connection and property-read layer
- [x] Add initial read-only HomeKit status sensors
- [x] Add Xiaomi MiCloud QR login and device discovery command
- [x] Load discovered IP/token from the Homebridge-local credential cache
- [ ] Verify local connection against the real washer
- [ ] Verify upper/lower status, door and remaining-time values
- [ ] Add cloud property polling fallback
- [ ] Add safe HomeKit start/pause/stop controls
- [ ] Add wash-program and drying configuration
- [ ] Publish stable npm release

The first stage is read-only. No wash or dry action is triggered automatically.

## Requirements

- Homebridge 2.x
- Node.js 20+
- Washer bound to the Xiaomi Home account

## Automatic setup (recommended)

The plugin includes a QR login helper. Run it **inside the Homebridge Docker container**:

```sh
xiaomi-washer-cloud-login
```

If the command is not on PATH, run the script from the installed plugin directory:

```sh
node /var/lib/homebridge/node_modules/homebridge-plugin-xiaomi-washer/bin/cloud-login.js
```

Scan the QR code with the Mi Home app and confirm the login. The helper searches Xiaomi Cloud regions for the model `mibx5.washer.v05` and saves the matching device's IP and token to:

```
/var/lib/homebridge/.xiaomi-washer/devices.json
```

The cache directory and credential files are created with owner-only permissions. Tokens are not printed to the terminal or committed to GitHub. Restart Homebridge after successful discovery; the plugin will read the cached credentials automatically.

You can override the storage directory with `--storage /path/to/homebridge` and the preferred first region with `--country cn`.

## Manual configuration (fallback)

If automatic discovery is unavailable, enter:

- address: washer LAN IP address
- token: 32-character hexadecimal MIoT token

Never publish the token in GitHub issues, screenshots, or chat messages.

## HomeKit representation

Two separate accessories are exposed: 米家洗衣机（上筒） and 米家洗衣机（下筒）. Each initially exposes read-only running and door sensors. Program, remaining time and detailed status are logged during the first communication-validation stage.

## MIoT specification

Model: `mibx5.washer.v05`

URN: `urn:miot-spec-v2:device:washer:0000A01F:mibx5-v05:5`

Specification: https://home.miot-spec.com/spec/mibx5.washer.v05

## Third-party code

The MiCloud protocol helper in `lib/micloud/` is adapted from the MIT-licensed `merdok/homebridge-miot` project. Attribution is recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

MIT
