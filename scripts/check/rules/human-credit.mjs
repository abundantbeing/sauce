import { commits, problem } from '../repo.mjs';

const AI = /claude|anthropic|openai|chatgpt|codex|copilot|gemini|cursor/i;
const AI_TRAILER = /^co-authored-by:.*(claude|anthropic|openai|chatgpt|codex|copilot|gemini|cursor)|generated (with|by) .*(claude|anthropic|openai|chatgpt|codex|copilot|gemini|cursor)|claude\.(ai|com)\/code|noreply@anthropic\.com/im;

export default {
  id: 'human-credit',
  about: 'Every commit in the history is authored and committed by a person, with no AI co-author, session link or "generated with" line.',
  run(repo) {
    return commits(repo.root).flatMap(({ hash, author, committer, message }) => {
      const found = [];
      if (AI.test(author)) found.push(`author is ${author}`);
      if (AI.test(committer)) found.push(`committer is ${committer}`);
      if (AI_TRAILER.test(message)) found.push('message credits an AI tool');
      return found.map((what) => problem(`commit ${hash}`, `${what}; rewrite it to its human author`));
    });
  },
};
