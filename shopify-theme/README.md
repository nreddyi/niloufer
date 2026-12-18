# Café Niloufer — Shopify theme

A complete Online Store 2.0 theme built from the approved prototype
(`index-store-carousel-2.html`, product page and collection page).
It is imported by hand. **Nothing in this package connects to a Shopify account.**

## Import

1. Shopify admin → **Online Store → Themes → Add theme → Upload zip file**.
2. Choose `cafe-niloufer-theme.zip`. It is added as an unpublished theme.
3. Click **Customize** to check it before publishing.

## Set up once (so the theme finds its content)

**Money format** — Settings → General → *Store currency display*. Set *HTML without currency* to `₹{{amount_no_decimals}}`.

**Collections** (Products → Collections), with these handles:
`tea-powder`, `cookies`, `chai-biscuit-combos`, `gift-hampers`, `chocolates`.

**Pages** (Online Store → Pages): `about-us`, `contact` (set template **page.contact**),
`outlets`, `careers`, `niloufer-tea`.

**Menus** (Online Store → Navigation). If a menu is missing, the theme falls back to the links below.

| Menu handle | Used for | Fallback |
|---|---|---|
| `main-menu` | Category bar under the header | Tea Powder, Cookies, Chai Biscuit Combos, Gift Hampers, Chocolates |
| `company` | Menu drawer | About us, Outlets, Careers, Contact |
| `footer-shop` | Footer, shop column | Collections |
| `footer` | Footer, service column | Policies |
| `collection-chips` | Category chips on collection pages | The five collections above |

## Section by section

Every part of the home page is its own section, so it can be moved, hidden or duplicated in the Customizer.

| Prototype part | Section file | What you edit |
|---|---|---|
| Announcement strip | `announcement-bar` | Text, help link |
| Header, search, offers and news strip, menu drawer | `header` | Menus, 6 news items (text and old price) |
| Hero slider | `hero-slider` | Intro slide and product slides: product, heading (`<em>` for the italic word), tagline, image, colours |
| Category shortcuts | `category-tiles` | Title, link, image |
| Shop carousel with filters and sort | `featured-collection` | Collection, filter buttons (match a product type or tag) |
| Gift boxes carousel | `featured-collection` (second copy) | Collection `gift-hampers`, filters off |
| Find the right gift box | `gift-picker` | Collection, budget limits |
| About with video | `video-about` | YouTube ID, text, three numbers |
| Chai through the day | `tea-timeline` | Six moments: hour, title, line, product |
| Video reels | `video-reels` | Four videos (Shopify video or .mp4 link) |
| Reviews | `testimonials` | Review text, name, role |
| Tea workshop | `workshop` | Rows, image, button |
| Footer | `footer` | Newsletter, link columns, social links, payment image |
| Cart drawer | `cart-drawer` | Updates itself, no setup |
| Product page | `main-product`, `product-reviews`, `product-recommendations` | Blocks can be reordered. Add your reviews app as an app block |
| Collection page | `main-collection` | Products per page, chips, sort |
| Cart, search, blog, article, 404, pages, contact form, customer accounts | `main-*` and `templates/customers/*` | |

Theme settings (Customize → Theme settings): logo, colours, page width, footer details, social links, cart behaviour.

## After importing

* **Products and collections inside sections are placeholders.** The theme could not read the live catalogue, so the default
  product handles were guessed from the product names. Open Customize and re-pick the product or collection in
  *Hero slider*, *Chai through the day* and the two carousels.
* Items shown in grey brackets such as `[Add upcoming dates]` are real gaps in the source content. Fill them in.
* Reviews on the product page need an app (Judge.me, Shopify Product Reviews and similar). Add it under
  *Product reviews → Add block → App*. The star rating on the product uses the `reviews.rating` and
  `reviews.rating_count` product metafields that those apps fill in.
* The four reel videos still point to the old store's files. Upload them in Content → Files and pick them in *Video reels*.
* Tea-room, gift box and product images that were used in the prototype are in `assets/`.

## Files

```
layout/        theme.liquid, password.liquid
sections/      26 sections plus header-group.json and footer-group.json
snippets/      product-card, pagination, meta-tags
templates/     JSON templates, customers/*.liquid, gift_card.liquid
config/        settings_schema.json, settings_data.json
locales/       en.default.json
assets/        theme-home.css, theme-product.css, theme-base.css, theme-extra.css, theme.js,
               hero-slider.js, featured-collection.js, gift-picker.js, tea-timeline.js,
               video-reels.js, video-about.js, product-page.js, collection-page.js, images
```

## Checked

* Shopify Theme Check (offline linter): 0 errors.
* Every section schema parses; every setting used in a template exists in its section; all assets, locale keys and theme settings referenced resolve.
* Not yet rendered inside a Shopify store, because no account is connected. Expect small visual tweaks after the first import.
