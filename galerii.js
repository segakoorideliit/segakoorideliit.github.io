// Opens photos in a full-window view; without JavaScript the links open the photo itself.
const links = [...document.querySelectorAll('.fotod a')], d = document.getElementById('vaade');
const img = d.querySelector('img'), txt = d.querySelector('p');
let i = 0, x0 = null;
function show(n) {
  i = (n + links.length) % links.length;
  img.src = links[i].href;
  img.alt = links[i].querySelector('img').alt;
  txt.textContent = (i + 1) + ' / ' + links.length;
  new Image().src = links[(i + 1) % links.length].href;
}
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
