// The Kachin Relief Fund — interactions. The page still works if JavaScript is off.
document.documentElement.classList.add('js');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- Headline: reveal word by word ---------- */
$$('.split-words').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
});

/* ---------- Header shrink, scroll progress, floating buttons ---------- */
const header = $('.site-header');
const bar = $('.scroll-progress span');
const hero = $('.hero');
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - innerHeight;
  header.classList.toggle('is-scrolled', y > 20);
  if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  document.body.classList.toggle('show-floats', hero && y > hero.offsetHeight * 0.8);
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Highlight the current section in the menu ---------- */
const navLinks = $$('.site-nav a:not(.btn)');
if ('IntersectionObserver' in window) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });
}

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
  // stagger items that sit side by side
  $$('.cards, .gallery, .news-grid, .impact-grid').forEach((group) =>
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

/* ---------- Hero slideshow ---------- */
const slider = $('.hero-slider');
if (slider) {
  const slides = $$('.slide', slider);
  const dotsWrap = $('.slider-dots', slider);
  const progress = $('.slide-progress span', slider);
  const DURATION = 5500;
  let current = 0;
  let timer = null;
  let paused = false;

  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show photo ${i + 1}`);
    b.addEventListener('click', () => { show(i); restart(); });
    dotsWrap.appendChild(b);
    return b;
  });

  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      s.classList.toggle('is-active', n === current);
      s.setAttribute('aria-hidden', String(n !== current));
    });
    dots.forEach((d, n) => d.setAttribute('aria-current', String(n === current)));
  }
  function runProgress() {
    if (!progress || reduceMotion) return;
    progress.classList.remove('run');
    void progress.offsetWidth; // restart the CSS animation
    progress.style.setProperty('--dur', `${DURATION}ms`);
    progress.classList.add('run');
  }
  let remaining = DURATION;
  let startedAt = 0;
  function schedule(ms) {
    clearTimeout(timer);
    startedAt = Date.now();
    remaining = ms;
    timer = setTimeout(() => { show(current + 1); restart(); }, ms);
  }
  function restart() {
    if (reduceMotion || slides.length < 2) return;
    runProgress();
    if (!paused) schedule(DURATION); else remaining = DURATION;
  }
  slider.addEventListener('mouseenter', () => {
    paused = true; clearTimeout(timer);
    remaining = Math.max(remaining - (Date.now() - startedAt), 300);
  });
  slider.addEventListener('mouseleave', () => { paused = false; schedule(remaining); });

  $('.prev', slider).addEventListener('click', () => { show(current - 1); restart(); });
  $('.next', slider).addEventListener('click', () => { show(current + 1); restart(); });

  let touchX = null;
  slider.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) { show(current + (dx < 0 ? 1 : -1)); restart(); }
    touchX = null;
  });

  if (slides.length < 2) $$('.slider-btn, .slider-dots, .slide-progress', slider).forEach((el) => { el.hidden = true; });
  show(0);
  restart();
}

/* ---------- Gentle 3D tilt on the work cards (mouse only) ---------- */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
  $$('.card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `translateY(-10px) perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ---------- Spotlight that follows the pointer (events section) ---------- */
$$('.spotlight').forEach((sec) => {
  sec.addEventListener('mousemove', (e) => {
    const r = sec.getBoundingClientRect();
    sec.style.setProperty('--mx', `${e.clientX - r.left}px`);
    sec.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

/* ---------- Gallery lightbox ---------- */
const lb = $('.lightbox');
const items = $$('.g-item');
if (lb && items.length) {
  const img = $('img', lb);
  const cap = $('.lb-caption', lb);
  const count = $('.lb-count', lb);
  let idx = 0;
  let lastFocus = null;

  function open(i) {
    idx = (i + items.length) % items.length;
    const it = items[idx];
    const thumb = $('img', it);
    img.src = it.dataset.full;
    img.alt = thumb.alt;
    cap.textContent = $('span', it).textContent;
    count.textContent = `${idx + 1} / ${items.length}`;
    // replay the zoom-in animation on each photo
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
  }
  function show(i) {
    lastFocus = document.activeElement;
    open(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  }
  function close() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  items.forEach((it, i) => it.addEventListener('click', () => show(i)));
  $('.lb-close', lb).addEventListener('click', close);
  $('.lb-prev', lb).addEventListener('click', () => open(idx - 1));
  $('.lb-next', lb).addEventListener('click', () => open(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') open(idx - 1);
    if (e.key === 'ArrowRight') open(idx + 1);
    if (e.key === 'Tab') { // keep keyboard focus inside the viewer
      const f = $$('button', lb);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  let tx = null;
  lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 40) open(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });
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

/* ---------- Donation picker with Gift Aid ---------- */
// TODO: set DONATE_URL to the charity's real donation page.
// If the provider supports an amount parameter, it is added automatically.
const DONATE_URL = '#';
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
    donateLink.href = DONATE_URL === '#' ? '#' : `${DONATE_URL}?amount=${amount}`;
  }
}
$$('.amount').forEach((btn) => {
  btn.addEventListener('click', () => {
    $$('.amount').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    if (custom) custom.value = '';
    setAmount(Number(btn.dataset.amount));
  });
});
if (custom) {
  custom.addEventListener('input', () => {
    const v = Math.floor(Number(custom.value));
    if (v >= 1) {
      $$('.amount').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.amount) === v));
      setAmount(v);
    }
  });
}

/* ---------- Footer year ---------- */
const year = $('#year');
if (year) year.textContent = new Date().getFullYear();
