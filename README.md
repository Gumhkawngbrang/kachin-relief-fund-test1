# The Kachin Relief Fund — website

Static website for **The Kachin Relief Fund** (UK registered charity no. 1148586).
Plain HTML, CSS and JavaScript, no build step, so it can be hosted free on **GitHub Pages**.

```
kachin-relief-site/
├── index.html            # the whole site (one page with sections)
├── css/style.css         # all styling and hover effects
├── js/main.js            # slideshow, gallery viewer, counters, donate picker, menu
├── assets/
│   ├── logo.png          # charity logo, transparent (for light backgrounds)
│   ├── logo-light.png    # same logo with white lettering (for dark backgrounds)
│   ├── favicon.png       # browser tab icon
│   ├── apple-touch-icon.png
│   └── images/           # photos: name.jpg (full size) and name-sm.jpg (thumbnail)
└── README.md
```

## Publish on GitHub Pages
1. Create a new **public** repository on GitHub (e.g. `kachin-relief-site`).
2. Click **uploading an existing file** and drag in everything *inside* this folder
   (index.html, README.md, css, js, assets). Not the outer folder itself. Then **Commit changes**.
3. **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → **Save**.
4. After 1–2 minutes the site is live at `https://YOUR-USERNAME.github.io/kachin-relief-site/`.

### Using kachinrelief.org.uk
Only once the trustees agree to replace the current site. In **Settings → Pages → Custom domain** enter
`kachinrelief.org.uk`, then at the domain registrar add:
- `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- `CNAME` record for `www` → `YOUR-USERNAME.github.io`
When it works, tick **Enforce HTTPS**.

## Before going live
- [x] **Donate button**: linked to the charity's Square page (`https://square.link/u/84GEkUPb`), with a QR code (`assets/donate-qr.png`) on the Donate page.
- [ ] **Gift Aid**: Square doesn't collect Gift Aid declarations. If the charity claims Gift Aid, it needs a separate declaration (e.g. a form or a donation platform that supports it).
- [ ] **Donation impact lines** in `js/main.js` (£10 / £25 / £50 / £100) are illustrative. Confirm wording with the charity.
- [ ] **Contact details**: phone number added (07944 240774). Add a postal address if the charity wants one shown.
- [ ] **Trustee photos**: the About us page shows initials. To add photos, put them in `assets/team/` and follow the comment on each card.
- [x] **Contact form**: connected to Formspree (`https://formspree.io/f/myejdggk`); messages go to the charity's inbox. Manage it at formspree.io.
- [ ] **News photos**: check each news story's photo matches the story.
- [ ] **Drafted wording**: the Bhamo appeal text and the "More ways you can help" cards (give monthly, fundraise, volunteer) were written for the redesign. Check the charity is happy with them.
- [ ] **Social media**: add links in the footer (marked TODO) if the charity has pages.
- [ ] **Event**: replace "Music For Food" (Nov 2025) with the next upcoming event.
- [ ] **Reports**: the two reports still link to PDFs on the old WordPress site. Upload the PDFs through Pages CMS (Reports) before the old site is switched off.
- [ ] **Campaign photos**: the raffle, Lashio and karate campaigns have no photos yet; add them in Pages CMS.
- [ ] **Shop**: replace the sample products, and add delivery and collection details.
- [ ] **Photo consent**: confirm the charity is happy to publish photos showing children's faces.

## Posting news (no coding)
News is edited with **Pages CMS** (app.pagescms.org). Each post is its own file in `content/news/`; photos go in `assets/news/`.
`data/news.json` (what the website reads) is rebuilt automatically from `content/news/`: don't edit it by hand.
Campaigns are in `content/campaigns/` (one file each) and are added to `data/news.json` with the category Campaign; they show on the Campaigns page along with any Emergency appeal posts.
The Our work page's areas and gallery come from `content/our-work.json` (photos in `assets/images/`).
Reports are in `content/reports/` (PDFs in `assets/reports/`) and are collected into `data/reports.json` the same way.
See **POSTING-NEWS.md** for the step-by-step guide for managers. The form is set up in `.pages.yml`.
- The News page and the home page "Latest news" load posts automatically, newest first.
- A post with "Show as an alert banner" ticked shows a red URGENT bar on every page.
- `.github/workflows/update-news.yml` runs after every save: it shrinks uploaded photos, removes location data, and rebuilds `data/news.json` (via `scripts/build-news.py`).
- Note: the news only loads when the site is served from a web address (e.g. GitHub Pages), not when `index.html` is opened directly from a computer.

## Daily news drafts
A scheduled Claude task runs each morning, looks for important Kachin State news from trusted sources and saves
up to two summaries as **drafts** in `content/news/` (with `source_name` and `source_url`). Drafts are not published:
`scripts/build-news.py` leaves them out of `data/news.json`. `data/auto-news-log.json` records the articles already
used so the same story isn't drafted twice. Note: the repository is public, so draft files can be seen by anyone
who browses the repository's files (they are only summaries of public news).

## How the pages work
The site is one file (`index.html`) split into pages. Each page is a block like
`<div class="view" id="about" data-title="About us">`, marked with a comment `PAGE: About us`.
Only the page you click in the menu is shown; its address is `…/#about`, so links can be shared.
To add a page, copy a whole `view` block, give it a new `id`, and add a menu link to `#that-id`.

## Shop
The Shop page (`#shop`) lists products as `<article class="product">` blocks in `index.html`.
The six items there now are **samples**. For each real product:
1. Put its photo in `assets/shop/` and replace the `product-ph` placeholder with `<img src="assets/shop/photo.jpg" alt="...">`.
2. Change the name, description, price and `data-category` (cards, gifts or clothing, or add a new filter button).
3. Make a Square payment link for the item, put it in the button's `href`, change the text to "Buy now",
   add `target="_blank" rel="noopener"`, and remove `is-disabled`, `aria-disabled` and `tabindex="-1"`.
4. Remove the "Sample item" badge and the yellow "Preview" notice once all items are real.

## Changing photos
- **Big photo slideshow** (top of page): edit the `<div class="hero-slide">` lines in `index.html`. Change the photo in `url(...)` and the caption in `data-caption`.
- **Gallery**: edit the `<button class="g-item">` blocks. `data-full` is the large photo; the `<img>` is the thumbnail.
  Add `g-wide` or `g-tall` to the class to make a photo span two columns or rows.
- Keep photos around 1400px wide (and a ~720px `-sm` copy for thumbnails) so the site loads quickly.
