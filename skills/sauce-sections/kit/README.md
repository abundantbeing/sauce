# The sections kit

Rows, cards or layers that open in place. Markup does the work; the script keeps the states honest.

## expand.js

```js
import { initExpand } from './kit/expand.js';
document.querySelectorAll('[data-expand]').forEach((el) => initExpand(el));
```

Each item is a `.xp` holding a `<button class="xp__head" aria-controls="ID">` and a `<div class="xp__panel" id="ID"><div class="xp__inner">...</div></div>`. `data-expand="one"` on the list closes the others when one opens; `data-expand="many"` lets them stay open. Add `data-open` to an item in the markup to start it open.

The button gets `aria-expanded`, a closed panel gets `inert` (so its links are out of the tab order and away from screen readers until it opens), and the item gets `data-open` for the CSS. The button is a real `<button>`, so tap, click, Enter and Space all work with no key handling. Without the script nothing folds: every panel stays open and readable.

### `initExpand(root, { one, keep = true, onToggle })`

```
one       true closes the others when one opens; defaults to data-expand="one"
keep      true keeps the tapped head under the finger while a panel above it folds away
onToggle  (item, open) => {} after every change, for anything else that should follow
```

Returns `{ open(i), close(i), toggle(i), items, destroy }`.

## expand.css

1. The mechanics: a closed panel folds to nothing by animating `grid-template-rows`, so no height is ever measured. Without the script every panel stays open and readable.
2. `xp-rows`: a plain list with a rule between items.
3. `xp-stack`: layers that overlap like a pile, each a step deeper.

Looks come from the style's role tokens (`--bg`, `--ink`, `--accent` ...); restyle with the `--xp` tokens.
