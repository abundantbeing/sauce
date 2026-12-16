import test from 'node:test';
import assert from 'node:assert/strict';
import { findComments, jsCode, kindOf } from './comments.mjs';

const texts = (text, kind) => findComments(text, kind).map((c) => text.slice(c.start, c.end));

test('finds line and block comments in JavaScript', () => {
  assert.deepEqual(texts('const a = 1; // one\n/* two */ const b = 2;\n', 'js'), ['// one', '/* two */']);
});

test('leaves slashes inside strings, templates and regular expressions alone', () => {
  const code = [
    "const url = 'https://example.com/a';",
    'const doc = "/* not a comment */";',
    'const t = `${a}//${b} /* nor this */ ${`//`}`;',
    'const re = /\\/\\/[^/]*\\/*/g;',
    'const half = width / 2 / 3;',
    'if (re.test(url)) x = [1] / 2;',
  ].join('\n');
  assert.deepEqual(texts(code, 'js'), []);
});

test('reads a comment after a regular expression and after division', () => {
  assert.deepEqual(texts('const re = /a/g; // flags\nconst h = w / 2; // half\n', 'js'), ['// flags', '// half']);
});

test('keeps the shebang line of a script', () => {
  assert.deepEqual(texts('#!/usr/bin/env node\nrun();\n', 'js'), []);
  assert.deepEqual(texts('#!/usr/bin/env python3\n"""Help text."""\nx = "#1"  # count\n', 'py'), ['# count']);
});

test('finds CSS comments but not a URL or a string that looks like one', () => {
  assert.deepEqual(texts('a { background: url(https://x.test/a.png); content: "/* x */"; } /* real */', 'css'), ['/* real */']);
});

test('reads shell comments only at the start of a word', () => {
  assert.deepEqual(texts('#!/bin/sh\necho "$#" ${#list} \'#no\' # yes\n# also\n', 'sh'), ['# yes', '# also']);
});

test('finds HTML comments and comments inside script and style blocks', () => {
  const html = '<!-- note -->\n<style>a{color:red}/* s */</style>\n<script type="module">go(); // j\n</script>\n<script type="application/ld+json">{"a":"//b"}</script>';
  assert.deepEqual(texts(html, 'html'), ['<!-- note -->', '/* s */', '// j']);
});

test('finds PowerShell line and block comments but not a # inside strings, here-strings or a word', () => {
  const code = [
    '#Requires -Version 7',
    '<# help',
    'block #>',
    "$a = 'it''s # not' # one",
    '$b = "say `"#`" ""#"" here"',
    "$c = @'",
    '# inside a here-string',
    "'@",
    '$d = $a#b',
    '  # two',
  ].join('\n');
  assert.deepEqual(texts(code, 'ps'), ['<# help\nblock #>', '# one', '# two']);
});

test('knows which files it reads', () => {
  assert.equal(kindOf('kit/nav.js'), 'js');
  assert.equal(kindOf('a/b.mjs'), 'js');
  assert.equal(kindOf('base.css'), 'css');
  assert.equal(kindOf('x.py'), 'py');
  assert.equal(kindOf('install.sh'), 'sh');
  assert.equal(kindOf('index.html'), 'html');
  assert.equal(kindOf('install.ps1'), 'ps');
  assert.equal(kindOf('README.md'), undefined);
});

test('jsCode blanks strings, template text and comments and keeps the code and its lines', () => {
  const text = "const a = 'x(1)'; // b(2)\nconst t = `page ${run(3)} setTimeout(r, 9) ${`in ${deep(4)}`}`;\nsetTimeout(go, 5);\n";
  const code = jsCode(text);
  assert.equal(code.length, text.length);
  assert.equal(code.split('\n').length, text.split('\n').length);
  assert.doesNotMatch(code, /x\(1\)|b\(2\)|page|setTimeout\(r, 9\)/);
  assert.match(code, /run\(3\)/);
  assert.match(code, /deep\(4\)/);
  assert.match(code.split('\n')[2], /^setTimeout\(go, 5\);$/);
});
