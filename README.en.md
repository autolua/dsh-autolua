# AutoLua

[中文](README.md) | English

A DSH plugin for managing local AutoLua projects and running them on a connected
AutoLua device.

## Features

- Local project management: create, open, rename, delete, import/export `.alp`, export all projects
- Local file management: read/write, create, rename, move, duplicate, import/export files and directories
- Lua tools: formatting, syntax check, API search, analysis/outline, symbol rename
- Device capabilities: connect to a device, push/pull projects, run/stop projects and scripts, view logs, take screenshots, save screenshots, sample colors, and generate color commands
- Bundled `autolua` skill with Lua/LuaJava, Android SDK, and automation references

## Demo

![AutoLua automatic login demo result](demo/login_result.png)

![Generating an AutoLua project and script from natural language](demo/natural-language-codegen.png)

![Running a script, reading logs, and troubleshooting the login result](demo/run-and-troubleshoot.png)

## Requirements

- **DSH**: `>= 0.2.2-rc.5`; verified on `0.2.2-rc.5` and `0.3.0-rc.4`.
- **Node.js**: use a version supported by DSH 0.3 (`^24.22.3 || >=26.13.1` is recommended); other DSH versions can use their own supported Node.js versions.
- **AutoLua**: AutoLua must be installed and open on the Android device or emulator, with **Remote development** enabled.
- **Connection**: the device and computer must be able to reach each other (same LAN, or local ADB forwarding for an emulator); the plugin tries ports `8080–8085` by default. Emulator local connections require ADB debugging to be enabled.

## Installation

1. Install the plugin into the `web` profile (replace the argument with the absolute path to `dsh-autolua`):

```bash
npx @deepseek-ai/dsh@0.3.0-rc.4 plugin --profile web add /path/to/dsh-autolua
```

After it is published to npm, the package name can be used directly:

```bash
npx @deepseek-ai/dsh@0.3.0-rc.4 plugin --profile web add dsh-autolua
```

2. Start DSH Web:

```bash
npx @deepseek-ai/dsh@0.3.0-rc.4 web
```

If `dsh` is already installed globally, you can also use `dsh plugin --profile web add ...` and `dsh web` directly. You can also use **Add plugin** on the **Plugins** page in DSH Web and choose a local directory or enter the package name. `npx` only runs the DSH CLI temporarily; the plugin is installed into the `web` profile under the DSH data directory (default `~/.dsh/profiles/web`), not into global npm. If DSH Web is already running, restart or reload it after installation and refresh the page, then confirm that AutoLua is enabled on the Plugins page.

## Usage

After installation, start a new session in DSH Web and describe the task in natural language; no extra configuration is needed:

- Connect a device: "Connect the device at `192.168.1.100`", "Connect my emulator"
- Create or edit a project: "Write a script that automatically logs in to the Demo app in the current project"
- Run and troubleshoot: "Run script.lua and show the logs", "Take a screenshot and sample the login button color"

The project root is the current DSH session directory. If no project is open yet, follow the Agent's prompt to open an existing project or create a new one.

## Security and permissions

- The plugin runs on the DSH Host side and can read, create, modify, rename, and delete local project files; import/export tools can also access host paths you explicitly provide. Use it only with trusted projects and workspaces.
- Tool execution is controlled by DSH permission and approval settings; these operations are local filesystem actions, and the plugin does not bypass DSH permission policy.
- Device connections use WebSocket to communicate with the AutoLua device and may transfer project archives, scripts, logs, and screenshots. Use it only on trusted LANs and trusted devices.
- Screenshots are temporarily saved to the system temp directory and cleaned up when the plugin is unloaded; logs and screenshots may contain sensitive information.
- Emulator connections create local ADB port forwards that are cleaned up when the connection closes or the plugin is unloaded.

## Known limitations and troubleshooting

- If a device connection fails, check that AutoLua's **Remote development** switch is on, the phone and computer are on the same network, and ports `8080–8085` are reachable; for emulators, enable ADB debugging and make sure `adb devices` lists the device.
- If no device is found, provide the device IP or the emulator name/serial; when multiple ADB devices are detected, specify the name, serial, or IP.
- If there is no current project, open or create one before editing files or running scripts.
- Sessions in the same DSH Host process share the device connection and log buffer; use one session to control the device at a time.
- Tests use a mock device; real-device runs, screenshots, and accessibility/root operations depend on the AutoLua runtime and device permissions. Color sampling currently parses PNG screenshots.

## License

This project is licensed under the [MIT License](LICENSE), copyright AutoLua Team. Third-party component licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
