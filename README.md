<p align="center">
  <img src="icon.png" alt="boringTheme icon" width="128">
</p>

<h1 align="center">boringTheme</h1>

<p align="center">A calm light theme for VS Code, inspired by Quiet Light but easier to read.</p>

![VS Code with boringTheme](images/screenshot.png)

## What it does

- **Keeps the look of Quiet Light**, with higher contrast for long sessions.
- **Makes comments readable**: dark gray italics instead of pale gray.
- **Meets WCAG AA**: every syntax color has a contrast of at least 4.5:1, on the current line and the selection too.
- **Bundles JetBrains Mono** for the editor, terminal and debug console.

## Installation

1. Download the `.vsix` file from the [latest release](https://github.com/netpaolo/boringTheme/releases/latest).
2. In VS Code, open the **Extensions** view.
3. Click **…** at the top of the view, choose **Install from VSIX...** and select the file.
4. Press `Ctrl+K Ctrl+T` (`Cmd+K Cmd+T` on macOS) and pick **boringTheme**.

To build it yourself, see [DEVELOPMENT.md](DEVELOPMENT.md).

## Font

If JetBrains Mono isn't installed, the extension offers to install it for your user. Quit and reopen VS Code afterwards to see it.

To switch fonts, use the `boringTheme.useJetBrainsMono` setting or the Command Palette:

- **boringTheme: Use JetBrains Mono Font**
- **boringTheme: Use VS Code Default Fonts**
- **boringTheme: Install JetBrains Mono Font**

The font is used only while the theme is active, and fonts you chose yourself are never changed. Before uninstalling the extension, switch to another theme so its font settings are removed.

## License

Copyright (C) 2026 Paolo Raccuglia. Released under the GNU General Public License, version 3 or later: see the [`LICENSE`](LICENSE) file.

The bundled JetBrains Mono font is not covered by the GPL: it is Copyright 2020 The JetBrains Mono Project Authors, released under the [SIL Open Font License 1.1](fonts/OFL.txt).
