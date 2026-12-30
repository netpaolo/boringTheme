# Changelog

## 3.5.3
- License changed from MIT to GPL-3.0-or-later. The bundled JetBrains Mono font stays under the SIL Open Font License 1.1.
- No changes to the theme or to how the extension works.

## 3.5.2
- Commands, settings, notifications, documentation and changelog are now in English.
- Marketplace listing: more keywords; build and release notes moved from the README to `DEVELOPMENT.md`.

## 3.5.1
- New icon: the logo with a purple palette-shaped badge in the syntax colors, matching the boringFTP badge.

## 3.5.0
- Comments and doc comments in `#5F5F5F`: at least 4.5:1 on the current line and the selection too.
- Doc comments use the comment gray (they used to be green like strings); tags stay blue.
- No more stray red: the fifth bracket pair is slate gray (`#4E5E70`), exceptions are purple like classes.
- Terminal: `ansiBrightWhite` set to `#6E6E6E` (4.7:1).
- The extension no longer sets editor and terminal font size (14) and line height (1.6), and removes the values written by earlier versions if unchanged.
- A value equal to the extension's one, but chosen by the user, is no longer removed when switching theme.
- The theme is also detected with `window.autoDetectColorScheme` and automatic high contrast.
- JetBrains Mono is detected even when installed another way (variable version, Homebrew, system folders).
- Windows: reinstalling the font no longer fails when the files are in use.
- With several windows open, the font install prompt appears only once.
- If the old `theboringtheme` extension is still installed, the extension offers to uninstall it.

## 3.4.0
- New name: boringTheme (id `boringtheme`, setting `boringTheme.useJetBrainsMono`).

## 3.3.2
- Editor font weight set to 500 (`editor.fontWeight`), with JetBrains Mono Medium and Medium Italic bundled (v2.304, SIL OFL 1.1).
- If only the font without the Medium weight is installed, the extension offers to reinstall it.

## 3.3.1
- Installing JetBrains Mono also turns `theboringtheme.useJetBrainsMono` on if it was off.
- After installing, and with the "Use JetBrains Mono" command, a notification explains whether the font isn't visible yet and why: VS Code needs a restart, the theme isn't active, or you chose another font yourself.

## 3.3.0
- New name: theboringtheme (id `theboringtheme`, setting `theboringtheme.useJetBrainsMono`).
- Variables and parameters in the text color (`#1F1F1F`): purple types are recognizable again.
- Functions and methods in teal (`#0B6378`) instead of red, so they aren't confused with errors and deletions; bold only on declarations.
- Terminal: `ansiBrightWhite` lighter than `ansiWhite` (`#767676`) and `ansiBrightYellow` dark yellow (`#8A6400`).
- Higher-contrast line numbers (`#6E6E6E`).

## 3.2.0
- New extension icon.
- Publisher `anotherboringthing-com` and author Paolo Raccuglia.

## 3.1.0
- New `theboringtheme.useJetBrainsMono` setting and commands to choose between JetBrains Mono and VS Code's default fonts.
- Fonts are applied only while the theme is active and without touching user-chosen values; fixed `configurationDefaults` removed.

## 3.0.0
- Bundled the JetBrains Mono font (SIL OFL 1.1), set as default for editor, terminal, debug console, Git input, inlay hints and CodeLens.
- Prompt to install the font for the current user, and the `theboringtheme: Install JetBrains Mono` command.

## 2.0.3
- Stronger borders for menus (`#8E8EA2`), popups, suggestions, inputs and notifications (`#B0B0C0`).

## 2.0.2
- Even stronger shadow for menus and popups (`widget.shadow` at 50%).

## 2.0.1
- Stronger shadow for menus, suggestions and popups (`widget.shadow` at 35%), darker menu border.

## 2.0.0
- Theme redesigned from scratch, inspired by Quiet Light, with higher contrast (every syntax color ≥ 5:1).

## 1.0.0
- First release.
