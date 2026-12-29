/* menu */
const menu = document.getElementById('menu');
const burger = document.querySelector('.burger');
const setMenu = (open) => {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.querySelector('span').textContent = open ? 'إغلاق' : 'القائمة';
};
burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.nav')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); }
});

/* mark the section being read */
const links = [...menu.querySelectorAll('a')];
const mark = () => {
  const line = innerHeight * 0.3;
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  links.forEach((a, i) => {
    const r = document.querySelector(a.hash).getBoundingClientRect();
    const on = end ? i === links.length - 1 : r.top <= line && r.bottom > line;
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
};
addEventListener('scroll', mark, { passive: true });
mark();

/* photos open one after the other when the section is reached */
const grid = document.querySelector('.shots');
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  grid.classList.add('wait');
  new IntersectionObserver((entries, io) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    grid.classList.remove('wait');
    io.disconnect();
  }, { rootMargin: '0px 0px -15% 0px' }).observe(grid);
}

/* photo viewer */
const viewer = document.querySelector('.viewer');
const shots = [...document.querySelectorAll('.shot')];
let at = 0;
const show = (i) => {
  at = (i + shots.length) % shots.length;
  const img = shots[at].querySelector('img');
  const big = viewer.querySelector('img');
  big.src = img.src;
  big.alt = img.alt;
  viewer.querySelector('p').textContent = shots[at].textContent;
};
shots.forEach((s, i) => s.addEventListener('click', () => { show(i); viewer.showModal(); }));
viewer.querySelector('.v-close').addEventListener('click', () => viewer.close());
viewer.querySelector('.v-next').addEventListener('click', () => show(at + 1));
viewer.querySelector('.v-prev').addEventListener('click', () => show(at - 1));
viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') show(at + 1);
  if (e.key === 'ArrowRight') show(at - 1);
});

/* the form only writes the WhatsApp message; nothing is stored or sent from here */
document.querySelector('.ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const place = data.get('place').trim();
  const text = ['مرحباً، أرغب بطلب عرض سعر لمشروع دكت.', `نوع المشروع: ${data.get('kind')}`, place && `الموقع: ${place}`].filter(Boolean).join('\n');
  window.open(`${e.target.action}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
});

/* the air from the duct changes the title and its text */
const hero = document.querySelector('.hero');
const swaps = [...hero.querySelectorAll('.swap')];
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let now = 0;
  const change = () => {
    const next = (now + 1) % swaps[0].children.length;
    swaps.forEach((s) => {
      [...s.children].forEach((c) => c.classList.remove('off', 'in'));
      s.children[now].classList.replace('on', 'off');
      s.children[next].classList.add('on', 'in');
    });
    now = next;
    setTimeout(blow, 5200);
  };
  const blow = () => {
    const away = document.hidden || hero.getBoundingClientRect().bottom < 120;
    const reading = matchMedia('(hover: hover)').matches && hero.querySelector('.hero-copy').matches(':hover');
    if (away || reading) { setTimeout(blow, 1000); return; }
    if (!window.ductBlow || !window.ductBlow(swaps[0], change)) change();
  };
  setTimeout(blow, 3200);
}
