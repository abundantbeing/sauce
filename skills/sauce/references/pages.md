# Sites of many pages

Most real sites are not one long page. A race series has its races, its riders, the route, tickets, the press room and a page per edition; a studio has a page per project. Sauce builds five to thirty pages as one site: one idea, one header and one finale, and each page with a first screen of its own.

## 1. The map before the pages

Write the site map before any page: every page, its one job in a line, and the group it belongs to. Three to five groups, named the way a visitor thinks ("Races", "Ride", "Watch", "The series"), never the way the org chart does.

Then sort the pages into types. Most sites need four to six:

| Type | What it is | Its first screen |
|---|---|---|
| Home | The idea at full strength | The dealt hero (`hero.md`) |
| Index | A list of like things: races, projects, products, editions | The page's name large, the count or the next date live beside it, and the list starting on the first screen |
| Detail | One thing from an index | The thing itself at cover size (its route, its photograph, its object) and its key facts |
| Story | A long read: the history, the method, the route explained | A title set as the picture, a contents tab (`sauce-nav-footer`) |
| Action | Tickets, booking, contact, the shop | The form or the choice on the first screen, nothing above it |
| Small print | Terms, privacy, rules, press kit | Plain and quiet in the style's type, still with the header and the finale |

Each type gets one layout, built once. Every page of a type uses it with its own content, so thirty pages are six layouts filled in, not thirty designs.

## 2. One idea, a first screen per page

The home hero is never repeated on another page. Each type takes a smaller moment from the same idea: if the home is a floodlit start line, the races index is the start sheet, a race page is that race's route drawn as it is ridden, the riders page is the numbered bibs. A visitor who lands on any page first still sees the idea in a second.

Inner first screens are 50 to 70 percent of a screen tall on a desktop, so the content begins on the first screen. The page's name is set large in the style's display type, never in body type with a coloured band behind it.

The signature interaction lives on the page it belongs to. It is not copied onto every page; a page of small print does not need the ticket that tears.

## 3. The header and the menu at scale

The header is the same on every page and marks where you are (`aria-current="page"` on the page's own link, drawn in the style's own way).

| Pages | The header |
|---|---|
| Up to 5 | Any of the four patterns, every page named in it |
| 6 to 12 | The top bar keeps four of them and a labelled Menu; or the menu button with the side panel, listing every page |
| 13 to 30 | The menu button opens a panel or a full-screen menu grouped under the three to five heads (`data-nav-group`), each head with its pages under it and one live thing in it (the next race, the newest project) |

Past eight links, a menu is grouped. A run of twenty links reads as a sitemap dump. The tab for a long page lists that page's sections; the menu lists the site's pages. They are two different controls and both can be on one page.

Pages more than one level deep (a race inside an edition) show a trail under the header: the group, the parent, the page. It is set in the data face, small, and links up.

## 4. One source for what repeats

The header, the menu, the finale, the tokens, the fonts and the scripts are written once and shared. Pages link to the same `site.css` and `site.js`; the header and footer are stamped into each page from one partial by the build (a small script or the framework's layout). Copies pasted by hand drift: by page twelve the menu has a link the others do not.

## 5. Moving between pages

Cross-document view transitions are on in `sauce-motion.css`. The header has a `view-transition-name` so it stays put while the page changes under it; the page's name can carry one too, so the title of a card in an index becomes the title of the page it opens (`sauce-motion/references/transitions.md`). The menu closes before the page leaves.

Every page ends on the finale. Its payoff may change with the page (the race page's finale crosses that race's line), but it is never cut to a strip of links on the inner pages.

## 6. Checking the whole site

```
node scripts/pages.mjs site/
node scripts/pages.mjs site/ --sweep http://localhost:8080/ --widths 1920,1440,1280,768,375
```

The first checks the site as one: every link lands and every anchor exists, every page has its own title and one h1, every page carries the same header links and a footer, the header marks the page you are on, every page can be reached from the home page, and a menu past eight links is grouped. The second also runs the responsive sweep on every page. A site is done when both pass on every page, not just the home.
