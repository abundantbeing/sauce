import { problem } from '../repo.mjs';

const HOSTED = [
  { pattern: /^\.github\/workflows\//, name: 'a GitHub Actions workflow' },
  { pattern: /^\.github\/actions\//, name: 'a GitHub action' },
  { pattern: /^\.github\/dependabot\.ya?ml$/, name: 'a Dependabot setup' },
  { pattern: /^(\.gitlab-ci\.yml|\.travis\.yml|azure-pipelines\.yml|bitbucket-pipelines\.yml|\.circleci\/)/, name: 'a hosted pipeline' },
];

export default {
  id: 'no-hosted-ci',
  about: 'Checks run on the machine that commits, through the git hooks: no hosted workflow that can fail on an account setting and mark a good commit red.',
  run(repo) {
    return repo.files.flatMap((file) => {
      const hosted = HOSTED.find(({ pattern }) => pattern.test(file));
      return hosted ? [problem(file, `is ${hosted.name}; put the check in scripts/check/rules instead`)] : [];
    });
  },
};
