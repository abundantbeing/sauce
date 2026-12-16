import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roles, contrast, initColourways } from './colourway.js';

test('a colourway gives the section every role, with text that reads on its ground', () => {
  const r = roles({ bg: '#0F3B2E', ink: '#F3EEE4', accent: '#E8A33D' });
  for (const k of ['--bg', '--bg-2', '--bg-3', '--ink', '--ink-2', '--rule', '--rule-soft', '--accent', '--on-accent', '--accent-ink']) assert.ok(r[k], k);
  assert.ok(contrast(r['--accent'], r['--on-accent']) >= 3);
  assert.ok(contrast(r['--bg'], r['--accent-ink']) >= 4.5);
});

test('an accent too faint to be text falls back to the ink where it is text', () => {
  const r = roles({ bg: '#FFFFFF', ink: '#111111', accent: '#F5E663' });
  assert.equal(r['--accent'], '#F5E663');
  assert.equal(r['--accent-ink'], '#111111');
  assert.equal(r['--on-accent'], '#111111');
});

test('a colourway whose ink does not read on its ground is refused', () => {
  assert.throws(() => roles({ bg: '#777777', ink: '#888888' }), /4\.5 to 1/);
  assert.throws(() => roles({ bg: 'teal', ink: '#000' }), /hex/);
});

function fake() {
  const props = new Map();
  const listeners = new Map();
  const button = (name, colours, extra = {}) => {
    const attrs = new Map(Object.entries(extra));
    const b = {
      dataset: { colourway: name, ...colours },
      addEventListener: (t, f) => listeners.set(b, f),
      removeEventListener: () => listeners.delete(b),
      setAttribute: (k, v) => attrs.set(k, v),
      getAttribute: (k) => attrs.get(k),
      hasAttribute: (k) => attrs.has(k),
    };
    return b;
  };
  const picks = [button('forest', { bg: '#0F3B2E', ink: '#F3EEE4', accent: '#E8A33D' }, { 'data-default': '' }), button('chalk', { bg: '#F4F1EA', ink: '#1B1B1B', accent: '#C2410C' })];
  const section = { style: { setProperty: (k, v) => props.set(k, v) }, dataset: {}, querySelectorAll: () => picks, dispatchEvent: () => true };
  const root = { querySelectorAll: () => [section] };
  return { props, listeners, picks, section, root };
}

test('a pick recolours its own section only, starts on the default and marks the pressed one', () => {
  globalThis.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o.detail; } };
  const f = fake();
  initColourways(f.root);
  assert.equal(f.props.get('--bg'), '#0F3B2E');
  assert.equal(f.section.dataset.colourwayOn, 'forest');
  f.listeners.get(f.picks[1])();
  assert.equal(f.props.get('--bg'), '#F4F1EA');
  assert.equal(f.picks[1].getAttribute('aria-pressed'), 'true');
  assert.equal(f.picks[0].getAttribute('aria-pressed'), 'false');
});
