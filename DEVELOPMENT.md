# Development

There is no build step and there are no dependencies: the extension is `package.json`, the theme file and a single `extension.js`.

## Trying changes

```sh
code --extensionDevelopmentPath="$PWD"
```

opens a VS Code window with the extension loaded from this folder; pick **boringTheme** with `Ctrl+K Ctrl+T`. Changes to the theme file are applied after **Developer: Reload Window**.

## Project layout

| Path | Contents |
|---|---|
| `package.json` | extension manifest (theme, setting, commands) |
| `themes/boringtheme-color-theme.json` | color theme: workbench colors, token colors, semantic token colors |
| `extension.js` | `boringTheme.useJetBrainsMono` setting handling and JetBrains Mono installation |
| `images/` | README screenshot, not included in the package |
| `fonts/` | JetBrains Mono (6 styles) with `OFL.txt` and `AUTHORS.txt` |

Contrast ratios are measured on the editor background `#F5F5F5`, the current line `#E8F2DD` and the selection `#D5DDE8`: keep every syntax color at least 4.5:1 on all three.

The font files must stay together with `fonts/OFL.txt` and `fonts/AUTHORS.txt`: the SIL Open Font License requires it.

All user-facing text (commands, notifications, docs) and code comments are in English.

## Releasing

1. Bump `version` in `package.json`.
2. Add the version to `CHANGELOG.md`.
3. Build and install the package:

   ```sh
   npx @vscode/vsce ls        # files that will end up in the package
   npx @vscode/vsce package   # builds boringtheme-<version>.vsix
   code --install-extension boringtheme-<version>.vsix --force
   ```

4. Publish with `npx @vscode/vsce publish`.
