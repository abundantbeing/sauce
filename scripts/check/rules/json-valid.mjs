import { problem } from '../repo.mjs';

export default {
  id: 'json-valid',
  about: 'Every JSON file parses.',
  run(repo) {
    return repo.files.filter((file) => file.endsWith('.json')).flatMap((file) => {
      try {
        repo.json(file);
        return [];
      } catch (error) {
        return [problem(file, error.message)];
      }
    });
  },
};
