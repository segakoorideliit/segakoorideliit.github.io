// Eesti Segakooride Liidu fotogalerii. Without JavaScript the cards lie hidden, so the first lines stand them all up at once if anything below fails.
const lis = [...document.querySelectorAll('.fotod li, .albumid li')];

// 1. Full-window photo view (album pages). Without it the links open the photo itself.
const links = [...document.querySelectorAll('.fotod a')], d = document.getElementById('vaade');
if (d) {
  const img = d.querySelector('img'), txt = d.querySelector('p');
  let i = 0, x0 = null;
  const show = n => {
    i = (n + links.length) % links.length;
    img.src = links[i].href;
    img.alt = links[i].querySelector('img').alt;
    txt.textContent = (i + 1) + ' / ' + links.length;
    new Image().src = links[(i + 1) % links.length].href;
  };
  links.forEach((a, n) => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); show(n); d.showModal();
  }));
  d.querySelector('.eelmine').onclick = () => show(i - 1);
  d.querySelector('.jargmine').onclick = () => show(i + 1);
  d.querySelector('.sulge').onclick = () => d.close();
  d.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
  d.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  d.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
  });
  d.addEventListener('close', () => { links[i].focus(); });
}

// 2. The eye: 18 % down the window; it glides a little sideways after the mouse (SIDE = share of the page width).
const lava = document.querySelector('.lava'); let mx = .5, cx = .5, tick = false;
const SIDE = .16, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function eye() {
  tick = false; const r = lava.getBoundingClientRect();
  cx += (mx - cx) * .08;
  lava.style.perspectiveOrigin = (r.width * (.5 + (cx - .5) * SIDE)) + 'px ' + (innerHeight * .18 - r.top) + 'px';
  if (Math.abs(mx - cx) > .002) ask();
}
function ask() { if (!tick) { tick = true; requestAnimationFrame(eye); } }
if (lava) {
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  if (!calm) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth; ask(); } });
  eye();
}

// 3. Cards are drawn only near the window (.lahedal) and pop up the first time they come into view (.pysti).
if ('IntersectionObserver' in window) {
  const near = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lahedal', e.isIntersecting)), { rootMargin: '700px 0px 700px 0px' });
  const up = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('pysti'); up.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  lis.forEach(li => { near.observe(li); up.observe(li); });
} else lis.forEach(li => li.classList.add('lahedal', 'pysti'));

// 4. The grass rustles under the pointer. Sometimes a bird looks out, sometimes a butterfly escapes. Rabbit holes are not always empty either.
if (!calm) {
  const once = (el, cls, ms) => { if (el.classList.contains(cls)) return; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  document.querySelectorAll('.tutt').forEach(t => t.addEventListener('pointerenter', () => {
    t.classList.remove('sahin'); void t.offsetWidth; t.classList.add('sahin');
    if (t.classList.contains('piilub') || t.classList.contains('lendab')) return;
    const r = Math.random();
    if (r < .22) once(t, 'piilub', 2100);
    else if (r < .5) { t.style.setProperty('--dx', (Math.random() * 180 - 90).toFixed(0) + 'px'); once(t, 'lendab', 2700); }
  }));
  document.querySelectorAll('.urg').forEach(u => u.addEventListener('pointerenter', () => { if (Math.random() < .5) once(u, 'kikkis', 1900); }));
}
