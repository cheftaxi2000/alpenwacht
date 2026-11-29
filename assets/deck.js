// ALPENWACHT pitch deck: navigation, scaling, motion, live survival clock, notes + stopwatch.
(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  const $ = id => document.getElementById(id);
  const count = $('count'), progress = $('progress');
  const notesHead = $('notesHead'), notesText = $('notesText');
  const partNum = $('partNum'), partName = $('partName');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1, curPart = null, w0 = null, wRaf = 0;
  const pad = n => String(n).padStart(2, '0');

  /* ---------- fit the 1600×900 stage into the window ---------- */
  const fit = () => stage.style.setProperty('--s', Math.min(innerWidth / 1600, innerHeight / 900));
  addEventListener('resize', fit);
  fit();

  /* ---------- split headlines into words for the rise-in ---------- */
  stage.querySelectorAll('.reveal').forEach(root => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi';
            wi.style.setProperty('--wi', i++);
            wi.textContent = part;
            w.append(wi); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(root);
  });

  /* ---------- pictograms on the opening slide ---------- */
  const people = $('people');
  if (people) {
    for (let i = 0; i < 21; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 32 56');
      s.style.setProperty('--i', i);
      const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      u.setAttribute('href', '#person');
      s.append(u);
      people.append(s);
    }
  }
  stage.querySelectorAll('.mtn .ridge').forEach(p => p.setAttribute('pathLength', '1'));

  /* ---------- count-up numbers ---------- */
  const fmtNum = v => v >= 1000 ? v.toLocaleString('de-CH').replace(/[’']/g, ' ') : String(v);
  const countUp = el => {
    const to = parseFloat(el.dataset.count);
    const delay = +(el.dataset.delay || 400), dur = +(el.dataset.dur || 1400);
    const linear = el.dataset.ease === 'linear';
    cancelAnimationFrame(el._raf);
    if (reduce) { el.textContent = fmtNum(to); return; }
    el.textContent = '0';
    let t0 = null;
    const step = t => {
      if (t0 === null) t0 = t + delay;
      const p = Math.min(1, Math.max(0, (t - t0) / dur));
      const e = linear ? p : 1 - Math.pow(1 - p, 4);
      el.textContent = fmtNum(Math.round(to * e));
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  };

  /* ---------- the survival clock (slide 2) ---------- */
  const clock = (() => {
    const sl = stage.querySelector('.s-clock');
    if (!sl) return { start() {}, stop() {} };
    const path = $('curvePath'), clip = $('clockClipRect'), dot = $('clockDot');
    const tEl = $('clockTime'), pEl = $('clockPct');
    // lookup x → y along the curve (x grows monotonically)
    const L = path.getTotalLength(), pts = [];
    for (let k = 0; k <= 400; k++) { const p = path.getPointAtLength(L * k / 400); pts.push([p.x, p.y]); }
    const yAt = x => {
      for (let k = 1; k < pts.length; k++) {
        if (pts[k][0] >= x) {
          const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
          return y0 + (y1 - y0) * ((x - x0) / ((x1 - x0) || 1));
        }
      }
      return pts[pts.length - 1][1];
    };
    const X = m => 40 + m * 20;                       // minutes → x
    const PCT = y => (430 - y) / 4;                   // y → survival %
    const mix = (a, b, f) => '#' + [0, 2, 4].map(i => {
      const va = parseInt(a.slice(i, i + 2), 16), vb = parseInt(b.slice(i, i + 2), 16);
      return Math.round(va + (vb - va) * f).toString(16).padStart(2, '0');
    }).join('');
    let raf = 0, timer = 0;
    const render = m => {
      const x = X(m), y = yAt(x), pct = PCT(y);
      clip.setAttribute('width', x + 6);
      dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      tEl.textContent = Math.floor(m) + ':' + String(Math.floor((m % 1) * 60)).padStart(2, '0');
      pEl.textContent = Math.round(pct) + '%';
      pEl.style.color = mix('111111', 'e2231a', Math.min(1, Math.max(0, (100 - pct) / 66)));
      sl.classList.toggle('past18', m >= 18);
      sl.classList.toggle('past35', m >= 35);
    };
    const finish = () => {
      render(35);
      clip.setAttribute('width', 960);
      sl.classList.add('clock-done');
    };
    return {
      start() {
        cancelAnimationFrame(raf); clearTimeout(timer);
        sl.classList.remove('clock-done', 'past18', 'past35');
        render(0);
        if (reduce) { finish(); return; }
        const dur = 5400;
        timer = setTimeout(() => {
          let t0 = null;
          const step = t => {
            if (t0 === null) t0 = t;
            const p = Math.min(1, (t - t0) / dur);
            render(35 * p);
            if (p < 1) raf = requestAnimationFrame(step); else finish();
          };
          raf = requestAnimationFrame(step);
        }, 1100);
      },
      stop() { cancelAnimationFrame(raf); clearTimeout(timer); }
    };
  })();

  /* ---------- the drone mission (part 2) ---------- */
  const mission = (() => {
    const sl = stage.querySelector('.s-what');
    if (!sl) return { start() {}, stop() {} };
    const fly = $('wdFly'), drone = $('wdDrone'), flight = sl.querySelector('.flight');
    flight.setAttribute('pathLength', '1');
    const steps = [...sl.querySelectorAll('.ms')];
    const setStep = n => steps.forEach((s, k) => { s.classList.toggle('on', k === n - 1); s.classList.toggle('done', k < n - 1); });
    let timers = [];
    const later = (ms, f) => timers.push(setTimeout(f, ms));
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    return {
      start() {
        stop();
        sl.classList.remove('flying', 'searching', 'locked', 'marked', 'hover');
        setStep(0);
        if (reduce) {
          drone.setAttribute('transform', 'translate(1072 118)');
          sl.classList.add('flying', 'locked', 'marked'); setStep(3); return;
        }
        const t0 = 900;
        later(t0, () => { setStep(1); sl.classList.add('flying'); try { fly.beginElement(); } catch (e) { drone.setAttribute('transform', 'translate(1072 118)'); } });
        later(t0 + 1300, () => setStep(2));
        later(t0 + 3300, () => sl.classList.add('searching'));
        later(t0 + 4600, () => sl.classList.add('locked'));
        later(t0 + 5000, () => { sl.classList.remove('searching'); sl.classList.add('hover'); });
        later(t0 + 5300, () => { setStep(3); sl.classList.add('marked'); });
      },
      stop
    };
  })();

  /* ---------- build steps inside one slide (data-steps) ---------- */
  const stepsOf = sl => +(sl.dataset.steps || 0);
  const setStep = (sl, n) => {
    sl.dataset.step = n;
    const cards = [...sl.querySelectorAll('.ph')];
    if (cards.length) {
      cards.forEach((c, k) => c.classList.toggle('is-focus', n === k + 1));
      sl.classList.toggle('has-focus', n >= 1 && n <= cards.length);
      sl.classList.toggle('is-sum', n === cards.length + 1);
      const hint = sl.querySelector('.hint');
      if (hint) hint.textContent = n < cards.length ? 'Click to open phase ' + (n + 1) : 'Click for the total';
    }
    const notes = [...sl.querySelectorAll('.notes')];
    const note = notes.find(x => +x.dataset.step === n) || notes[0];
    notesText.textContent = note ? note.textContent : '';
    if (stepsOf(sl)) notesHead.textContent = 'Slide ' + (cur + 1) + ' · ' + sl.dataset.title + ' · step ' + n + ' of ' + stepsOf(sl);
    hideTip();
  };

  /* ---------- navigation ---------- */
  const go = (i, back = false) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    slides.forEach((s, k) => {
      s.classList.toggle('is-active', k === i);
      s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      s.inert = k !== i;
    });
    cur = i;
    const sl = slides[i];
    count.textContent = pad(i + 1) + ' / ' + pad(slides.length);
    progress.style.width = ((i + 1) / slides.length * 100) + '%';
    history.replaceState(null, '', '#' + (i + 1));

    const part = sl.dataset.part || '0';
    stage.dataset.part = part;
    partNum.textContent = part === '0' ? '' : pad(part);
    partName.textContent = sl.dataset.partName || '';
    if (curPart !== null && part !== curPart && w0 !== null) w0 = performance.now();
    curPart = part;

    sl.querySelectorAll('[data-count]').forEach(countUp);
    if (sl.classList.contains('s-clock')) clock.start(); else clock.stop();
    if (sl.classList.contains('s-what')) mission.start(); else mission.stop();
    snow.toggle(sl.classList.contains('s-open'));

    const secs = +sl.dataset.secs;
    notesHead.textContent = 'Slide ' + (i + 1) + ' · ' + sl.dataset.title + (secs ? ' · say in ≈' + secs + ' s' : '');
    setStep(sl, back ? stepsOf(sl) : 0);
  };
  const next = () => {
    startWatch();
    const sl = slides[cur], n = +(sl.dataset.step || 0);
    if (n < stepsOf(sl)) setStep(sl, n + 1); else go(cur + 1);
  };
  const prev = () => {
    const sl = slides[cur], n = +(sl.dataset.step || 0);
    if (n > 0) setStep(sl, n - 1); else go(cur - 1, true);
  };

  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') toggleFs();
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'r' || k === 'R') resetWatch();
    else if (/^[1-9]$/.test(k)) go(+k - 1);
  });
  $('nextBtn').addEventListener('click', next);
  $('prevBtn').addEventListener('click', prev);
  stage.addEventListener('click', e => { if (!e.target.closest('a, button, [data-tip]')) next(); });

  let sx = null;
  document.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    sx = null;
  });

  // controls appear on mouse move, hide after 2 s
  let uiTimer = 0;
  document.addEventListener('pointermove', () => {
    document.body.classList.add('show-ui');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => document.body.classList.remove('show-ui'), 2000);
  });

  const toggleFs = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  $('fsBtn').addEventListener('click', toggleFs);
  const toggleNotes = () => document.body.classList.toggle('show-notes');
  $('notesBtn').addEventListener('click', toggleNotes);

  /* ---------- 45-second stopwatch per part ---------- */
  const watch = $('watch');
  const tickWatch = () => {
    const s = (performance.now() - w0) / 1000;
    watch.textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    watch.parentElement.classList.toggle('over', s > 45);
    wRaf = requestAnimationFrame(tickWatch);
  };
  const startWatch = () => { if (w0 === null) { w0 = performance.now(); tickWatch(); } };
  const resetWatch = () => { cancelAnimationFrame(wRaf); w0 = null; watch.textContent = '0:00'; watch.parentElement.classList.remove('over'); };

  /* ---------- tooltips on chart marks ---------- */
  const tip = document.createElement('div');
  tip.className = 'tip'; tip.hidden = true;
  document.body.append(tip);
  function hideTip() { tip.hidden = true; }
  const showTip = (g, x, y) => {
    const [head, ...rest] = g.dataset.tip.split('|');
    tip.replaceChildren();
    const b = document.createElement('b'); b.textContent = head; tip.append(b);
    rest.forEach(l => { const s = document.createElement('span'); s.textContent = l; tip.append(s); });
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let left = x + 16, top = y - h - 14;
    if (left + w > innerWidth - 8) left = x - w - 16;
    if (top < 8) top = y + 18;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  };
  stage.querySelectorAll('[data-tip]').forEach(g => {
    g.addEventListener('pointermove', e => showTip(g, e.clientX, e.clientY));
    g.addEventListener('pointerleave', hideTip);
    g.addEventListener('focus', () => { const r = g.getBoundingClientRect(); showTip(g, r.left + r.width / 2, r.top); });
    g.addEventListener('blur', hideTip);
  });

  /* ---------- snowfall on the opening slide ---------- */
  const snow = (() => {
    const c = stage.querySelector('canvas.snow');
    if (!c || reduce) return { toggle() {} };
    const ctx = c.getContext('2d');
    const W = 1600, H = 900, dpr = Math.min(2, devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
    const flakes = Array.from({ length: 170 }, () => {
      const z = Math.random();                       // depth: far flakes are small, slow, faint
      return { x: Math.random() * W, y: Math.random() * H, z, r: .5 + z * 2.2, v: .2 + z * 1.0, p: Math.random() * 6.28 };
    });
    let on = false, raf = 0;
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        f.y += f.v; f.p += .008 + f.z * .01; f.x += Math.sin(f.p) * (.2 + f.z * .4);
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.globalAlpha = .18 + f.z * .55;
        ctx.fillStyle = '#eaf3ff';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    return { toggle(v) { if (v === on) return; on = v; if (on) raf = requestAnimationFrame(frame); else cancelAnimationFrame(raf); } };
  })();

  /* ---------- start ---------- */
  const fromHash = () => { const n = parseInt(location.hash.slice(1), 10); return Number.isFinite(n) ? n - 1 : 0; };
  addEventListener('hashchange', () => go(fromHash()));
  go(fromHash());
})();
