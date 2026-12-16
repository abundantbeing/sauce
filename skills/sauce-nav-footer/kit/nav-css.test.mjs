import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const css = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'nav.css'), 'utf8');

function block(at) {
  const start = css.indexOf('{', css.indexOf(at));
  let depth = 0;
  for (let i = start; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start + 1, i);
  }
  return '';
}

test('the side tab can sit on the left edge without a site overriding the kit', () => {
  assert.match(css, /\[data-nav-tab\]\[data-side="left"\]\s*\{[^}]*left:\s*0[^}]*right:\s*auto|\[data-nav-tab\]\[data-side="left"\]\s*\{[^}]*right:\s*auto[^}]*left:\s*0/);
});

test('a left side panel slides in from the left, and only where the phone sheet does not take over', () => {
  const wide = block('@media (min-width: 760px)');
  assert.match(wide, /\[data-side="left"\][^{]*\[data-nav-panel\]\s*\{[^}]*inset:\s*0 auto 0 0/);
  assert.match(wide, /\[data-side="left"\][^{]*\[data-nav-panel\]\s*\{[^}]*translate3d\(-100%/);
  assert.doesNotMatch(css.replace(wide, ''), /data-side="left"\][^{]*\[data-nav-panel\]/);
});

test('the kit sets the anchor offset at zero specificity, so a site can set its own on html', () => {
  assert.match(css, /:where\(:root\)\s*\{\s*scroll-padding-top:/);
  assert.doesNotMatch(css, /(^|\n)\s*:root\s*\{[^}]*scroll-padding-top/);
});

test('a grouped menu widens its panel and sets its groups side by side, one column on a phone', () => {
  assert.match(css, /\[data-sheet="side"\] \[data-nav-panel\]:has\(\[data-nav-groups\]\)\s*\{[^}]*width:\s*min\(880px/);
  assert.match(css, /\[data-nav-groups\]\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(min\(100%/);
});

test('a sticky bar follows the header: it sits under it while shown and rises to the top when it slides away', () => {
  assert.match(css, /:where\(:root\)\s*\{\s*--nav-now:\s*var\(--nav-h/);
  assert.match(css, /:where\(:root\[data-nav-hidden\]\)\s*\{\s*--nav-now:\s*env\(safe-area-inset-top/);
  assert.match(css, /\[data-stick\]\s*\{[^}]*position:\s*sticky[^}]*top:\s*calc\(var\(--nav-now\)[^}]*transition:\s*top/);
});
