import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./reduce.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('a value flag given no value stops with a plain message, not a stack trace', () => {
  for (const flag of ['--inventory', '--as', '--width']) {
    const r = run('check', 'http://localhost:1/', flag);
    assert.equal(r.status, 2, `${flag}: exit ${r.status}`);
    assert.match(r.stderr, new RegExp(`${flag} needs a value`));
    assert.doesNotMatch(r.stderr, /TypeError|at args/);
  }
});

test('a flag followed by another flag is a missing value', () => {
  const r = run('check', 'http://localhost:1/', '--inventory', '--as', 'final');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--inventory needs a value/);
});

const lampPage = (attr) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lamp</title><style>body{margin:0;background:#120807;color:#f4e9e1;font:16px sans-serif}section{position:relative;min-height:100vh;padding:32px}.lamp{position:absolute;left:45%;top:0;width:60px;height:40px;background:#3a1a14}.glow{position:absolute;inset:0;background:radial-gradient(circle at 50% 5%,rgba(229,52,29,.45),transparent 50%);pointer-events:none}</style></head><body><main><section><div class="lamp" id="lamp"></div><div class="glow" ${attr}></div><h1>Skarv</h1><p>Prints in the tray.</p></section></main></body></html>`;

function check(html) {
  const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(html); });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'sauce-lamp-'));
    const child = spawn(process.execPath, [script, 'check', `http://127.0.0.1:${server.address().port}/`, '--out', out]);
    let text = '';
    child.stdout.on('data', (d) => { text += d; });
    child.stderr.on('data', (d) => { text += d; });
    child.on('close', () => { server.close(); done(text); });
  }));
}

const chrome = !!process.env.CHROME_PATH;

test('a coloured radial wash with nothing drawn to cast it is a colour wash', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.match(await check(lampPage('')), /FAIL colour-wash/);
});

test('light cast by a lamp drawn in the picture is not a colour wash', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await check(lampPage('data-light-from="#lamp"')), /colour-wash/);
});

const stagePage = (cls, edges = 1) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stage</title><style>html,body{margin:0;background:#0b0d0c;color:#eef2f0;font:16px sans-serif}main{padding:32px}.${cls}{position:relative;min-height:320px;margin:24px 0;padding:24px;background:radial-gradient(70% 80% at 90% 100%,rgba(63,224,165,.45),transparent 70%),#111}.win{width:300px;height:160px;background:#171b1a;box-shadow:0 30px 60px -20px rgba(0,0,0,.6)}.sm-card{display:block;margin:16px 0;padding:16px;box-shadow:0 0 40px -12px rgba(63,224,165,.7)}</style></head><body><main><h1>Holdline</h1><div class="${cls}"><div class="win"></div></div>${'<article class="sm-card" data-edge="glow"><h3>Card</h3></article>'.repeat(edges)}</main></body></html>`;

test('light and depth on a product moment\'s stage are the house rule\'s exception, the same off a stage are tells', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  const on = await check(stagePage('sm-stage'));
  assert.doesNotMatch(on, /colour-wash|shadow|glow/);
  assert.match(await check(stagePage('panel')), /colour-wash/);
});

test('a glowing edge on one or two cards passes, and on a row of three it is a tell', { skip: !chrome && 'set CHROME_PATH to run' }, async () => {
  assert.doesNotMatch(await check(stagePage('sm-stage', 2)), /glow/);
  assert.match(await check(stagePage('sm-stage', 3)), /glow/);
});
