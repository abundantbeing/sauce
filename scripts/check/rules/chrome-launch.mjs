import { problem } from '../repo.mjs';

const LAUNCHES_CHROME = /--headless/;
const CONTAINER_AWARE = /chromeFlags\(|chrome_flags\(|\$SANDBOX/;

export default {
  id: 'chrome-launch',
  about: 'Every script that starts headless Chrome uses the container-aware launch flags, so it runs as root, in containers and in CI.',
  run(repo) {
    return repo.textFiles
      .filter((file) => /\.(mjs|js|py|sh)$/.test(file) && !file.startsWith('scripts/check/'))
      .filter((file) => LAUNCHES_CHROME.test(repo.read(file)) && !CONTAINER_AWARE.test(repo.read(file)))
      .map((file) => problem(file, 'starts Chrome without chromeFlags(), chrome_flags() or $SANDBOX'));
  },
};
