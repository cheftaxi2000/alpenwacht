// ALPENWACHT pitch deck: navigation, scaling, entrance animations, notes + stopwatch.
(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  const count = document.getElementById('count');
  const progress = document.getElementById('progress');
  const notesHead = document.getElementById('notesHead');
  const notesText = document.getElementById('notesText');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1, curPhase = null, w0 = null, wRaf = 0;
  const phaseDots = [...document.querySelectorAll('#phase i')];
  const phaseName = document.getElementById('phaseName');

  /* ---------- fit the 1600×900 stage into the window ---------- */
  const fit = () => {
    const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.setProperty('--s', s);
  };
  window.addEventListener('resize', fit);
  fit();

  /* ---------- pictograms on slide 1 ---------- */
  const people = document.getElementById('people');
  if (people) {
    for (let i = 0; i < 21; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 32 52');
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      u.setAttribute('href', '#person');
      s.append(u);
      people.append(s);
    }
  }

  /* ---------- count-up numbers ---------- */
  const countUp = (el, delay) => {
    const to = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const fmt = v => (v >= 1000 ? v.toLocaleString('de-CH').replace(/[’']/g, '\u2009') : String(v)) + suffix;
    if (reduce) { el.textContent = fmt(to); return; }
    el.textContent = '0' + suffix;
    const dur = 1300;
    let t0 = null;
    const step = t => {
      if (t0 === null) t0 = t + delay;
      const p = Math.min(1, Math.max(0, (t - t0) / dur));
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(to * e));
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(el._raf);
    el._raf = requestAnimationFrame(step);
  };
  // delay = the entrance delay of the closest element that has --d
  const delayOf = el => {
    const host = el.closest('[style*="--d"]');
    const d = host ? parseFloat(getComputedStyle(host).getPropertyValue('--d')) || 0 : 0;
    return d * 110 + 300;
  };

  /* ---------- navigation ---------- */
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
      if (hint) hint.textContent = n < cards.length ? 'Click to open phase ' + (n + 1) + ' →' : n === cards.length ? 'Click for the total →' : '';
    }
    const notes = [...sl.querySelectorAll('.notes')];
    const note = notes.find(x => +x.dataset.step === n) || notes[0];
    notesText.textContent = note ? note.textContent : '';
    if (stepsOf(sl)) notesHead.textContent = 'Slide ' + (cur + 1) + ' · ' + sl.dataset.title + ' · step ' + n + ' of ' + stepsOf(sl);
    hideTip();
  };

  const go = (i, back = false) => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    slides.forEach((s, k) => {
      s.classList.toggle('is-active', k === i);
      s.classList.toggle('is-past', k < i);
      s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      s.inert = k !== i;
    });
    cur = i;
    const sl = slides[i];
    count.textContent = (i + 1) + ' / ' + slides.length;
    progress.style.width = ((i + 1) / slides.length * 100) + '%';
    history.replaceState(null, '', '#' + (i + 1));
    sl.querySelectorAll('[data-count]').forEach(el => countUp(el, delayOf(el)));
    const secs = +sl.dataset.secs;
    notesHead.textContent = 'Slide ' + (i + 1) + ' · ' + sl.dataset.title + (secs ? ' · say in ≈' + secs + ' s' : '');
    setStep(sl, back ? stepsOf(sl) : 0);
    snow.toggle(sl.classList.contains('s-title'));
    const ph = sl.dataset.phase || '0';
    phaseDots.forEach((d, k) => d.classList.toggle('on', String(k + 1) === ph));
    phaseName.textContent = ph === '0' ? sl.dataset.phaseName : 'Part ' + ph + ' · ' + sl.dataset.phaseName;
    if (curPhase !== null && ph !== curPhase && w0 !== null) w0 = performance.now();
    curPhase = ph;
    hideTip();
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
  document.getElementById('nextBtn').addEventListener('click', next);
  stage.addEventListener('click', e => {
    if (e.target.closest('a, button, [data-tip]')) return;
    next();
  });
  document.getElementById('prevBtn').addEventListener('click', prev);

  // swipe
  let sx = null;
  document.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    sx = null;
  });

  /* ---------- controls show on mouse move, hide after 2 s ---------- */
  let uiTimer = 0;
  document.addEventListener('pointermove', () => {
    document.body.classList.add('show-ui');
    clearTimeout(uiTimer);
    uiTimer = setTimeout(() => document.body.classList.remove('show-ui'), 2000);
  });

  /* ---------- fullscreen + notes ---------- */
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };
  document.getElementById('fsBtn').addEventListener('click', toggleFs);
  const toggleNotes = () => document.body.classList.toggle('show-notes');
  document.getElementById('notesBtn').addEventListener('click', toggleNotes);

  /* ---------- 45-second stopwatch ---------- */
  const watch = document.getElementById('watch');
  const tickWatch = () => {
    const s = (performance.now() - w0) / 1000;
    watch.textContent = Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    watch.parentElement.classList.toggle('over', s > 45);
    wRaf = requestAnimationFrame(tickWatch);
  };
  const startWatch = () => { if (w0 === null) { w0 = performance.now(); tickWatch(); } };
  const resetWatch = () => {
    cancelAnimationFrame(wRaf); w0 = null; watch.textContent = '0:00';
    watch.parentElement.classList.remove('over');
  };

  /* ---------- chart tooltips ---------- */
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  document.body.append(tip);
  const showTip = (g, x, y) => {
    const [head, ...rest] = g.dataset.tip.split('|');
    tip.replaceChildren();
    const b = document.createElement('b'); b.textContent = head; tip.append(b);
    rest.forEach(l => { const s = document.createElement('span'); s.textContent = l; tip.append(s); });
    tip.hidden = false;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let left = x + 16, top = y - h - 14;
    if (left + w > window.innerWidth - 8) left = x - w - 16;
    if (top < 8) top = y + 18;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  };
  const hideTip = () => { tip.hidden = true; };
  stage.querySelectorAll('[data-tip]').forEach(g => {
    g.addEventListener('pointermove', e => showTip(g, e.clientX, e.clientY));
    g.addEventListener('pointerleave', hideTip);
    g.addEventListener('focus', () => {
      const r = g.getBoundingClientRect();
      showTip(g, r.left + r.width / 2, r.top);
    });
    g.addEventListener('blur', hideTip);
  });

  /* ---------- snowfall on the first slide ---------- */
  const snow = (() => {
    const c = stage.querySelector('canvas.snow');
    if (!c || reduce) return { toggle() {} };
    const ctx = c.getContext('2d');
    const W = 1600, H = 900, dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr;
    ctx.scale(dpr, dpr);
    const flakes = Array.from({ length: 140 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: 0.6 + Math.random() * 2.2, v: 0.25 + Math.random() * 0.9, p: Math.random() * 6.28
    }));
    let on = false, raf = 0;
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(235, 242, 255, 0.55)';
      for (const f of flakes) {
        f.y += f.v; f.p += 0.01; f.x += Math.sin(f.p) * 0.35;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    return {
      toggle(v) {
        if (v === on) return;
        on = v;
        if (on) raf = requestAnimationFrame(frame); else cancelAnimationFrame(raf);
      }
    };
  })();

  /* ---------- start ---------- */
  const fromHash = () => {
    const n = parseInt(location.hash.slice(1), 10);
    return Number.isFinite(n) ? n - 1 : 0;
  };
  window.addEventListener('hashchange', () => go(fromHash()));
  go(fromHash());
})();
