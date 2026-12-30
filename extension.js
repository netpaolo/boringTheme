// boringTheme
// - "boringTheme.useJetBrainsMono" setting: while it is on and the active theme is boringTheme,
//   sets JetBrains Mono for the editor, terminal, debug console etc. in the user settings;
//   when it is off (or the theme changes) it removes only the values set by the extension,
//   going back to VS Code's default fonts. Values chosen by the user are never touched.
// - Installs the bundled JetBrains Mono fonts (SIL OFL 1.1) for the current user, without privileges.
'use strict';

const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const THEME_LABEL = 'boringTheme';
const FONT_FAMILY = 'JetBrains Mono';
const OPTION = 'boringTheme.useJetBrainsMono';
const APPLIED_KEY = 'boringTheme.appliedSettings';
const DONT_ASK_KEY = 'boringTheme.fontPrompt.dismissed';
const PROMPT_SHOWN_AT_KEY = 'boringTheme.fontPrompt.shownAt';
/** Previous version of the extension, with another id: it must be uninstalled to avoid duplicates. */
const OLD_EXTENSION_ID = 'anotherboringthing-com.theboringtheme';

const JB = "'JetBrains Mono', monospace";
/** Settings managed by the option: key → value used with JetBrains Mono. */
const FONT_SETTINGS = {
  'editor.fontFamily': "'JetBrains Mono', 'Droid Sans Mono', 'monospace', monospace",
  'editor.fontWeight': '500',
  'editor.fontLigatures': true,
  'editor.codeLensFontFamily': JB,
  'editor.inlayHints.fontFamily': JB,
  'terminal.integrated.fontFamily': JB,
  'debug.console.fontFamily': JB,
  'scm.inputFontFamily': 'editor'
};
/**
 * Settings written by versions up to 3.4: font size and line height are no longer managed,
 * but if the extension wrote them (and they are still unchanged) they must be cleaned up.
 */
const LEGACY_SETTINGS = {
  'editor.fontSize': 14,
  'editor.lineHeight': 1.6,
  'terminal.integrated.lineHeight': 1.2
};

const FONT_FILES = [
  ['JetBrainsMono-Regular.ttf', 'JetBrains Mono Regular (TrueType)'],
  ['JetBrainsMono-Italic.ttf', 'JetBrains Mono Italic (TrueType)'],
  ['JetBrainsMono-Bold.ttf', 'JetBrains Mono Bold (TrueType)'],
  ['JetBrainsMono-BoldItalic.ttf', 'JetBrains Mono Bold Italic (TrueType)'],
  // Medium (500) is needed for editor.fontWeight = 500: without it, VS Code falls back to Regular.
  ['JetBrainsMono-Medium.ttf', 'JetBrains Mono Medium (TrueType)'],
  ['JetBrainsMono-MediumItalic.ttf', 'JetBrains Mono Medium Italic (TrueType)']
];
const MEDIUM_FILE = 'JetBrainsMono-Medium.ttf';

// ---------------------------------------------------------------- font settings

function optionEnabled() {
  return vscode.workspace.getConfiguration().get(OPTION, true);
}

/**
 * Setting that decides the active theme: with automatic detection of the system theme
 * (or of high contrast) VS Code does not use workbench.colorTheme but one of the preferences.
 */
function activeThemeSettingKey() {
  const win = vscode.workspace.getConfiguration('window');
  const kind = vscode.window.activeColorTheme.kind;
  const K = vscode.ColorThemeKind;
  if (win.get('autoDetectHighContrast', true) && (kind === K.HighContrast || kind === K.HighContrastLight)) {
    return kind === K.HighContrastLight ? 'preferredHighContrastLightColorTheme' : 'preferredHighContrastColorTheme';
  }
  if (win.get('autoDetectColorScheme', false)) {
    return kind === K.Dark ? 'preferredDarkColorTheme' : 'preferredLightColorTheme';
  }
  return 'colorTheme';
}

function themeIsActive() {
  return vscode.workspace.getConfiguration('workbench').get(activeThemeSettingKey()) === THEME_LABEL;
}

const THEME_SETTINGS = [
  'workbench.colorTheme',
  'workbench.preferredLightColorTheme',
  'workbench.preferredDarkColorTheme',
  'workbench.preferredHighContrastColorTheme',
  'workbench.preferredHighContrastLightColorTheme',
  'window.autoDetectColorScheme',
  'window.autoDetectHighContrast'
];

function userValue(key) {
  const info = vscode.workspace.getConfiguration().inspect(key);
  return info ? info.globalValue : undefined;
}

/** Writes the JetBrains Mono values where the user chose nothing; remembers which keys it manages. */
async function applyFontSettings(context) {
  const config = vscode.workspace.getConfiguration();
  const applied = new Set(context.globalState.get(APPLIED_KEY, []));
  for (const [key, value] of Object.entries(FONT_SETTINGS)) {
    const current = userValue(key);
    if (current === undefined) {
      await config.update(key, value, vscode.ConfigurationTarget.Global);
      applied.add(key);
    } // otherwise it is a user value (even if equal to ours): we leave it alone
  }
  await context.globalState.update(APPLIED_KEY, [...applied]);
}

/** Removes only the values set by the extension that are still unchanged. */
async function removeFontSettings(context) {
  const config = vscode.workspace.getConfiguration();
  const applied = context.globalState.get(APPLIED_KEY, []);
  for (const key of applied) {
    if (key in FONT_SETTINGS && userValue(key) === FONT_SETTINGS[key]) {
      await config.update(key, undefined, vscode.ConfigurationTarget.Global);
    }
  }
  await context.globalState.update(APPLIED_KEY, []);
}

/** Removes font size and line height written by previous versions, if the user did not change them. */
async function removeLegacySettings(context) {
  const config = vscode.workspace.getConfiguration();
  const applied = context.globalState.get(APPLIED_KEY, []);
  const legacy = applied.filter((key) => key in LEGACY_SETTINGS);
  if (!legacy.length) return;
  for (const key of legacy) {
    if (userValue(key) === LEGACY_SETTINGS[key]) {
      await config.update(key, undefined, vscode.ConfigurationTarget.Global);
    }
  }
  await context.globalState.update(APPLIED_KEY, applied.filter((key) => !(key in LEGACY_SETTINGS)));
}

let syncing = Promise.resolve();
function syncFontSettings(context) {
  syncing = syncing.then(async () => {
    try {
      await removeLegacySettings(context);
      if (optionEnabled() && themeIsActive()) {
        await applyFontSettings(context);
        await maybePromptInstall(context);
      } else {
        await removeFontSettings(context);
      }
    } catch (err) {
      vscode.window.showErrorMessage(`${THEME_LABEL}: unable to update the font settings: ${err.message}`);
    }
  });
  return syncing;
}

// ---------------------------------------------------------------- font installation

function run(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 20000 }, (err, stdout) => resolve(err ? null : String(stdout)));
  });
}

function userFontDir() {
  const home = os.homedir();
  switch (process.platform) {
    case 'darwin':
      return path.join(home, 'Library', 'Fonts');
    case 'win32':
      return path.join(process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'Microsoft', 'Windows', 'Fonts');
    default:
      return path.join(process.env.XDG_DATA_HOME || path.join(home, '.local', 'share'), 'fonts', 'JetBrainsMono-boringTheme');
  }
}

async function isFontInstalled() {
  if (process.platform === 'linux' || process.platform === 'freebsd') {
    // The Medium weight is needed too: whoever installed a previous version without Medium must reinstall.
    const out = await run('fc-list', [`${FONT_FAMILY}:style=Medium`, 'family']);
    if (out !== null) return out.trim().length > 0;
  }
  const home = os.homedir();
  const dirs = [userFontDir()];
  if (process.platform === 'darwin') dirs.push(path.join(home, 'Library', 'Fonts'), '/Library/Fonts');
  else if (process.platform === 'win32') dirs.push(path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts'));
  else dirs.push(path.join(home, '.local', 'share', 'fonts'), path.join(home, '.fonts'), '/usr/share/fonts', '/usr/local/share/fonts');
  return dirs.some(hasMediumWeight);
}

/**
 * Looks in the folder (and its direct subfolders) for JetBrains Mono with the Medium weight:
 * the static file JetBrainsMono-Medium.ttf/.otf or the variable version (JetBrainsMono[wght].ttf,
 * JetBrainsMono-VariableFont_wght.ttf), which contains all weights. The NL and Nerd Font variants have
 * a different family name, so they do not count.
 */
function hasMediumWeight(dir) {
  const isMedium = (name) => /^JetBrainsMono(-Medium\.(ttf|otf)|\[wght\]\.ttf|-VariableFont_wght\.ttf)$/i.test(name);
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entry of entries) {
    if (entry.isFile() && isMedium(entry.name)) return true;
    if (entry.isDirectory()) {
      try {
        if (fs.readdirSync(path.join(dir, entry.name)).some(isMedium)) return true;
      } catch {
        // unreadable folder: we ignore it
      }
    }
  }
  return false;
}

/**
 * Copies a font file. If the file is already there and identical it does not rewrite it; if it is in use
 * (on Windows a loaded font is locked: EBUSY/EPERM) it keeps the existing one.
 */
function copyFont(source, target) {
  if (fs.existsSync(target) && fs.statSync(target).size === fs.statSync(source).size) return;
  try {
    fs.copyFileSync(source, target);
  } catch (err) {
    if (!(['EBUSY', 'EPERM', 'EACCES'].includes(err.code) && fs.existsSync(target))) throw err;
  }
}

async function installFonts(context) {
  const src = path.join(context.extensionPath, 'fonts');
  const dest = userFontDir();
  fs.mkdirSync(dest, { recursive: true });
  for (const [file, regName] of FONT_FILES) {
    const target = path.join(dest, file);
    copyFont(path.join(src, file), target);
    if (process.platform === 'win32') {
      await run('reg', ['add', 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts', '/v', regName, '/t', 'REG_SZ', '/d', target, '/f']);
    }
  }
  if (process.platform === 'linux' || process.platform === 'freebsd') {
    await run('fc-cache', ['-f', dest]);
  }
  // The SIL OFL 1.1 requires the license to accompany the distributed fonts.
  fs.copyFileSync(path.join(src, 'OFL.txt'), path.join(dest, 'JetBrainsMono-OFL.txt'));
  return dest;
}

/** Font settings where the user chose another value, which the extension does not touch. */
function userOverriddenFontKeys() {
  return Object.keys(FONT_SETTINGS).filter((key) => {
    const current = userValue(key);
    return /fontFamily$/i.test(key) && current !== undefined && current !== FONT_SETTINGS[key];
  });
}

/**
 * Tells the user whether JetBrains Mono is really in use and, if not, why:
 * theme not active, fonts chosen by the user, font not installed, restart needed.
 */
async function reportFontState(context, { installedAt } = {}) {
  const notes = [];
  const buttons = [];
  if (installedAt) notes.push(`${FONT_FAMILY} is installed in ${installedAt}.`);

  if (themeIsActive()) {
    notes.push(`${FONT_FAMILY} is set for the editor, terminal and debug console.`);
  } else {
    notes.push(`${FONT_FAMILY} is only set while the active theme is ${THEME_LABEL}, and right now it is not.`);
    buttons.push(`Activate ${THEME_LABEL}`);
  }

  const overridden = userOverriddenFontKeys();
  if (overridden.length) {
    notes.push(`It is not applied to ${overridden.join(', ')}, because you chose another font there: to use it there too, remove those values from your settings.`);
  }

  if (installedAt) {
    // VS Code reads the list of system fonts at startup: a newly installed font is not visible right away.
    notes.push('VS Code only sees new fonts after a restart: quit and reopen VS Code (sometimes reloading the window is enough).');
    buttons.push('Reload Window');
  } else if (!(await isFontInstalled()) && (!themeIsActive() || context.globalState.get(DONT_ASK_KEY))) {
    // With the theme active and the prompt not dismissed, maybePromptInstall already offers the installation.
    notes.push(`${FONT_FAMILY} is not installed, though: until you install it VS Code uses a fallback font.`);
    buttons.push('Install Font');
  }

  const choice = await vscode.window.showInformationMessage(notes.join(' '), ...buttons);
  if (choice === `Activate ${THEME_LABEL}`) {
    // With automatic detection the preference in use must be written, not workbench.colorTheme.
    await vscode.workspace.getConfiguration('workbench').update(activeThemeSettingKey(), THEME_LABEL, vscode.ConfigurationTarget.Global);
  } else if (choice === 'Reload Window') {
    await vscode.commands.executeCommand('workbench.action.reloadWindow');
  } else if (choice === 'Install Font') {
    await installWithFeedback(context);
  }
}

async function installWithFeedback(context) {
  let dest;
  try {
    dest = await installFonts(context);
  } catch (err) {
    vscode.window.showErrorMessage(`Installing ${FONT_FAMILY} failed: ${err.message}`);
    return;
  }
  // Whoever installs the font wants to use it: turn the option on if it was off and wait for the settings to be written.
  if (!optionEnabled()) await setOption(true);
  await syncFontSettings(context);
  await reportFontState(context, { installedAt: dest });
}

let promptPending = false;

async function maybePromptInstall(context) {
  if (promptPending || context.globalState.get(DONT_ASK_KEY) || (await isFontInstalled())) return;
  promptPending = true;
  // With several windows open the prompt appears only once: in the active window,
  // and not again if another window showed it recently.
  const show = () => {
    promptPending = false;
    const shownAt = context.globalState.get(PROMPT_SHOWN_AT_KEY, 0);
    if (Date.now() - shownAt < 10 * 60 * 1000) return;
    context.globalState.update(PROMPT_SHOWN_AT_KEY, Date.now());
    showInstallPrompt(context);
  };
  if (vscode.window.state.focused) {
    show();
  } else {
    const sub = vscode.window.onDidChangeWindowState((state) => {
      if (!state.focused) return;
      sub.dispose();
      show();
    });
    context.subscriptions.push(sub);
  }
}

function showInstallPrompt(context) {
  // Does not block settings sync while the notification is open.
  vscode.window.showInformationMessage(
    `${THEME_LABEL} uses the ${FONT_FAMILY} font, bundled with the extension (SIL OFL 1.1 license). Install it for the current user?`,
    'Install',
    'Use Default Fonts',
    "Don't Ask Again"
  ).then(async (choice) => {
    if (choice === 'Install') await installWithFeedback(context);
    else if (choice === 'Use Default Fonts') await setOption(false);
    else if (choice === "Don't Ask Again") await context.globalState.update(DONT_ASK_KEY, true);
  });
}

// ---------------------------------------------------------------- commands

async function setOption(value) {
  await vscode.workspace.getConfiguration().update(OPTION, value, vscode.ConfigurationTarget.Global);
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand('boringTheme.installFonts', () => installWithFeedback(context)),
    vscode.commands.registerCommand('boringTheme.useJetBrainsMono', async () => {
      await setOption(true);
      await syncFontSettings(context);
      await reportFontState(context);
    }),
    vscode.commands.registerCommand('boringTheme.useDefaultFonts', () => setOption(false)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(OPTION) || THEME_SETTINGS.some((key) => e.affectsConfiguration(key))) {
        syncFontSettings(context);
      }
    }),
    // The theme also changes without touching the settings (e.g. the system switches from light to dark).
    vscode.window.onDidChangeActiveColorTheme(() => syncFontSettings(context))
  );
  syncFontSettings(context);
  warnAboutOldExtension();
}

/** The version with the old name is a different extension: if it is still there, offer to uninstall it. */
function warnAboutOldExtension() {
  if (!vscode.extensions.getExtension(OLD_EXTENSION_ID)) return;
  vscode.window.showWarningMessage(
    `The previous version of ${THEME_LABEL} (theboringtheme) is still installed. Uninstall it to avoid having two themes and two font managers.`,
    'Uninstall'
  ).then(async (choice) => {
    if (choice !== 'Uninstall') return;
    await vscode.commands.executeCommand('workbench.extensions.uninstallExtension', OLD_EXTENSION_ID);
    vscode.window.showInformationMessage('Previous version uninstalled. Reload the window to finish.', 'Reload Window')
      .then((c) => c && vscode.commands.executeCommand('workbench.action.reloadWindow'));
  });
}

function deactivate() {}

module.exports = { activate, deactivate, _test: { FONT_SETTINGS, syncFontSettings } };
