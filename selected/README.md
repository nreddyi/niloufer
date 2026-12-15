# Café Niloufer — selected build

This is the approved design (the saffron-header carousel option, previously
`index-store-carousel-2.html`), copied here on its own so we can turn it into a
Shopify theme section by section.

Nothing in this folder links back to the other options. The logo and the
breadcrumbs go to `index.html`, and the header keeps the saffron style on every
page.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home page |
| `product.html` | Product page (Niloufer Platinum Tea Powder) |
| `collection.html` | All products / collection page |
| `css/style-home.css` | Home page styles |
| `css/style-product.css` | Product page styles |
| `css/style-collection.css` | Collection page styles |
| `js/main-home.js` | Home page script (slider, cart, gift picker) |
| `js/main-product.js` | Product page script |
| `js/main-collection.js` | Collection page script (filters, sort) |
| `images/` | Local images |

## Images and media that still come from the live store

These are not saved locally yet; the pages load them from `cdn.shopify.com`
(and YouTube), so they only show while that store is online:

- Collection page: about 37 product photos (all products except the ones in `images/`)
- Product page gallery: `platinum-fop.jpg`, `platinum-left.webp`, `platinum-right.webp`, `platinum-back.webp` (Platinum side and back views)
- Home page: four reel videos (`cdn.shopify.com/videos/...mp4`) and the YouTube poster and player
- `chocolates.jpg` (category tile)

[Add originals for these when building in Shopify; upload them to Files or the products themselves]

## Home page, section by section

Each one maps to a Shopify section. Line numbers are from `index.html` as it
stands today.

| # | Section | Line | Shopify notes |
| --- | --- | --- | --- |
| — | Announcement bar + header + nav + offers strip | 34 | `sections/header.liquid` plus an announcement-bar section |
| 1 | Hero slider (5 slides) | 101 | Section with slide blocks: image, eyebrow, title, price, two links |
| 2 | Category tiles | 188 | Section with collection blocks |
| 3 | Shop Niloufer — product grid | 216 | Featured collection section |
| 4 | Gift boxes | 393 | Featured collection, gift-hamper collection |
| 5 | Gift picker (quiz) | 509 | Section with the picker steps as blocks |
| 6 | Video strip | 596 | Section, one video setting |
| 7 | Chai through the day (timeline) | 624 | Section with blocks |
| 8 | Instagram / UGC | 722 | Section with image blocks or an Instagram app |
| 9 | Reviews | 761 | Section, or the review app's own section |
| 10 | Tea workshop | 798 | Section with image, heading, text, button |
| — | Footer | 824 | `sections/footer.liquid` |

## Still to decide for Shopify

- [Add theme to build on: Dawn or a paid theme]
- [Add which parts stay hard-coded and which become editable settings]
- [Add metafields needed for the product page tabs and badges]
