/* cookstar.dev — landing page behavior.
   The star-Pac-Man mark is a 1:1 port of the film's StarPacman component
   (R=39, 6-point stars, 30° mouth, mulberry32 seed 7), and the dock uses the
   film's exact gaussian magnification curve. */

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- tiny deterministic rng (same as the film) ---------- */
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- the star-Pac-Man mark ---------- */
const STAR_PTS = 6, STAR_INNER = 0.42, R = 39, BASE_HALF = 30, STAR_BASE = 9, SPACING = STAR_BASE * 0.82;

const starPoints = (pts, outerR, innerR) => {
  const a = [];
  for (let k = 0; k < pts * 2; k++) {
    const ang = ((-90 + (k * 180) / pts) * Math.PI) / 180;
    const rr = k % 2 ? innerR : outerR;
    a.push(`${(rr * Math.cos(ang)).toFixed(2)},${(rr * Math.sin(ang)).toFixed(2)}`);
  }
  return a.join(' ');
};

const buildMarks = (seed) => {
  const rng = mulberry32((seed * 2654435761) >>> 0);
  const rr = (a, b) => a + rng() * (b - a);
  const palette = ['#cbe0ff', '#8affff', '#cbe0ff'];
  const marks = [];
  const arcDeg = 360 - 2 * BASE_HALF;
  const arcLen = (2 * Math.PI * R * arcDeg) / 360;
  const nArc = Math.max(16, Math.round(arcLen / SPACING));
  for (let i = 0; i <= nArc; i++) {
    marks.push({arcT: i / nArc, lip: 0, r: R, size: STAR_BASE * rr(0.94, 1.06), rot: rr(-5, 5), color: palette[Math.floor(rng() * palette.length)]});
  }
  const nEdge = Math.max(4, Math.round(R / SPACING));
  [-1, 1].forEach((lip) => {
    for (let i = 0; i < nEdge; i++) {
      marks.push({arcT: lip === -1 ? 1 : 0, lip, r: R * (i / nEdge), size: STAR_BASE * rr(0.94, 1.06), rot: rr(-5, 5), color: palette[Math.floor(rng() * palette.length)]});
    }
  });
  return marks;
};

const renderPac = (host) => {
  const size = Number(host.dataset.size || 32);
  const marks = buildMarks(7);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  const groups = marks.map((m) => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    p.setAttribute('points', starPoints(STAR_PTS, m.size / 2, (m.size / 2) * STAR_INNER));
    p.setAttribute('fill', m.color);
    g.appendChild(p);
    svg.appendChild(g);
    return g;
  });
  // eye
  const eye = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const eyeStar = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  eyeStar.setAttribute('points', starPoints(5, (R * 0.27) / 2, (R * 0.27) / 2 * 0.4));
  eyeStar.setAttribute('fill', '#8affff');
  eye.appendChild(eyeStar);
  eye.setAttribute('transform', `translate(50.6 ${50 - R * 0.46})`);
  svg.appendChild(eye);

  const layout = (mouthDeg) => {
    marks.forEach((m, i) => {
      const th = m.lip !== 0 ? m.lip * mouthDeg : mouthDeg + m.arcT * (360 - 2 * mouthDeg);
      const a = (th * Math.PI) / 180;
      const x = 50 + m.r * Math.cos(a);
      const y = 50 + m.r * Math.sin(a);
      groups[i].setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(th + 90 + m.rot).toFixed(1)})`);
    });
  };
  layout(BASE_HALF);
  host.appendChild(svg);
  return layout;
};

const pacLayouts = [...document.querySelectorAll('[data-pac]')].map(renderPac);

// the marks chomp together every few seconds — the brand's heartbeat
if (!REDUCED) {
  const chomp = () => {
    const t0 = performance.now();
    const DUR = 560;
    const frame = (now) => {
      const p = Math.min(1, (now - t0) / DUR);
      const mouth = BASE_HALF - 17 * Math.sin(Math.PI * p); // 30° → 13° → 30°
      pacLayouts.forEach((fn) => fn(mouth));
      if (p < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  setInterval(chomp, 4200);
  setTimeout(chomp, 1400);
}

/* ---------- starfield ---------- */
const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');
let stars = [];
const seedStars = () => {
  canvas.width = innerWidth * devicePixelRatio;
  canvas.height = innerHeight * devicePixelRatio;
  const rng = mulberry32(5);
  const n = Math.round((innerWidth * innerHeight) / 6000);
  stars = Array.from({length: n}, () => ({
    x: rng() * canvas.width,
    y: rng() * canvas.height,
    r: (0.4 + rng() * 1.4) * devicePixelRatio,
    speed: 0.25 + rng() * 0.9,
    phase: rng() * Math.PI * 2,
    depth: 0.25 + rng() * 0.75,
  }));
};
seedStars();
addEventListener('resize', seedStars);

const drawStars = (t) => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scroll = (window.scrollY || 0) * devicePixelRatio;
  for (const s of stars) {
    const tw = REDUCED ? 0.8 : 0.55 + 0.45 * Math.sin(t / 1000 * s.speed * Math.PI * 2 + s.phase);
    const y = (s.y - scroll * s.depth * 0.18 + canvas.height * 4) % canvas.height;
    ctx.globalAlpha = tw * 0.85;
    ctx.fillStyle = '#cbe0ff';
    ctx.beginPath();
    ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!REDUCED) requestAnimationFrame(drawStars);
};
requestAnimationFrame(drawStars);

/* ---------- scroll reveals ---------- */
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('in')),
  {threshold: 0.18},
);
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

/* ---------- beat ticker: duplicate the track for a seamless loop ---------- */
const track = document.getElementById('ticker-track');
track.innerHTML += track.innerHTML;

/* ---------- the film player ---------- */
const film = document.getElementById('film');
const phone = document.getElementById('phone');
const progress = document.getElementById('film-progress');
const toggleBtn = document.getElementById('film-toggle');
const soundBtn = document.getElementById('film-sound');

film.addEventListener('timeupdate', () => {
  progress.style.width = `${(film.currentTime / (film.duration || 48)) * 100}%`;
});
const setPaused = (paused) => {
  phone.classList.toggle('paused', paused);
  toggleBtn.setAttribute('aria-label', paused ? 'Play film' : 'Pause film');
};
toggleBtn.addEventListener('click', () => {
  if (film.paused) { film.play(); setPaused(false); } else { film.pause(); setPaused(true); }
});
film.addEventListener('click', () => toggleBtn.click());
const setSound = (on) => {
  film.muted = !on;
  phone.classList.toggle('sound', on);
  soundBtn.setAttribute('aria-label', on ? 'Mute film' : 'Unmute film');
};
soundBtn.addEventListener('click', () => setSound(film.muted));
document.getElementById('watch-film').addEventListener('click', () => {
  film.currentTime = 0;
  setSound(true);
  film.play();
  setPaused(false);
  phone.scrollIntoView({behavior: REDUCED ? 'auto' : 'smooth', block: 'center'});
});

/* ---------- the live dock — the film's gaussian magnification ---------- */
const dock = document.getElementById('live-dock');
const icons = [...dock.querySelectorAll('.dock-icon')];
const applyFocus = (focus) => {
  icons.forEach((el, i) => {
    const d = i - focus;
    const mag = Math.exp(-(d * d) / (2 * 0.7 * 0.7));
    const scale = 1 + 0.36 * mag;
    el.style.transform =
      `translateY(${(-26 * mag).toFixed(1)}px) ` +
      `scaleX(${(scale * (1 - 0.04 * mag)).toFixed(3)}) scaleY(${(scale * (1 + 0.05 * mag)).toFixed(3)})`;
    el.style.boxShadow = `0 ${10 + mag * 14}px ${26 + mag * 20}px rgba(0,0,0,0.45), 0 0 ${mag * 28}px rgba(138,255,255,${(mag * 0.45).toFixed(2)})`;
  });
};
const resetDock = () => icons.forEach((el) => { el.style.transform = ''; el.style.boxShadow = ''; });
dock.addEventListener('mousemove', (e) => {
  const rect = dock.getBoundingClientRect();
  const inner = rect.width - 52; // padding allowance
  const focus = ((e.clientX - rect.left - 26) / inner) * (icons.length - 1);
  applyFocus(focus);
});
dock.addEventListener('mouseleave', resetDock);
// touch: sweep the wave across, quoting the film's dock beat
dock.addEventListener('click', () => {
  if (matchMedia('(hover: hover)').matches) return;
  const t0 = performance.now();
  const sweep = (now) => {
    const p = Math.min(1, (now - t0) / 1400);
    applyFocus(-1.2 + p * 6.4);
    if (p < 1) requestAnimationFrame(sweep); else resetDock();
  };
  requestAnimationFrame(sweep);
});

/* ---------- beta form (static site: stores locally, no network) ---------- */
const form = document.getElementById('beta-form');
const emailInput = document.getElementById('beta-email');
const note = document.getElementById('form-note');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    emailInput.classList.add('err');
    note.textContent = 'That doesn’t look like an email — try again?';
    note.classList.remove('ok');
    emailInput.focus();
    return;
  }
  emailInput.classList.remove('err');
  const KEY = 'cookstar-beta';
  const list = JSON.parse(localStorage.getItem(KEY) || '[]');
  if (!list.some((x) => x.email === email)) list.push({email, ts: Date.now()});
  localStorage.setItem(KEY, JSON.stringify(list));
  form.style.display = 'none';
  note.textContent = '✦ You’re on the list. See you on the launchpad.';
  note.classList.add('ok');
});
