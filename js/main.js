// The Kachin Relief Fund — interactions. The page still works if JavaScript is off.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Headline: reveal word by word ---------- */
$$('.split-words').forEach((el) => {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.innerHTML = text.split(/\s+/).map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
});

/* ---------- Header shrink, scroll progress, floating buttons ---------- */
const header = $('.site-header');
const bar = $('.scroll-progress span');
const hero = $('.hero');
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('is-scrolled', y > 40);
  if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  document.body.classList.toggle('show-floats', y > Math.max(hero ? hero.offsetHeight * 0.8 : 0, 400));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Pages: show only the page that was clicked ----------
   Each <div class="view" id="..."> in index.html is one page.
   A link to #about shows the About page; a link to something inside a page
   (for example #gallery) opens that page and scrolls to it. */
const views = $$('.view');
const navLinks = $$('.site-nav a');
const SITE = 'The Kachin Relief Fund';
function route() {
  if (!views.length) return;
  const id = decodeURIComponent(location.hash.slice(1));
  const target = id ? document.getElementById(id) : null;
  let view = target ? (target.classList.contains('view') ? target : target.closest('.view')) : null;
  if (target && !view) {
    // a link outside the pages, such as "back to top"
    if (!views.some((v) => v.classList.contains('is-active'))) views[0].classList.add('is-active');
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    return;
  }
  if (!view) view = views[0];
  const changed = !view.classList.contains('is-active');
  views.forEach((v) => v.classList.toggle('is-active', v === view));
  navLinks.forEach((a) => {
    const on = a.getAttribute('href') === `#${view.id}` && !a.classList.contains('nav-parent');
    a.classList.toggle('is-current', on && !a.classList.contains('btn'));
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  const parent = $('.nav-parent');
  if (parent) parent.classList.toggle('is-current', ['work', 'campaigns', 'reports'].includes(view.id));
  $$('.has-sub.open').forEach((el) => el.classList.remove('open'));
  document.title = view.id === 'home' ? `${SITE} | Supporting Kachin IDPs` : `${view.dataset.title} | ${SITE}`;
  if (target && target !== view) {
    requestAnimationFrame(() => target.scrollIntoView({ behavior: changed || reduceMotion ? 'auto' : 'smooth' }));
  } else {
    window.scrollTo({ top: 0, behavior: changed || reduceMotion ? 'auto' : 'smooth' });
  }
  if (changed) {
    // let newly shown parts animate in
    $$('.reveal', view).forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) el.classList.add('is-visible');
    });
  }
}
addEventListener('hashchange', route);
// clicking a link to the page you're already on goes back to its top
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); }
});
route();

/* ---------- Mobile menu ---------- */
const toggle = $('.nav-toggle');
const nav = $('#site-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('is-open', !open);
  });
  $$('a', nav).forEach((a) => a.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  }));
}

/* ---------- Fade sections in as they scroll into view ---------- */
const reveals = $$('.reveal');
if ('IntersectionObserver' in window && !reduceMotion) {
  $$('.tiles, .gallery, .news-grid, .stats-grid, .help-grid').forEach((group) =>
    $$('.reveal', group).forEach((el, i) => el.style.setProperty('--delay', `${(i % 4) * 0.1}s`)));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-visible'));
}

/* ---------- Count-up numbers ---------- */
const counters = $$('.count');
counters.forEach((el) => {
  if (el.dataset.fromYear) el.dataset.target = new Date().getFullYear() - Number(el.dataset.fromYear);
});
function runCount(el) {
  const target = Number(el.dataset.target);
  if (reduceMotion) { el.textContent = target; return; }
  const start = performance.now();
  const dur = 1600;
  (function tick(now) {
    const p = Math.min((now - start) / dur, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  })(start);
}
if ('IntersectionObserver' in window) {
  const co = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } });
  }, { threshold: 0.6 });
  counters.forEach((el) => co.observe(el));
} else {
  counters.forEach((el) => { el.textContent = el.dataset.target; });
}

/* ---------- Full-width hero slideshow ---------- */
const slides = $$('.hero-slide');
const heroDots = $('.hero-dots');
const heroCaption = $('.hero-caption');
if (slides.length) {
  const DURATION = 6000;
  let current = 0;
  let timer = null;
  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show photo ${i + 1}`);
    b.style.setProperty('--dur', `${DURATION}ms`);
    b.addEventListener('click', () => { show(i); start(); });
    heroDots.appendChild(b);
    return b;
  });
  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle('is-active', n === current));
    dots.forEach((d, n) => {
      d.removeAttribute('aria-current');
      d.classList.toggle('done', n < current);
    });
    void dots[current].offsetWidth; // restart the fill animation
    dots[current].setAttribute('aria-current', 'true');
    if (heroCaption) {
      heroCaption.classList.add('swap');
      setTimeout(() => { heroCaption.textContent = slides[current].dataset.caption || ''; heroCaption.classList.remove('swap'); }, 300);
    }
  }
  function start() {
    clearInterval(timer);
    if (!reduceMotion && slides.length > 1) timer = setInterval(() => show(current + 1), DURATION);
  }
  // pause while the tab is hidden
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(timer); else start(); });
  show(0);
  start();
}

/* ---------- Photo viewer (gallery and news photos) ---------- */
const lb = $('.lightbox');
let openLightbox = () => {};
if (lb) {
  const img = $('img', lb);
  const cap = $('.lb-caption', lb);
  const count = $('.lb-count', lb);
  let list = [];
  let idx = 0;
  let lastFocus = null;
  function show(i) {
    idx = (i + list.length) % list.length;
    img.src = list[idx].src;
    img.alt = list[idx].alt || '';
    cap.textContent = list[idx].caption || '';
    count.textContent = list.length > 1 ? `${idx + 1} / ${list.length}` : '';
    $$('.lb-nav', lb).forEach((b) => { b.hidden = list.length < 2; });
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
  }
  openLightbox = (photos, i = 0) => {
    if (!photos.length) return;
    list = photos;
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  };
  function close() {
    lb.hidden = true;
    if ($('#post-modal')?.hidden !== false) document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  $('.lb-close', lb).addEventListener('click', close);
  $('.lb-prev', lb).addEventListener('click', () => show(idx - 1));
  $('.lb-next', lb).addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'Tab') {
      const f = $$('button:not([hidden])', lb);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  let tx = null;
  lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });
}
function bindGallery() {
  const galleryItems = $$('.g-item');
  const galleryPhotos = galleryItems.map((it) => ({ src: it.dataset.full, alt: $('img', it).alt, caption: $('span', it).textContent }));
  galleryItems.forEach((it, i) => { it.onclick = () => openLightbox(galleryPhotos, i); });
}
bindGallery();

/* ---------- News: loaded from data/news.json (edited with Pages CMS) ---------- */
const CATEGORY_LABELS = { emergency: 'Emergency appeal', news: 'News', campaign: 'Campaign', announcement: 'Announcement', event: 'Event' };
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Pages CMS saves photos as "/assets/news/photo.jpg"; drop the leading "/" so it also works on a github.io sub-address
const photoUrl = (p) => {
  const v = String(p || '').trim();
  if (/^https?:\/\//i.test(v)) return v;
  return v.replace(/^\/+/, '').replace(/^(\.\.\/)+/, '');
};
const fmtDate = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || '');
  if (!m) return '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};
const toParagraphs = (t) => esc(t).trim().split(/\n\s*\n/).filter(Boolean)
  .map((para) => `<p>${para.replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</p>`).join('');
const excerpt = (t, n = 150) => { const one = String(t || '').replace(/\s+/g, ' ').trim(); return one.length > n ? `${one.slice(0, n).replace(/\s+\S*$/, '')}…` : one; };

let posts = [];
function cardHTML(post, i) {
  const photo = post.photos[0];
  const label = CATEGORY_LABELS[post.category] || 'News';
  const date = fmtDate(post.date);
  return `<article class="story story-link reveal is-visible${post.category === 'emergency' ? ' story-urgent' : ''}" data-post="${i}" tabindex="0" role="button" aria-label="Read: ${esc(post.title)}">
    <div class="story-img">${photo ? `<img src="${esc(photo)}" alt="" loading="lazy">` : '<div class="story-ph" aria-hidden="true"><img src="assets/logo-light.png" alt=""></div>'}<span class="tag${post.category === 'emergency' ? ' tag-urgent' : ''}">${esc(label)}</span>${post.photos.length > 1 ? `<span class="photo-count">${post.photos.length} photos</span>` : ''}</div>
    <div class="story-body">
      ${date ? `<time class="story-date">${esc(date)}</time>` : ''}
      <h3>${esc(post.title)}</h3>
      <p>${esc(excerpt(post.text))}</p>
      <span class="read-more">Read more</span>
    </div>
  </article>`;
}
function bindCards(root) {
  $$('.story-link', root).forEach((el) => {
    const open = () => openPost(posts[Number(el.dataset.post)]);
    el.addEventListener('click', open);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}

const modal = $('#post-modal');
let modalReturn = null;
function openPost(post) {
  if (!modal || !post) return;
  modalReturn = document.activeElement;
  const photos = post.photos.map((src) => ({ src, alt: post.title, caption: post.title }));
  $('.post-hero', modal).innerHTML = post.photos[0] ? `<button type="button" class="post-hero-btn" aria-label="View photo full size"><img src="${esc(post.photos[0])}" alt=""></button>` : '';
  const tag = $('.post-meta .tag', modal);
  tag.textContent = CATEGORY_LABELS[post.category] || 'News';
  tag.classList.toggle('tag-urgent', post.category === 'emergency');
  $('.post-meta time', modal).textContent = fmtDate(post.date);
  $('#post-title').textContent = post.title;
  $('.post-text', modal).innerHTML = toParagraphs(post.text);
  const kac = $('.post-kachin', modal);
  kac.innerHTML = post.text_kachin ? toParagraphs(post.text_kachin) : '';
  kac.hidden = !post.text_kachin;
  const src = $('.post-source', modal);
  if (src) {
    const name = post.source_name || (post.source_url ? new URL(post.source_url).hostname.replace(/^www\./, '') : '');
    src.innerHTML = post.source_url ? `Source: <a href="${esc(post.source_url)}" target="_blank" rel="noopener">${esc(name)} ↗</a>` : (name ? `Source: ${esc(name)}` : '');
    src.hidden = !name;
  }
  const thumbs = $('.post-photos', modal);
  thumbs.innerHTML = post.photos.length > 1 ? post.photos.map((src, i) => `<button type="button" data-i="${i}" aria-label="View photo ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('') : '';
  $$('button', thumbs).forEach((b) => b.addEventListener('click', () => openLightbox(photos, Number(b.dataset.i))));
  const hero = $('.post-hero-btn', modal);
  if (hero) hero.addEventListener('click', () => openLightbox(photos, 0));
  modal.hidden = false;
  modal.scrollTop = 0;
  document.body.style.overflow = 'hidden';
  $('.post-close', modal).focus();
}
function closePost() {
  modal.hidden = true;
  document.body.style.overflow = '';
  if (modalReturn) modalReturn.focus();
}
if (modal) {
  $('.post-close', modal).addEventListener('click', closePost);
  modal.addEventListener('click', (e) => { if (e.target === modal) closePost(); });
  $('.post-donate', modal).addEventListener('click', () => { modal.hidden = true; document.body.style.overflow = ''; });
  document.addEventListener('keydown', (e) => { if (!modal.hidden && e.key === 'Escape') closePost(); });
}

async function loadNews() {
  let data;
  try {
    const res = await fetch('data/news.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch (err) {
    const cl = $('#campaign-list');
    if (cl) cl.innerHTML = '<p class="empty-news">Campaigns couldn\'t be loaded just now. Please refresh the page.</p>';
    return; // keep the stories written into the News page
  }
  if (!Array.isArray(data)) return;
  posts = data
    .filter((p) => p && !p.draft && String(p.title || '').trim())
    .map((p, order) => ({
      title: String(p.title).trim(),
      date: p.date || '',
      category: p.category || 'news',
      alert: !!p.alert,
      photos: (Array.isArray(p.photos) ? p.photos : (p.photos ? [p.photos] : [])).map(photoUrl).filter(Boolean),
      text: p.text || '',
      text_kachin: p.text_kachin || '',
      source_name: p.source_name || '',
      source_url: /^https?:\/\//i.test(p.source_url || '') ? p.source_url : '',
      order,
    }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.order - b.order);
  // posts with a date first (newest first), undated posts after, in the order they were added
  posts.sort((a, b) => (!!b.date - !!a.date));

  const list = $('#news-list');
  const more = $('#news-more');
  const PAGE = 9;
  let shown = PAGE;
  function renderList() {
    list.innerHTML = posts.length ? posts.slice(0, shown).map((p) => cardHTML(p, posts.indexOf(p))).join('') : '<p class="empty-news">No news yet. Check back soon.</p>';
    bindCards(list);
    if (more) more.hidden = posts.length <= shown;
  }
  if (list) {
    renderList();
    if (more) more.addEventListener('click', () => { shown += PAGE; renderList(); });
  }

  const campaignList = $('#campaign-list');
  if (campaignList) {
    const camps = posts.filter((p) => p.category === 'campaign' || p.category === 'emergency');
    campaignList.innerHTML = camps.length ? camps.map((p) => cardHTML(p, posts.indexOf(p))).join('') : '<p class="empty-news">No campaigns yet. Check back soon.</p>';
    bindCards(campaignList);
  }

  const homeNews = $('#home-news');
  const homeList = $('#home-news-list');
  if (homeNews && homeList && posts.length) {
    homeList.innerHTML = posts.slice(0, 3).map((p, i) => cardHTML(p, i)).join('');
    bindCards(homeList);
    homeNews.hidden = false;
  }

  const urgent = posts.find((p) => p.alert);
  const bar = $('#alert-bar');
  if (urgent && bar) {
    const key = `krf-alert-${urgent.title}-${urgent.date}`;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(key) === '1'; } catch (e) { /* storage unavailable */ }
    if (!dismissed) {
      $('#alert-link').innerHTML = `${esc(urgent.title)} <span aria-hidden="true">→</span>`;
      $('#alert-link').addEventListener('click', () => openPost(urgent));
      $('#alert-close').addEventListener('click', () => {
        bar.hidden = true;
        try { sessionStorage.setItem(key, '1'); } catch (e) { /* storage unavailable */ }
      });
      bar.hidden = false;
    }
  }
}
loadNews();

/* ---------- Our work: areas and gallery from content/our-work.json (edited with Pages CMS) ---------- */
async function loadOurWork() {
  let data;
  try {
    const res = await fetch('content/our-work.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch (err) {
    return; // keep the cards and photos written into the page
  }
  const areasBox = $('#work-areas');
  const areas = (Array.isArray(data.areas) ? data.areas : []).filter((a) => a && a.title);
  if (areasBox && areas.length) {
    areasBox.innerHTML = areas.map((a) => `<a href="#donate" class="tile reveal is-visible">
      <div class="tile-img">${a.photo ? `<img src="${esc(photoUrl(a.photo))}" alt="" loading="lazy">` : '<div class="story-ph" aria-hidden="true"><img src="assets/logo-light.png" alt=""></div>'}</div>
      <div class="tile-body">
        <h3>${esc(a.title)}</h3>
        <p>${esc(a.text || '')}</p>
        <span class="tile-link">${esc(a.button || 'Support this work')}</span>
      </div>
    </a>`).join('');
  }
  const galleryBox = $('#gallery-grid');
  const photos = (Array.isArray(data.gallery) ? data.gallery : []).filter((g) => g && g.photo);
  if (galleryBox && photos.length) {
    // a varied layout: some photos wide, some tall
    const shape = (i) => (i % 6 === 0 ? ' g-wide' : i % 6 === 2 ? ' g-tall' : i % 6 === 5 ? ' g-wide' : '');
    galleryBox.innerHTML = photos.map((g, i) => {
      const src = esc(photoUrl(g.photo));
      return `<button class="g-item${shape(i)} reveal is-visible" data-full="${src}"><img src="${src}" alt="${esc(g.caption || '')}" loading="lazy"><span>${esc(g.caption || '')}</span></button>`;
    }).join('');
    bindGallery();
  }
}
loadOurWork();

/* ---------- Reports: loaded from data/reports.json (edited with Pages CMS) ---------- */
const REPORT_TYPES = { annual: 'Annual report', accounts: 'Accounts', project: 'Project report', other: 'Report' };
async function loadReports() {
  const box = $('#report-list');
  if (!box) return;
  let data;
  try {
    const res = await fetch('data/reports.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    data = await res.json();
  } catch (err) {
    box.innerHTML = '<p class="empty-news">Reports couldn\'t be loaded just now. Please refresh the page.</p>';
    return;
  }
  if (!Array.isArray(data) || !data.length) { box.innerHTML = '<p class="empty-news">No reports yet.</p>'; return; }
  box.innerHTML = data.map((r) => {
    const url = photoUrl(r.url);
    const isPdf = /\.pdf($|\?)/i.test(url);
    return `<article class="report reveal is-visible">
      <span class="report-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 2h8l6 6v14H6V2Zm7 1.5V9h5.5L13 3.5ZM8 13h8v1.5H8V13Zm0 3h8v1.5H8V16Z"/></svg>${isPdf ? '<b>PDF</b>' : ''}</span>
      <div class="report-body">
        <p class="report-meta">${esc([REPORT_TYPES[r.type] || 'Report', r.year].filter(Boolean).join(' · '))}</p>
        <h3>${esc(r.title)}</h3>
        ${r.description ? `<p>${esc(r.description)}</p>` : ''}
      </div>
      <a class="btn btn-small" href="${esc(url)}" target="_blank" rel="noopener">${isPdf ? 'Download' : 'Open'} <span class="arrow" aria-hidden="true">↓</span><span class="sr-only"> ${esc(r.title)} (opens in a new tab)</span></a>
    </article>`;
  }).join('');
}
loadReports();

/* ---------- "What we do" drop-down on touch screens ---------- */
const subParent = $('.nav-parent');
if (subParent) {
  subParent.addEventListener('click', (e) => {
    const item = subParent.closest('.has-sub');
    const wide = window.matchMedia('(min-width: 861px)').matches;
    const touch = window.matchMedia('(hover: none)').matches;
    if (wide && touch && !item.classList.contains('open')) { e.preventDefault(); item.classList.add('open'); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.has-sub')) $$('.has-sub.open').forEach((el) => el.classList.remove('open')); });
}

/* ---------- Supporter quotes rotate ---------- */
const quotes = $$('.quote');
const qDots = $('.quote-dots');
if (quotes.length > 1 && qDots) {
  let q = 0;
  let qTimer;
  const qd = quotes.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show quote ${i + 1}`);
    b.addEventListener('click', () => { showQ(i); startQ(); });
    qDots.appendChild(b);
    return b;
  });
  function showQ(i) {
    q = i;
    quotes.forEach((el, n) => el.classList.toggle('is-active', n === q));
    qd.forEach((d, n) => d.setAttribute('aria-current', String(n === q)));
  }
  function startQ() {
    clearInterval(qTimer);
    if (!reduceMotion) qTimer = setInterval(() => showQ((q + 1) % quotes.length), 6000);
  }
  showQ(0);
  startQ();
}

/* ---------- Donations ---------- */
// The charity's Square payment page. The amount is confirmed on Square's page,
// so the buttons here only show what a gift can do and the Gift Aid total.
const DONATE_URL = 'https://square.link/u/84GEkUPb';
const impacts = {
  10: '£10 helps provide food essentials for a displaced family.',
  25: '£25 helps provide essential medicines for an IDP camp clinic.',
  50: '£50 helps provide study materials for children in IDP camps.',
  100: '£100 helps fund emergency relief where it is needed most.',
};
const impactText = $('#impact-text');
const donateLink = $('#donate-link');
const giftAid = $('#giftaid-total');
const custom = $('#custom-amount');
const fmt = (n) => `£${Number.isInteger(n) ? n : n.toFixed(2)}`;

function setAmount(amount) {
  if (!amount || amount < 1) return;
  const msg = impacts[amount] || `${fmt(amount)} helps bring food, medicine and education to displaced Kachin families.`;
  if (impactText && impactText.textContent !== msg) {
    impactText.classList.add('swap');
    setTimeout(() => { impactText.textContent = msg; impactText.classList.remove('swap'); }, 180);
  }
  if (giftAid) giftAid.textContent = fmt(Math.round(amount * 125) / 100);
  if (donateLink) {
    donateLink.firstChild.textContent = `Donate ${fmt(amount)} `;
    donateLink.href = DONATE_URL;
  }
  $$('.amount').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.amount) === amount));
}
$$('.amount').forEach((btn) => btn.addEventListener('click', () => {
  if (custom) custom.value = '';
  setAmount(Number(btn.dataset.amount));
}));
if (custom) {
  custom.addEventListener('input', () => {
    const v = Math.floor(Number(custom.value));
    if (v >= 1) setAmount(v);
  });
}

// Quick donate in the hero: pick an amount, then jump to the donate box with it chosen
const heroDonate = $('#hero-donate');
let heroAmount = 25;
$$('.chip').forEach((chip) => chip.addEventListener('click', () => {
  $$('.chip').forEach((c) => c.classList.remove('is-active'));
  chip.classList.add('is-active');
  heroAmount = Number(chip.dataset.amount);
  if (heroDonate) heroDonate.firstChild.textContent = `Donate ${fmt(heroAmount)} now `;
}));
if (heroDonate) heroDonate.addEventListener('click', () => {
  if (custom) custom.value = '';
  setAmount(heroAmount);
});

/* ---------- Shop: products from data/shop.json (edited with Pages CMS) ---------- */
const SHOP_CATEGORIES = { cards: 'Cards', gifts: 'Gifts', clothing: 'Clothing', food: 'Food', books: 'Books and music', other: 'Other' };
const SHOP_ICON = '<svg viewBox="0 0 24 24"><path d="M7 8V7a5 5 0 0 1 10 0v1h3l-1 13H5L4 8h3Zm2 0h6V7a3 3 0 0 0-6 0v1Z"/></svg>';
const fmtPrice = (p) => {
  const v = String(p || '').trim().replace(/^£\s*/, '');
  if (!v) return '';
  const n = Number(v);
  return Number.isFinite(n) ? `£${Number.isInteger(n) ? n : n.toFixed(2)}` : `£${v}`;
};
async function loadShop() {
  const grid = $('#product-grid');
  if (!grid) return;
  let items;
  try {
    const res = await fetch('data/shop.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    items = await res.json();
  } catch (err) {
    grid.innerHTML = '<p class="empty-news">The shop couldn\'t be loaded just now. Please refresh the page.</p>';
    return;
  }
  if (!Array.isArray(items) || !items.length) {
    grid.innerHTML = '<p class="empty-news">Our shop is coming soon. Please check back later.</p>';
    return;
  }
  items = items.map((it) => ({ ...it, photos: (it.photos || []).map(photoUrl).filter(Boolean), link: /^https?:\/\//i.test(it.square_link || '') ? it.square_link : '' }));
  grid.innerHTML = items.map((it, i) => {
    let button;
    if (it.sample) button = '<span class="btn btn-small is-disabled" aria-disabled="true">Example only</span>';
    else if (it.sold_out) button = '<span class="btn btn-small is-disabled" aria-disabled="true">Sold out</span>';
    else if (it.link) button = `<a href="${esc(it.link)}" class="btn btn-small btn-shine" target="_blank" rel="noopener">Buy now <span class="arrow" aria-hidden="true">→</span><span class="sr-only"> ${esc(it.name)} (opens Square checkout in a new tab)</span></a>`;
    else button = '<span class="btn btn-small is-disabled" aria-disabled="true">Coming soon</span>';
    const photo = it.photos[0];
    return `<article class="product reveal is-visible${it.sold_out ? ' is-sold-out' : ''}" data-category="${esc(it.category)}">
      <div class="product-img">
        ${photo ? `<button type="button" class="product-photo" data-i="${i}" aria-label="View photos of ${esc(it.name)}"><img src="${esc(photo)}" alt="${esc(it.name)}" loading="lazy"></button>` : `<div class="product-ph" aria-hidden="true">${SHOP_ICON}<span>Photo coming soon</span></div>`}
        ${it.sample ? '<span class="sample-badge">Example</span>' : ''}
        ${it.sold_out ? '<span class="sold-badge">Sold out</span>' : ''}
        ${it.photos.length > 1 ? `<span class="photo-count">${it.photos.length} photos</span>` : ''}
      </div>
      <div class="product-body">
        <h3>${esc(it.name)}</h3>
        ${it.description ? `<p>${esc(it.description)}</p>` : ''}
        ${it.options ? `<p class="product-options">${esc(it.options)}</p>` : ''}
        <div class="product-foot">
          <strong class="price">${esc(fmtPrice(it.price))}</strong>
          ${button}
        </div>
      </div>
    </article>`;
  }).join('');
  $$('.product-photo', grid).forEach((b) => b.addEventListener('click', () => {
    const it = items[Number(b.dataset.i)];
    openLightbox(it.photos.map((src) => ({ src, alt: it.name, caption: it.name })), 0);
  }));

  const notice = $('#shop-notice');
  if (notice) notice.hidden = !items.some((it) => it.sample);

  // category buttons only for categories that have products
  const filterBox = $('#shop-filters');
  const cats = [...new Set(items.map((it) => it.category))];
  if (filterBox && cats.length > 1) {
    filterBox.innerHTML = ['<button type="button" class="filter is-active" data-filter="all">All</button>']
      .concat(cats.map((c) => `<button type="button" class="filter" data-filter="${esc(c)}">${esc(SHOP_CATEGORIES[c] || c)}</button>`)).join('');
    filterBox.hidden = false;
    const products = $$('.product', grid);
    $$('.filter', filterBox).forEach((btn) => btn.addEventListener('click', () => {
      $$('.filter', filterBox).forEach((b) => b.classList.toggle('is-active', b === btn));
      const f = btn.dataset.filter;
      products.forEach((p) => {
        const show = f === 'all' || p.dataset.category === f;
        p.hidden = !show;
        if (show) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
      });
    }));
  }
}
loadShop();

/* ---------- Contact form ----------
   Messages go through Formspree to the charity's inbox. Manage the form at formspree.io.
   If this is ever emptied, the form falls back to a normal (non-JavaScript) Formspree submit. */
const FORM_ENDPOINT = 'https://formspree.io/f/myejdggk';
const form = $('#contact-form');
const thanks = $('#form-thanks');
if (form) {
  const errorBox = $('.form-error', form);
  const submitBtn = $('button[type="submit"]', form);
  const btnHTML = submitBtn.innerHTML;
  const showError = (msg) => { errorBox.textContent = msg; errorBox.hidden = false; };

  function validate() {
    let ok = true;
    $$('.field', form).forEach((f) => {
      const input = $('input, textarea', f);
      const valid = input.checkValidity() && input.value.trim() !== '';
      f.classList.toggle('invalid', !valid);
      if (!valid && ok) { input.focus(); ok = false; }
    });
    return ok;
  }
  $$('.field input, .field textarea', form).forEach((el) =>
    el.addEventListener('input', () => el.closest('.field').classList.remove('invalid')));

  form.addEventListener('submit', async (e) => {
    errorBox.hidden = true;
    if (!validate()) { e.preventDefault(); showError('Please fill in your name, a valid email address and your message.'); return; }
    if (!FORM_ENDPOINT) return; // no form service yet: let the browser open the email app
    e.preventDefault();
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" aria-hidden="true"></span> Sending…';
    try {
      const data = new FormData(form);
      data.append('_subject', `Website message from ${data.get('name')}`);
      const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      form.reset();
      form.hidden = true;
      thanks.hidden = false;
      thanks.focus();
    } catch (err) {
      showError('Sorry, your message could not be sent. Please try again, or email us at info@kachinrelief.org.uk.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = btnHTML;
    }
  });
  const again = $('#send-another');
  if (again) again.addEventListener('click', () => { thanks.hidden = true; form.hidden = false; $('input', form).focus(); });
}

/* ---------- Footer year ---------- */
const year = $('#year');
if (year) year.textContent = new Date().getFullYear();
