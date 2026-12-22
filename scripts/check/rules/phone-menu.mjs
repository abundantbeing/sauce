import { posix } from 'node:path';
import { all, nameOf, parsePage, rulesFor, shown, within } from '../page-cascade.mjs';
import { problem } from '../repo.mjs';

const PAGE = /^showcase\/(?:[^/]+\/)*[^/]+\.html$/;
const DESKTOP = { width: 1440, height: 900, touch: false };
const PHONE = { width: 390, height: 844, touch: true };
const READY = /^(?:js|has-js|ready|enabled)$/;

function linkedText(repo, file, page, tag, address) {
  return all(page, (node) => node.tag === tag && address(node)).flatMap((node) => {
    const path = posix.normalize(posix.join(posix.dirname(file), address(node).split(/[?#]/)[0]));
    return repo.exists(path) ? [repo.read(path)] : [];
  });
}

function local(value) {
  return value && !/^(?:[a-z]+:|\/\/)/i.test(value) ? value : '';
}

function stylesOf(repo, file, page) {
  return all(page, (node) => node.tag === 'style' || (node.tag === 'link' && /\bstylesheet\b/.test(node.attributes.rel ?? '') && local(node.attributes.href)))
    .map((node) => (node.tag === 'style' ? node.text : linkedText(repo, file, { ...node, children: [] }, 'link', (link) => link.attributes.href)[0] ?? ''))
    .join('\n');
}

function markReady(repo, file, page) {
  const scripts = [...all(page, (node) => node.tag === 'script').map((node) => node.text), ...linkedText(repo, file, page, 'script', (node) => local(node.attributes.src))].join('\n');
  const classes = [...scripts.matchAll(/classList\.add\(([^)]*)\)/g)].flatMap(([, list]) => [...list.matchAll(/['"]([\w-]+)['"]/g)].map(([, name]) => name)).filter((name) => READY.test(name));
  for (const node of all(page, ({ tag }) => tag === 'html' || tag === 'body')) {
    node.attributes.class = [node.attributes.class ?? '', ...classes].join(' ').trim();
    for (const [, name] of scripts.matchAll(/\bdataset\.(ready|enabled)\s*=/g)) node.attributes[`data-${name}`] = '';
  }
}

function hrefs(nodes) {
  return new Set(nodes.map((node) => node.attributes.href));
}

function isLink(node) {
  return node.tag === 'a' && Boolean(node.attributes.href);
}

function lostOnPhones(repo, file) {
  const page = parsePage(repo.read(file));
  markReady(repo, file, page);
  const css = stylesOf(repo, file, page);
  const desktop = rulesFor(css, DESKTOP);
  const phone = rulesFor(css, PHONE);
  const aside = (node) => node.tag === 'footer' || node.tag === 'dialog';
  const bar = all(page, (node) => isLink(node) && within(node, (up) => up.tag === 'nav' || up.tag === 'header') && !within(node, aside) && shown(node, desktop));
  const kept = hrefs(all(page, (node) => isLink(node) && !within(node, aside) && shown(node, phone)));
  const lost = [...hrefs(bar)].filter((href) => !kept.has(href));
  if (!lost.length) return [];
  const byId = (id) => all(page, (node) => node.attributes.id === id)[0];
  const menus = all(page, (node) => node.tag === 'button' && node.attributes['aria-controls'] && byId(node.attributes['aria-controls']) && shown(node, phone))
    .map((button) => ({ button, sheet: byId(button.attributes['aria-controls']) }))
    .map((menu) => ({ ...menu, holds: hrefs(all(menu.sheet, isLink)) }))
    .sort((a, b) => lost.filter((href) => b.holds.has(href)).length - lost.filter((href) => a.holds.has(href)).length);
  const [menu] = menus;
  if (!menu || !lost.some((href) => menu.holds.has(href))) return [`its bar loses ${lost.join(', ')} on a phone and no button there opens a menu that holds them`];
  const issues = lost.filter((href) => !menu.holds.has(href)).map((href) => `its phone menu leaves out ${href}, which the desktop bar has`);
  const { button, sheet } = menu;
  if (!nameOf(button)) issues.push('its menu button has no name for a screen reader');
  if (!('aria-expanded' in button.attributes)) issues.push('its menu button never says whether the menu is open (aria-expanded)');
  if (sheet.tag === 'dialog' && !all(sheet, (node) => node.tag === 'button' && /close/i.test(nameOf(node))).length) issues.push('its menu has no close button anyone can see');
  return issues;
}

export default {
  id: 'phone-menu',
  about: 'A demo keeps every link of its desktop bar in reach on a phone: still on the page at 390 wide, or in a menu that a named button opens and closes.',
  run(repo) {
    return repo.textFiles.filter((file) => PAGE.test(file)).flatMap((file) => lostOnPhones(repo, file).map((message) => problem(file, message)));
  },
};
