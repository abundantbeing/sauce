import { ancestor, attribute, inside } from './markup.mjs';

const LABELS = new Set(['title', 'nav', 'button', 'label', 'option', 'legend', 'th', 'text', 'pre', 'textarea', 'select', 'output', 'caption', '#root']);
const HEADING = /^h[1-6]$/;
const DAY = /\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b|\bdaily\b|\bclosed\b|\bopen\b/i;

const count = (text) => text.split(/\s+/).filter(Boolean).length;
const sentences = (text) => text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)?.map((part) => part.trim()).filter(Boolean) || [];

const isInterface = (element) => Boolean(ancestor(element, (at) => /(?:^|\s)hidden(?=[\s=]|$)/i.test(at.attrs) || attribute(at, 'aria-live') !== null || attribute(at, 'data-moment') !== null || /(?:^|\s)data-moment(?=\s|$)/.test(at.attrs) || /^(?:alert|status)$/.test(attribute(at, 'role') || '')));
const prose = (page) => page.passages.filter((p) => p.text && !LABELS.has(p.element.tag) && !inside(p.element, 'svg', 'nav', 'pre', 'title', 'noscript') && !isInterface(p.element));
const headings = (page, wanted = HEADING) => page.passages.filter((p) => p.text && wanted.test(p.element.tag));

function uses(page, patterns) {
  return prose(page).flatMap((p) => patterns.flatMap((pattern) => [...p.text.matchAll(pattern)].map((m) => ({ index: p.index, text: m[0] }))));
}

const REFERENCE_PAGE = /\b(?:terms|privacy|policy|conditions|agreement|contract|statement of work|nda|faq|frequently asked|questions|help cent(?:re|er)|support)\b/i;
const isReference = (page) => [...headings(page, /^h1$/), ...headings(page, /^title$/)].some((h) => REFERENCE_PAGE.test(h.text));

const BEAT = "[A-Z][\\w'\u2019-]*(?: [\\w'\u2019-]+){0,3}";
const BEATS_IN_PROSE = new RegExp(`\\b(?:No|Zero|One|Every|Just|Only|Less|More|All|Same)\\b(?: [\\w'\u2019-]+){1,3}\\. (?:No|Zero|One|Every|Just|Only|None|More|Same)\\b(?: [\\w'\u2019-]+){0,3}\\.`, 'g');
const BEATS_ALONE = new RegExp(`^${BEAT}\\. ${BEAT}(?:\\. ${BEAT})?\\.?$`);

const SHORTENED = /\b(?:[A-Z]|Dr|Mr|Mrs|Ms|Mx|St|Prof|No|Nr|Fig|Vol|Ltd|Inc|Co|Corp|Ave|Rd|Sq|Jr|Sr|vs)\./;

function twoBeat(page) {
  return prose(page).flatMap((p) => {
    if (/\d/.test(p.text) || DAY.test(p.text) || SHORTENED.test(p.text)) return [];
    if (BEATS_ALONE.test(p.text)) return [{ index: p.index, text: p.text }];
    return [...p.text.matchAll(BEATS_IN_PROSE)].map((m) => ({ index: p.index, text: m[0] }));
  });
}

const CORRECTIONS = [
  /\b(?:not|isn['\u2019]t|aren['\u2019]t|wasn['\u2019]t) (?:just|only|merely|simply)\b[^.!?]{2,80}?(?:\bbut\b|\bit['\u2019]?s\b|\bit is\b|\bthey['\u2019]re\b|[.;:,] (?:it|they|this|that|we)\b)/gi,
  /\b(?:it|this|that|we|they|these)(?:['\u2019](?:s|re)| is| are) not (?:an?|the)? ?[^.!?,]{2,50}[.,;:] (?:it|this|that|we|they|these)(?:['\u2019](?:s|re)| is| are)\b/gi,
  /\b(?:it|this|that|they|these) (?:isn|aren)['\u2019]t (?:an?|the)? ?[^.!?,]{2,50}[.,;:] (?:it|this|that|they|these)(?:['\u2019](?:s|re)| is| are)\b/gi,
  /(?<!\b(?:do|does|did|can|could|will|would|should|may|might|must|have|has|had) )\bnot (?:an?|the|by|for|with|in|from|to|because|about) [^.!?,]{2,40},? but (?:an?|the|by|for|with|in|from|to|because|about)\b/gi,
  /\bless [\w-]+(?: [\w-]+)?[,.] more [\w-]+/gi,
  /\bno [\w' -]{2,30}[,;:] (?:just|only) [\w' -]{2,30}/gi,
  /\ball (?:of )?the [\w-]+[,.] none of the [\w-]+/gi,
  /\bnever [\w-]+(?: [\w-]+)?[,.] always [\w-]+/gi,
  /\bmore than (?:just )?an? (?!(?:hundred|thousand|million|dozen|couple|few|third|quarter|half|century|decade|generation|year|month|week|day|hour|minute|mile|met(?:re|er)|kilomet(?:re|er)|tonne?)s?\b)[\w-]+/gi,
  /\b(?:most|other) [\w-]+ [^.!?]{3,70}\. (?:we|ours|this one|not us|not here)\b/gi,
  /\byou (?:do not|don['\u2019]t) need [^.!?]{2,60}[.,;] you need\b/gi,
  /\b(?:built|made|designed|drawn|meant|crafted|written|grown|chosen|priced) (?:for|by|to|in|with|from) [^,.!?]{2,40}, not\b/gi,
  /\bforget (?:everything|what|the|about)\b[^.!?]{2,60}/gi,
];

const POETRY = [
  /\b(?:every|each) [\w-]+(?: [\w-]+)? (?:tells|has|holds|carries|keeps|hides|whispers|remembers)\b[^.!?]{0,24}\b(?:story|stories|secret|secrets|memory|memories|history|soul|voice|promise)\b/gi,
  /(?<!\b(?:every|each) [\w-]+(?: [\w-]+)? )\btells? (?:an?|its|their|your|the) (?:own )?(?:[\w-]+ )?story\b/gi,
  /\bwhere [\w'\u2019-]+(?: [\w'\u2019-]+){0,2} meets? [\w'\u2019-]+/gi,
  /\bthe (?:quiet |lost |fine |simple )?art of\b/gi,
  /\bspeaks? for (?:itself|themselves)\b/gi,
  /\ba love letter to\b/gi,
  /\bfrom (?:the )?first [\w-]+ to (?:the )?(?:last|final) [\w-]+/gi,
  /\b(?:craft|care|quality|character|love|pride|warmth|flavou?r|joy|detail|intention) in every [\w-]+/gi,
  /\b(?:good|great|the best) things take time\b|\bstands? the test of time\b|\bbreathes? new life\b/gi,
];

const SOFT = [
  /\b(?:quietly|unapologetically|beautifully|deliberately|intentionally|unhurried|honestly)\b/gi,
  /\bquiet (?:confidence|luxury|power|strength|magic|joy|beauty|authority|rebellion)\b/gi,
  /\bhonest (?:materials|food|design|work|craft|ingredients|pricing)\b/gi,
];

const KIND_OF = [/\b(?:the|that) (?:kind|sort) of [\w'\u2019-]+(?: [\w'\u2019-]+){0,3}? (?:that|you|who|where|which|we|only)\b|\bthe (?:kind|sort) (?:that|you)\b/gi];

function dryTails(page) {
  const paragraphs = prose(page).filter((p) => !HEADING.test(p.element.tag)).map((p) => ({ index: p.index, parts: sentences(p.text) })).filter((p) => p.parts.length > 1);
  const dry = paragraphs.filter(({ parts }) => count(parts.at(-1)) <= 5 && count(parts.at(-2)) >= 7 && !/[\d@]/.test(parts.at(-1)));
  return dry.length >= 4 && dry.length * 2 >= paragraphs.length ? dry.map(({ index, parts }) => ({ index, text: parts.at(-1) })) : [];
}

const TRIPLET = /(?:[\w'\u2019-]+ ){0,2}[\w'\u2019-]+, (?:[\w'\u2019-]+ ){0,3}[\w'\u2019-]+,? and (?:[\w'\u2019-]+ ){0,2}[\w'\u2019-]+/g;

function triplets(page) {
  if (isReference(page)) return [];
  const paragraphs = prose(page).filter((p) => !HEADING.test(p.element.tag) && count(p.text) > 5);
  const threes = paragraphs.flatMap((p) => [...p.text.matchAll(TRIPLET)].filter((m) => !/\d/.test(m[0])).slice(0, 1).map((m) => ({ index: p.index, text: m[0] })));
  return threes.length >= 4 && threes.length * 3 >= paragraphs.length ? threes : [];
}

const COMMANDS = new Set('add ask bake book brew bring browse build buy call catch change check choose come cook count create cut discover download draw drop experience explore feel fill find fit fold follow get give go grow hear hold join keep know learn leave let listen live look love make mark meet move open order own pack pick plan play press print put read relax rent request reserve rest ride run save say see send set shop show sign sit skip slow spot start stay step stop take taste tell touch trust try turn use visit wake walk watch wear work write'.split(' '));
const NOT_A_GERUND = new Set('morning evening spring string king ceiling building wedding nothing everything something anything pricing clothing lighting parking opening bring ring wing thing sterling meeting dining catering'.split(' '));
const OPENERS = { the: 'open with "The"', your: 'open with "Your"', our: 'open with "Our"', a: 'open with "A"', an: 'open with "A"', how: 'open with "How"', why: 'open with "Why"', what: 'open with "What"', where: 'open with "Where"', from: 'open with "From"', every: 'open with "Every"', no: 'open with "No"', built: 'open with "Built"', made: 'open with "Made"', designed: 'open with "Designed"', we: 'open with "We"' };

function shape(text) {
  if (count(text) < 2) return null;
  if (/\?$/.test(text)) return null;
  const first = text.toLowerCase().match(/^[^a-z]*([a-z'\u2019]+)/)?.[1] || '';
  if (OPENERS[first]) return OPENERS[first];
  if (COMMANDS.has(first)) return 'are a command';
  if (/[a-z]{3}ing$/.test(first) && !NOT_A_GERUND.has(first)) return 'open with an -ing word';
  return null;
}

const isFaq = (passage) => Boolean(ancestor(passage.element, (at) => /\b(?:faqs?|questions?|help|support)\b/i.test(`${attribute(at, 'id') || ''} ${attribute(at, 'class') || ''}`)));

function sameHeadings(page) {
  if (isReference(page)) return [];
  const sections = headings(page, /^h2$/).filter((h) => !isFaq(h));
  const shapes = new Map();
  for (const h of sections) {
    const kind = shape(h.text);
    if (kind) shapes.set(kind, [...(shapes.get(kind) || []), { index: h.index, text: h.text }]);
  }
  const [kind, found] = [...shapes].sort((a, b) => b[1].length - a[1].length)[0] || [];
  return found && found.length >= 5 && found.length >= sections.length * 0.8 ? Object.assign(found, { kind, of: sections.length }) : [];
}

function questionHeadings(page) {
  if (isReference(page)) return [];
  return headings(page, /^h[12]$/).filter((h) => /\?$/.test(h.text) && !isFaq(h) && !inside(h.element, 'details')).map((h) => ({ index: h.index, text: h.text }));
}

export const CAST = {
  Priya: 'hi', Shah: 'hi gu', Arjun: 'hi', Rohan: 'hi', Anika: 'hi', Kapoor: 'hi', Iyer: 'ta', Patel: 'hi gu',
  Elena: 'es it ro ru bg el', Mateo: 'es', Vasquez: 'es', Castellanos: 'es', Reyes: 'es',
  Marcus: 'de sv da no nb', Voss: 'de', Jonas: 'de sv da no nb lt', Lena: 'de', Lindqvist: 'sv', Soren: 'da',
  Okafor: 'ig', Okonkwo: 'ig', Amara: 'ig', Adeyemi: 'yo', Osei: 'ak', Mensah: 'ak', Thandiwe: 'zu xh',
  Chen: 'zh', Kenji: 'ja', Nakamura: 'ja', Tanaka: 'ja', Yuki: 'ja', Hiroshi: 'ja',
  Aisha: 'ar sw ha', Idris: 'ar cy', Haddad: 'ar', Tariq: 'ar ur', Novak: 'cs sk sl hr', Petrov: 'ru bg', Moreau: 'fr', Delacroix: 'fr',
  Elara: '', Silas: '', Thorne: '', Whitfield: '', Calloway: '', Blackwood: '', Ashford: '', Hargrove: '', Ellsworth: '',
  Kestrel: '', Northwind: '', Halcyon: '', Lumina: '', Acme: '', Globex: '', Larkspur: '',
};
const CAST_NAME = new RegExp(`(?<![\\w@/.#-])(${Object.keys(CAST).join('|')})(?![\\w@-])`, 'g');

export function castNames(text, lang = '') {
  const home = lang.toLowerCase().split('-')[0];
  return [...text.matchAll(CAST_NAME)].filter((m) => !home || !CAST[m[1]].split(' ').includes(home)).map((m) => ({ index: m.index, text: m[1] }));
}

function stockCast(page) {
  const seen = new Map();
  for (const hit of castNames(page.text, page.lang)) if (!seen.has(hit.text)) seen.set(hit.text, hit);
  return [...seen.values()].sort((a, b) => a.index - b.index);
}

const quoted = (text, n = 46) => `"${text.length > n ? `${text.slice(0, n - 1).trimEnd()}...` : text}"`;

export const DEVICES = [
  ['copy-two-beat', 'Two clipped fragments as a line ("No shortcuts. Just sails."), used more than once.', 'Keep the best one and write the others as a plain sentence with a verb.', twoBeat],
  ['copy-correction', 'A correction ("not X but Y", "less X, more Y", "more than a X", "most studios... we..."), used more than once.', 'Say what it is and leave out what it is not.', (page) => uses(page, CORRECTIONS)],
  ['copy-poetry', 'An object given a story or a soul ("every stitch tells a story", "where craft meets comfort"), used more than once.', 'Put the fact there: what it is made of, who made it, how long it took.', (page) => uses(page, POETRY)],
  ['copy-soft-word', 'A mood word leaning on the sentence (quietly, beautifully, unapologetically, quiet confidence), used more than once.', 'Cut the word; if the sentence is weaker, add the fact it stood for.', (page) => uses(page, SOFT)],
  ['copy-kind-of', '"The kind of X that Y", used more than once.', 'Name the X and say what it does.', (page) => uses(page, KIND_OF)],
  ['copy-dry-tail', 'A short, dry last line closes most paragraphs.', 'Keep one. End the others on their last fact.', dryTails],
  ['copy-triplets', 'A list of three in most paragraphs.', 'List as many as there are: two, four, or the one that matters.', triplets],
  ['copy-question-headings', 'Sections that open by asking the reader a question.', 'Answer it in the heading: the answer is what they came for.', questionHeadings],
  ['copy-same-headings', 'Every section heading has the same grammar.', 'Turn two of them into a name, a number or a claim.', sameHeadings, 1],
  ['stock-cast', 'Names from the stock cast (Priya Shah, Marcus Chen, Elena, Okafor, Kestrel), more than one on a page.', 'Take names from the client\'s town and generation. If these are the real people, waive it and say so.', stockCast],
];

export function device([id, , advice, find, allowed = 1], page) {
  const found = find(page);
  if (found.length <= allowed) return [];
  const second = found[1];
  const shown = found.slice(0, 3).map((use) => quoted(use.text)).join(', ');
  const total = found.kind ? `${found.length} of ${found.of} headings ${found.kind}` : `${found.length} uses`;
  return [{ index: second.index, text: `${total}: ${shown}. ${advice}`, whole: true, id }];
}
