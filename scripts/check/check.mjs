#!/usr/bin/env node
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openRepo } from './repo.mjs';

const RULES_DIR = join(dirname(fileURLToPath(import.meta.url)), 'rules');

async function loadRules() {
  const names = readdirSync(RULES_DIR).filter((name) => name.endsWith('.mjs')).sort();
  const modules = await Promise.all(names.map((name) => import(pathToFileURL(join(RULES_DIR, name)).href)));
  return modules.map((module) => module.default);
}

function parseArgs(argv) {
  const options = { only: null, list: false, json: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--only') options.only = new Set(argv[++i].split(','));
    else if (argv[i] === '--list') options.list = true;
    else if (argv[i] === '--json') options.json = true;
    else throw new Error(`unknown option ${argv[i]}`);
  }
  return options;
}

function format({ file, line, message }) {
  return `  ${line ? `${file}:${line}` : file}  ${message}`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const rules = await loadRules();
  if (options.list) {
    for (const rule of rules) console.log(`${rule.id.padEnd(24)} ${rule.about}`);
    return 0;
  }
  const repo = openRepo();
  const chosen = rules.filter((rule) => !options.only || options.only.has(rule.id));
  const results = [];
  for (const rule of chosen) results.push({ rule: rule.id, about: rule.about, problems: await rule.run(repo) });
  const failing = results.filter((result) => result.problems.length);
  if (options.json) console.log(JSON.stringify(results, null, 1));
  else {
    for (const { rule, about, problems } of failing) {
      console.log(`FAIL ${rule}: ${about}`);
      for (const found of problems) console.log(format(found));
    }
    console.log(`${chosen.length - failing.length} of ${chosen.length} checks pass`);
  }
  return failing.length ? 1 : 0;
}

main().then((code) => { process.exitCode = code; }, (error) => { console.error(error.message); process.exitCode = 2; });
