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

// 5. The golden notes game (Mihkel 19.12.2026). Bring a golden note to the staff: drag it with the mouse, or hold it for a moment on a phone
//    (the page then stands still until you let go). Tuljak albums: every note reveals the next note of the opening of Miina Härma's "Tuljak"
//    ("Terve vald oli kokku aetud"; read from the 1939 print Mihkel photographed; kept in this browser across the Tuljak albums).
//    Elsewhere: your own tune -- where you drop the note sets its pitch. Click the staff to hear it; the cross starts over.
(() => {
  const box = document.querySelector('.noodijoon'); if (!box) return;
  const mode = box.dataset.viis, NS = 'http://www.w3.org/2000/svg', MAX = 16, X0 = 50, DX = 23;
  const STEPS = ['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5'];
  const HZ = {C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392,A4:440,B4:493.88,C5:523.25,D5:587.33,E5:659.25,F5:698.46,G5:783.99,A5:880};
  const yOf = p => 59 - STEPS.indexOf(p) * 4.5;                       // staff lines at y = 50, 41, 32, 23, 14 (E4 G4 B4 D5 F5)
  // [pitch, length in sixteenths]
  const TULJAK = [['B4',3],['B4',1],['B4',1],['A4',1],['B4',1],['C5',1],['D5',2],['D5',2],['B4',1],['A4',1],['B4',2]];
  // The melody's figures, as [first note, number of notes]: long-short B B | B-A | B-C | D | D | B-A | B. In Tuljak albums the floating pieces are
  // these figures (Mihkel 19.12.2026), the next three in order; the staff takes only the one that comes next.
  const GR = [[0,2],[2,2],[4,2],[6,1],[7,1],[8,2],[10,1]];
  const nextG = () => GR.findIndex(([s]) => s >= tune.length);                  // -1 when the melody is complete
  let tune = [];
  if (mode === 'tuljak') { const n = Math.min(TULJAK.length, +(localStorage.getItem('esl-tuljak') || 0)); tune = TULJAK.slice(0, Math.max(0, ...GR.map(([s, c]) => s + c).filter(e => e <= n))); }
  box.innerHTML = '<svg viewBox="0 0 430 66" preserveAspectRatio="xMaxYMid meet"><g class="jooned">' +
    [14,23,32,41,50].map((y, i) => `<path d="M34 ${y}q50 ${i % 2 ? -1 : 1} 99 0t99 0 99 0 96 0"/>`).join('') +
    '<path d="M34 14v36M427 14v36M423.5 14v36"/></g><g class="voti" transform="translate(4 11) scale(.3)"><path d="' +
    document.querySelector('.logo path').getAttribute('d') + '" transform="translate(-40 -28)"/></g><g class="pead"></g>' +
    '<g class="puhasta"><title>Alusta otsast</title><circle cx="417" cy="6" r="6"/><path d="M414 3l6 6M420 3l-6 6"/></g></svg><span class="silt2"></span>';
  const svg = box.querySelector('svg'), heads = box.querySelector('.pead'), label = box.querySelector('.silt2');
  function draw() {
    heads.innerHTML = tune.map(([p, len], i) => { const x = X0 + i * DX, y = yOf(p), up = y > 30;
      return (y > 54 ? `<path class="abi" d="M${x - 8} 59h16"/>` : '') + (y < 10 ? `<path class="abi" d="M${x - 8} 5h16"/>` : '') +
        (len === 3 ? `<circle class="punkt" cx="${x + 9}" cy="${y - (Math.round(y / 4.5) % 2 ? 0 : 2.2)}" r="1.5"/>` : '') + `<ellipse cx="${x}" cy="${y}" rx="5.2" ry="3.7" transform="rotate(-20 ${x} ${y})"/><path d="M${up ? x + 4.6 : x - 4.6} ${y}v${up ? -24 : 24}"/>`; }).join('') +
      (mode === 'tuljak' && tune.length > 6 ? `<path class="takt" d="M${X0 + 5.5 * DX} 14v36"/>` : '');
    box.classList.toggle('taidetud', tune.length > 0);
    label.textContent = mode === 'tuljak' ? (tune.length >= TULJAK.length ? 'Miina Härma „Tuljak“' : tune.length ? tune.length + ' / ' + TULJAK.length : '') : '';
  }
  let ac;
  function play(list) {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { return; }
    let t = ac.currentTime + .05; const unit = .15;                   // polka: a sixteenth every 0.15 s
    list.forEach(([p, len]) => { const d = (len || 2) * unit, g = ac.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24, t + .015); g.gain.setValueAtTime(.24, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d * .97);
      [[1, 'triangle', 1], [2, 'sine', .25]].forEach(([mul, type, vol]) => { const o = ac.createOscillator(), v = ac.createGain();
        o.type = type; o.frequency.value = HZ[p] * mul; v.gain.value = vol; o.connect(v).connect(g); o.start(t); o.stop(t + d + .3); });
      g.connect(ac.destination); t += d; });
    lastDur = t - ac.currentTime;
  }
  svg.addEventListener('click', e => {
    if (e.target.closest('.puhasta')) { tune = []; if (mode === 'tuljak') localStorage.removeItem('esl-tuljak'); draw(); return; }
    if (tune.length) play(tune);
  });
  function accept(clientY, note) {
    if (mode === 'tuljak') {
      const g = nextG();
      if (g >= 0 && +note.dataset.g !== g) { play([['E4', 1], ['E4', 1]]); return false; }   // not this figure yet: two low taps, the piece goes back
      if (g >= 0) { tune = TULJAK.slice(0, GR[g][0] + GR[g][1]); localStorage.setItem('esl-tuljak', tune.length); }
      draw(); play(tune);
    } else {
      const pt = new DOMPoint(0, clientY).matrixTransform(svg.getScreenCTM().inverse());
      const k = Math.max(0, Math.min(STEPS.length - 1, Math.round((59 - pt.y) / 4.5)));
      if (tune.length >= MAX) tune.shift();
      tune.push([STEPS[k], 2]); draw(); play(tune.length >= MAX ? tune : [tune[tune.length - 1]]);
    }
    return true;
  }
  // The staff stays out of sight until the first note is picked up (Mihkel 19.12.2026). Its home is left of the logo. Picked up further down the
  // page, a note calls the staff: it eases in at the top of the window, and eases out again when the tune has sounded.
  let hand = null, outT = null, lastDur = 0;
  const away = () => scrollY > 170;
  function pinIn() {
    clearTimeout(outT); box.classList.add('nahtav');
    if (!away()) return;
    if (box.classList.contains('kinni')) { box.classList.remove('lahkub'); return; }
    box.classList.add('kinni', 'lahkub'); void box.offsetWidth; box.classList.remove('lahkub');
  }
  function pinOut(ms) {
    clearTimeout(outT);
    outT = setTimeout(() => { if (!box.classList.contains('kinni')) return; box.classList.add('lahkub'); setTimeout(() => box.classList.remove('kinni', 'lahkub'), 400); }, ms);
  }
  addEventListener('scroll', () => { if (!hand && !away()) { clearTimeout(outT); box.classList.remove('kinni', 'lahkub'); } }, { passive: true });
  function lift(note, x, y) {
    const fly = note.cloneNode(true); fly.classList.add('lend'); fly.removeAttribute('style'); document.body.append(fly);
    note.classList.add('voetud'); hand = { note, fly }; pinIn(); move(x, y); if (navigator.vibrate) navigator.vibrate(12);
  }
  // A note dropped into a rabbit hole (Mihkel 19.12.2026): it tumbles in with a falling whistle and a thump; a moment later the ears come up and
  // the rabbit sends back a puff of small notes with a chirp. The note is used up, and another appears as after the staff.
  const holes = [...document.querySelectorAll('.urg')]; let aim = null;
  function holeAt(x, y) {
    return holes.find(u => { if (!u.closest('li').classList.contains('lahedal')) return false;
      const b = u.querySelector('.auk').getBoundingClientRect(); return x > b.left - 20 && x < b.right + 20 && y > b.top - 34 && y < b.bottom + 22; }) || null;
  }
  function whistle() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { return; }
    const t = ac.currentTime + .03, o = ac.createOscillator(), g = ac.createGain(), b = ac.createOscillator(), bg = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(150, t + .5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .03); g.gain.linearRampToValueAtTime(0, t + .5);
    b.type = 'sine'; b.frequency.setValueAtTime(110, t + .55); b.frequency.exponentialRampToValueAtTime(55, t + .75);
    bg.gain.setValueAtTime(0, t + .55); bg.gain.linearRampToValueAtTime(.4, t + .56); bg.gain.exponentialRampToValueAtTime(.001, t + .8);
    o.connect(g).connect(ac.destination); b.connect(bg).connect(ac.destination); o.start(t); o.stop(t + .55); b.start(t + .55); b.stop(t + .85);
  }
  function swallow(u, fly, x, y) {
    const b = u.querySelector('.auk').getBoundingClientRect(), dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y + 30;
    whistle(); u.classList.remove('neelab');
    let over = false; const done = () => { if (over) return; over = true; fly.remove(); u.classList.add('mats'); setTimeout(() => u.classList.remove('mats'), 400); };
    if (calm || !fly.animate) done();
    else fly.animate([{ transform: 'rotate(8deg)', opacity: 1 }, { transform: `translate(${dx * .55}px,${Math.min(dy, 0) - 46}px) rotate(-30deg)`, opacity: 1, offset: .4 },
      { transform: `translate(${dx}px,${dy - 14}px) rotate(150deg) scale(.6)`, opacity: 1, offset: .85 }, { transform: `translate(${dx}px,${dy + 8}px) rotate(200deg) scale(.1)`, opacity: 0 }],
      { duration: 580, easing: 'ease-in', fill: 'forwards' }).onfinish = done;
    setTimeout(done, 700);                                             // in case the animation never reports its end
    setTimeout(() => {
      u.classList.remove('kikkis'); void u.offsetWidth; u.classList.add('kikkis'); setTimeout(() => u.classList.remove('kikkis'), 1900);
      const p = document.createElement('span'); p.className = 'purse';
      p.innerHTML = [-26, 4, 30].map((d, i) => `<svg viewBox="0 0 40 70" style="--dx:${d + Math.round(Math.random() * 14 - 7)}px;--v:${i * .13}s"><path d="M27 6c0 14 1 30 0 46M27 7c5 3 9 8 8 16"/><ellipse cx="19" cy="55" rx="9" ry="6" transform="rotate(-18 19 55)"/></svg>`).join('');
      u.append(p); setTimeout(() => p.remove(), 2200);
      play([['E5', 1], ['G5', 1], ['A5', 2]]);
    }, 1150);
  }
  function move(x, y) { if (hand) { hand.fly.style.left = x + 'px'; hand.fly.style.top = y + 'px';
    const h = holeAt(x, y); if (h !== aim) { if (aim) aim.classList.remove('neelab'); if (h) h.classList.add('neelab'); aim = h; }
    const r = box.getBoundingClientRect(); box.classList.toggle('sihik', y > r.top - 24 && y < r.bottom + 24 && x > r.left - 24 && x < r.right + 24); } }
  // A note let go anywhere else stays where it was dropped (Mihkel 19.12.2026). It floats nearer to the eye than the page (130 px of 1000), so
  // its place on the page is pulled towards the eye by that share, and it then appears exactly under the pointer.
  function settle(n, x, y) {
    if (!room) return; const r = room.getBoundingClientRect(), [ex, ey] = (room.style.perspectiveOrigin || '').split(' ').map(parseFloat), k = .87;
    const px = x - r.left, py = y - 18 - r.top;
    n.style.left = (isNaN(ex) ? px : ex + (px - ex) * k) + 'px';
    n.style.top = Math.max(0, Math.min(r.height - 40, isNaN(ey) ? py : ey + (py - ey) * k)) + 'px';
  }
  function drop(x, y) {
    if (!hand) return; const r = box.getBoundingClientRect(), ok = y > r.top - 24 && y < r.bottom + 24 && x > r.left - 24 && x < r.right + 24;
    const n = hand.note, fly = hand.fly, hole = ok ? null : holeAt(x, y); hand = null; box.classList.remove('sihik'); lastDur = 0;
    if (aim) { aim.classList.remove('neelab'); aim = null; }
    if (hole) { swallow(hole, fly, x, y); n.remove(); setTimeout(spawn, 2600); pinOut(1400); return; }
    fly.remove();
    if (ok && accept(Math.max(r.top, Math.min(r.bottom, y)), n)) { n.remove(); setTimeout(spawn, 1200); }   // a used note is gone; a new one appears somewhere else
    else { settle(n, x, y); n.classList.remove('voetud'); if (ok) { n.classList.add('ei'); setTimeout(() => n.classList.remove('ei'), 600); } }
    pinOut(lastDur * 1000 + 1400);
  }
  function arm(note) {
    note.addEventListener('contextmenu', e => e.preventDefault());
    note.addEventListener('pointerdown', e => {                       // mouse and pen: lifts at once
      if (e.pointerType === 'touch' || e.button) return; e.preventDefault(); lift(note, e.clientX, e.clientY);
      const mv = ev => move(ev.clientX, ev.clientY), up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); drop(ev.clientX, ev.clientY); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    let timer = null, sx = 0, sy = 0;                                  // touch: hold still for 350 ms, then the note is in the hand and the page stops scrolling
    note.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY;
      timer = setTimeout(() => { timer = null; lift(note, sx, sy); }, 350); }, { passive: true });
    note.addEventListener('touchmove', e => { const t = e.touches[0];
      if (hand) { e.preventDefault(); move(t.clientX, t.clientY); }
      else if (timer && Math.hypot(t.clientX - sx, t.clientY - sy) > 9) { clearTimeout(timer); timer = null; } }, { passive: false });
    const end = e => { if (timer) { clearTimeout(timer); timer = null; } if (hand) { const t = e.changedTouches[0]; e.preventDefault(); drop(t.clientX, t.clientY); } };
    note.addEventListener('touchend', end); note.addEventListener('touchcancel', end);
  }
  // Notes float where they happen to appear: a few at a time, somewhere in the part of the page the reader is looking at.
  const room = document.querySelector('.lava'), WANT = innerWidth < 700 ? 2 : 3;
  const NOTE = '<svg viewBox="0 0 40 70"><title>Vii mind noodijoonele</title><path d="M27 6c0 14 1 30 0 46M27 7c5 3 9 8 8 16"/><ellipse cx="19" cy="55" rx="9" ry="6" transform="rotate(-18 19 55)"/></svg>';
  function piece(ns) {                                                           // one note, or two under a beam that slants the way the melody moves
    if (ns.length === 1) return NOTE;
    const st = ns.map(([p]) => STEPS.indexOf(p)), lo = Math.min(...st), X = [14, 42], Y = st.map(s => 56 - (s - lo) * 7), top = Math.min(...Y) - 36;
    const sy = i => top + (Y[i] - Math.min(...Y)) * .5, bx = i => X[i] + 7.5, dotted = ns[0][1] === 3;
    let h = '<svg viewBox="0 0 60 70"><title>Vii mind noodijoonele</title>';
    ns.forEach(([p, len], i) => { h += `<ellipse cx="${X[i]}" cy="${Y[i]}" rx="8" ry="5.5" transform="rotate(-18 ${X[i]} ${Y[i]})"/><path d="M${bx(i)} ${Y[i] - 1}V${sy(i)}"/>` +
      (len === 3 ? `<circle class="t" cx="${X[i] + 14}" cy="${Y[i] - 3}" r="2.3"/>` : ''); });
    const x0 = dotted ? bx(1) - 11 : bx(0), y0 = sy(0) + (sy(1) - sy(0)) * (x0 - bx(0)) / (bx(1) - bx(0));
    return h + `<path class="tala" d="M${bx(0)} ${sy(0)}L${bx(1)} ${sy(1)}"/><path class="tala" d="M${x0} ${y0 + 8}L${bx(1)} ${sy(1) + 8}"/></svg>`;
  }
  function spawn() {
    if (!room || room.querySelectorAll(':scope > .noot').length >= WANT) return;
    const r = room.getBoundingClientRect(), n = document.createElement('span');
    n.className = 'noot tulek'; n.innerHTML = NOTE;
    if (mode === 'tuljak') {
      const ng = nextG(), have = [...room.querySelectorAll(':scope > .noot')].map(x => +x.dataset.g);
      let g = ng < 0 ? Math.floor(Math.random() * GR.length) : [ng, ng + 1, ng + 2].map(x => x % GR.length).find(x => !have.includes(x));
      if (g === undefined) g = ng;
      n.dataset.g = g; n.innerHTML = piece(TULJAK.slice(GR[g][0], GR[g][0] + GR[g][1])); if (GR[g][1] > 1) n.classList.add('paar');
    }
    const y = innerHeight * (.24 + Math.random() * .6) - r.top;                  // inside the window, in the room's own coordinates
    n.style.left = (7 + Math.random() * 84) + '%'; n.style.top = Math.max(250, Math.min(r.height - 80, y)) + 'px';
    n.style.setProperty('--d', (-Math.random() * 4).toFixed(2) + 's');
    room.append(n); arm(n); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.remove('tulek')));
  }
  function tidy() {                                                               // notes left far behind are let go; new ones appear near the reader
    room.querySelectorAll(':scope > .noot:not(.voetud)').forEach(n => { const b = n.getBoundingClientRect(); if (b.bottom < -innerHeight * .7 || b.top > innerHeight * 1.7) n.remove(); });
    for (let i = 0; i < WANT; i++) spawn();
  }
  let tt; addEventListener('scroll', () => { clearTimeout(tt); tt = setTimeout(tidy, 500); }, { passive: true });
  if (room) tidy();
  draw();
})();
