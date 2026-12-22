import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function browsersUnder(root, depth = 4) {
  if (depth < 0 || !fs.existsSync(root)) return [];
  const names = new Set(['chrome', 'chrome-headless-shell', 'chromium', 'chrome.exe', 'chrome-headless-shell.exe']);
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return browsersUnder(full, depth - 1);
    return names.has(entry.name) ? [full] : [];
  });
}

export function findBrowser(given) {
  const home = os.homedir();
  const cached = [path.join(home, '.cache', 'puppeteer'), path.join(home, '.cache', 'ms-playwright')].flatMap((root) => browsersUnder(root));
  const c = [given, process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...cached].filter(Boolean);
  return c.find((p) => fs.existsSync(p)) || null;
}
