// "Reason to develop" page: chart tooltips + the "one slope, three views" illustration.
(() => {
  /* ---------- Chart tooltips ---------- */
  const wrap = document.getElementById('chartWrap');
  const tip = document.getElementById('tip');

  if (wrap && tip) {
    const show = (g, x, y) => {
      const [head, ...rest] = (g.dataset.tip || '').split('|');
      tip.replaceChildren();
      const b = document.createElement('b');
      b.textContent = head;
      tip.append(b);
      rest.forEach(line => {
        const s = document.createElement('span');
        s.textContent = line;
        tip.append(s);
      });
      tip.hidden = false;
      const box = wrap.getBoundingClientRect();
      const w = tip.offsetWidth, h = tip.offsetHeight;
      let left = x + 14, top = y - h - 12;
      if (left + w > box.width) left = x - w - 14;
      if (top < 0) top = y + 16;
      tip.style.left = Math.max(0, left) + 'px';
      tip.style.top = top + 'px';
    };
    const hide = () => { tip.hidden = true; };

    wrap.querySelectorAll('.pt').forEach(g => {
      const fromEvent = e => {
        const box = wrap.getBoundingClientRect();
        show(g, e.clientX - box.left, e.clientY - box.top);
      };
      g.addEventListener('pointerenter', fromEvent);
      g.addEventListener('pointermove', fromEvent);
      g.addEventListener('pointerleave', hide);
      g.addEventListener('focus', () => {
        const box = wrap.getBoundingClientRect();
        const r = g.querySelector('.hit').getBoundingClientRect();
        show(g, r.left - box.left + r.width / 2, r.top - box.top + r.height / 2);
      });
      g.addEventListener('blur', hide);
    });
  }

  /* ---------- One slope, three views (illustration, made-up values) ---------- */
  const RAMP = ['#cde2fb', '#b7d3f6', '#9ec5f4', '#86b6ef', '#6da7ec', '#5598e7', '#3987e5',
                '#2a78d6', '#256abf', '#1c5cab', '#184f95', '#104281', '#0d366b'];
  const MAX_DEPTH = 3;          // metres, darkest colour
  const ROCK_BELOW = 0.12;      // thinner than this reads as bare rock
  const STATION_VALUE = 0.85;   // the one number the station reports

  const toRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const RAMP_RGB = RAMP.map(toRgb);
  const ramp = d => {
    const t = Math.min(1, Math.max(0, d / MAX_DEPTH)) * (RAMP_RGB.length - 1);
    const i = Math.min(RAMP_RGB.length - 2, Math.floor(t));
    const f = t - i, a = RAMP_RGB[i], b = RAMP_RGB[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  };
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

  // Slope seen from the front: x = 0..1 left→right, y = 0..1 top (ridge) → bottom (run-out).
  const ridge = x => 0.11 + 0.035 * Math.sin(5.2 * x + 0.4) + 0.018 * Math.sin(13 * x + 1.1);
  const crackY = x => 0.76 + 0.025 * Math.sin(9 * x);

  function depth(x, y) {
    const r = ridge(x);
    if (y < r) return null;                       // sky
    const t = y - r;                              // distance below the ridge
    let d = 0.85 + 0.22 * Math.sin(7 * x + 2 * y) + 0.14 * Math.sin(17 * x - 9 * y + 1)
          + 0.07 * Math.sin(41 * x + 23 * y + 0.5);
    d += 1.2 * Math.exp(-((t / 0.03) ** 2));                                          // cornice
    d += 1.5 * Math.exp(-(((t - 0.14) / 0.085) ** 2)) * (0.6 + 0.4 * Math.sin(3.1 * x + 0.3)); // wind slab
    d += 0.55 * Math.exp(-(((x - 0.66 - 0.04 * y) / 0.05) ** 2)) * smooth(0.2, 0.35, t);     // gully
    d -= 1.7 * Math.exp(-(((x - 0.27 - 0.07 * y) / 0.035) ** 2))
            * smooth(0.32, 0.42, y) * (1 - smooth(0.7, 0.8, y));                       // rock rib
    return Math.max(0, d);
  }
  const isCrack = (x, y) =>
    x > 0.13 && x < 0.53 && Math.abs(y - crackY(x)) < 0.005 + 0.004 * Math.sin(20 * x) ** 2;

  function prepare(canvas) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth;
    const h = Math.round(w * 0.75);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    return { ctx, w, h, dpr, W: canvas.width, H: canvas.height };
  }

  function label(ctx, text, x, y, align = 'center', size = 12) {
    ctx.font = `600 ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = cssVar('--surface');
    ctx.strokeText(text, x, y);
    ctx.fillStyle = cssVar('--ink');
    ctx.fillText(text, x, y);
  }

  function drawRidge(ctx, w, h) {
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const x = i / 100;
      const px = x * w, py = ridge(x) * h;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = cssVar('--ink-2');
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const rock = () => toRgb(cssVar('--rock'));

  function drawStation(canvas) {
    const { ctx, w, h, dpr, W, H } = prepare(canvas);
    const img = ctx.createImageData(W, H);
    const c = ramp(STATION_VALUE);
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const x = (px + 0.5) / W, y = (py + 0.5) / H;
        if (y < ridge(x)) continue;
        const k = (py * W + px) * 4;
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRidge(ctx, w, h);

    // one-number pill
    const cx = w / 2, cy = h * 0.55;
    ctx.fillStyle = cssVar('--surface');
    const pw = 118, ph = 52;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 12);
    else ctx.rect(cx - pw / 2, cy - ph / 2, pw, ph);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = cssVar('--ink');
    ctx.font = '700 20px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('85 cm', cx, cy - 7);
    ctx.fillStyle = cssVar('--ink-2');
    ctx.font = '500 11px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('everywhere?', cx, cy + 13);
  }

  function drawSatellite(canvas) {
    const { ctx, w, h, dpr } = prepare(canvas);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = 40;                    // slope ≈ 400 m wide → 10 m pixels
    const cell = w / cols;
    const rows = Math.ceil(h / cell);
    const snow = toRgb(cssVar('--snow'));
    const r = rock();
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = (i + 0.5) / cols, y = ((j + 0.5) * cell) / h;
        const d = depth(x, y);
        if (d === null) continue;
        let c = r;
        if (d >= ROCK_BELOW) {
          // a satellite sees brightness (sun and shade), not depth
          const shade = 0.86 + 0.1 * Math.sin(4 * x + 1.5) + 0.04 * Math.sin(11 * x - 6 * y);
          c = snow.map(v => Math.round(v * shade));
        }
        ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        ctx.fillRect(i * cell, j * cell, cell - 0.6, cell - 0.6);
      }
    }
    const s = w < 260 ? 11 : 12;
    label(ctx, 'snow', 0.72 * w, 0.45 * h, 'center', s);
    label(ctx, 'rock', 0.40 * w, 0.52 * h, 'left', s);
    label(ctx, 'crack? too small', 0.36 * w, 0.88 * h, 'center', s);
  }

  function drawDrone(canvas) {
    const { ctx, w, h, dpr, W, H } = prepare(canvas);
    const img = ctx.createImageData(W, H);
    const r = rock();
    const crack = [27, 31, 36];
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const x = (px + 0.5) / W, y = (py + 0.5) / H;
        const d = depth(x, y);
        if (d === null) continue;
        const c = isCrack(x, y) ? crack : d < ROCK_BELOW ? r : ramp(d);
        const k = (py * W + px) * 4;
        img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRidge(ctx, w, h);

    const s = w < 260 ? 11 : 12;
    label(ctx, 'cornice', 0.86 * w, (ridge(0.86) + 0.05) * h, 'center', s);
    label(ctx, 'wind slab ≈ 2.5 m', 0.50 * w, 0.29 * h, 'center', s);
    label(ctx, 'rock rib', 0.35 * w, 0.56 * h, 'left', s);
    label(ctx, 'gully', 0.74 * w, 0.62 * h, 'left', s);
    label(ctx, 'glide crack', 0.33 * w, 0.86 * h, 'center', s);
  }

  const DRAW = { station: drawStation, satellite: drawSatellite, drone: drawDrone };
  const canvases = [...document.querySelectorAll('canvas[data-view]')];
  const drawAll = () => canvases.forEach(c => DRAW[c.dataset.view] && DRAW[c.dataset.view](c));

  if (canvases.length) {
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(drawAll); };
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(schedule);
      canvases.forEach(c => ro.observe(c.parentElement));
    } else {
      window.addEventListener('resize', schedule);
    }
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', schedule);
    drawAll();
  }
})();
