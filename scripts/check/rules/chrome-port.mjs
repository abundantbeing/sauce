import { lineOf, problem } from '../repo.mjs';

const WHOLE_PORT_FILE = '(\\d+)\\n(';

export default {
  id: 'chrome-port',
  about: 'A script that reads Chrome\'s DevToolsActivePort waits until the file holds both the port and the socket path, since Chrome creates it before it writes it and a read in between connects to nothing.',
  run(repo) {
    return repo.textFiles
      .filter((file) => /\.(mjs|js|cjs|py|sh)$/.test(file) && !file.startsWith('scripts/check/'))
      .flatMap((file) => {
        const text = repo.read(file);
        const at = text.indexOf('DevToolsActivePort');
        return at >= 0 && !text.includes(WHOLE_PORT_FILE)
          ? [problem(file, 'reads DevToolsActivePort without waiting for its port and path; read it until /^(\\d+)\\n(\\/devtools\\/\\S+)/ matches', lineOf(text, at))]
          : [];
      });
  },
};
