// Haalt getekende lijnen uit een foto: papier wordt doorzichtig, inkt wordt licht.
const Beeld = (() => {
  const doek = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  function klein(bron, w, h, max) {
    const k = Math.min(1, max / Math.max(w, h)), c = doek(w * k, h * k), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bron, 0, 0, c.width, c.height); return c;
  }
  function draai(c) { const o = doek(c.height, c.width), x = o.getContext('2d'); x.translate(o.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); return o; }
  // Verschil met de omgeving, zodat schaduw op het papier niet meetelt.
  function meet(c) {
    const w = c.width, h = c.height, p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    const proef = [];
    for (let i = 0; i < g.length; i++) { g[i] = 0.3 * p[4 * i] + 0.59 * p[4 * i + 1] + 0.11 * p[4 * i + 2]; if (i % 37 === 0) proef.push(g[i]); }
    proef.sort((a, b) => a - b); const donker = proef[proef.length >> 1] < 90;
    const W = w + 1, I = new Float64Array(W * (h + 1));
    for (let y = 0; y < h; y++) for (let q = 0, r = 0; q < w; q++) { r += g[y * w + q]; I[(y + 1) * W + q + 1] = I[y * W + q + 1] + r; }
    const R = Math.round(Math.max(w, h) / 12), d = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
      for (let q = 0; q < w; q++) {
        const x0 = Math.max(0, q - R), x1 = Math.min(w, q + R + 1);
        const m = (I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0]) / ((x1 - x0) * (y1 - y0));
        d[y * w + q] = donker ? (g[y * w + q] - m) / 255 : (m - g[y * w + q]) / Math.max(m, 40);
      }
    }
    return { w, h, d };
  }
  // gevoelig: 0 (weinig lijnen) tot 1 (veel lijnen)
  function gloei({ w, h, d }, gevoelig) {
    const van = 0.24 - 0.2 * gevoelig, breed = 0.16, n = w * h, a = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (d[i] - van) / breed)); a[i] = t * t * (3 - 2 * t); }
    // Spikkels gaan weg, en alles wat aan de fotorand vastzit ook: dat is tafel of schaduw.
    const gezien = new Uint8Array(n), rand = [], min = n * 0.00004; let over = 0;
    for (let s = 0; s < n; s++) {
      if (gezien[s] || a[s] <= 0) continue;
      const deel = [s]; gezien[s] = 1; let r = false, sterk = 0;
      for (let k = 0; k < deel.length; k++) {
        const i = deel[k], q = i % w; if (a[i] > 0.5) sterk++;
        if (q === 0 || q === w - 1 || i < w || i >= n - w) r = true;
        if (q > 0 && !gezien[i - 1] && a[i - 1] > 0) { gezien[i - 1] = 1; deel.push(i - 1); }
        if (q < w - 1 && !gezien[i + 1] && a[i + 1] > 0) { gezien[i + 1] = 1; deel.push(i + 1); }
        if (i >= w && !gezien[i - w] && a[i - w] > 0) { gezien[i - w] = 1; deel.push(i - w); }
        if (i < n - w && !gezien[i + w] && a[i + w] > 0) { gezien[i + w] = 1; deel.push(i + w); }
      }
      if (sterk < min) for (const i of deel) a[i] = 0; else if (r) rand.push(deel); else over += sterk;
    }
    if (over > n * 0.001) for (const deel of rand) for (const i of deel) a[i] = 0;
    const c = doek(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), p = im.data;
    for (let i = 0; i < n; i++) { p[4 * i] = 251; p[4 * i + 1] = 250; p[4 * i + 2] = 245; p[4 * i + 3] = 255 * a[i]; }
    x.putImageData(im, 0, 0); return c;
  }
  // Snijdt de lege rand weg; null als er niets op staat.
  function snij(c) {
    const w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data; let l = w, r = -1, t = h, b = -1;
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) if (p[4 * (y * w + q) + 3] > 120) { if (q < l) l = q; if (q > r) r = q; if (y < t) t = y; if (y > b) b = y; }
    if (r - l < 6 && b - t < 6) return null;
    const z = 14, o = doek(r - l + 1 + 2 * z, b - t + 1 + 2 * z); o.getContext('2d').drawImage(c, z - l, z - t); return o;
  }
  function tekst(c, type) { // data-url die zeker klein genoeg is om te versturen
    for (let k = 1; ; k *= 0.8) {
      const o = k === 1 ? c : doek(c.width * k, c.height * k); if (k !== 1) o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
      const u = o.toDataURL(type, 0.82); if (u.length < 900000 || k < 0.2) return u;
    }
  }
  // Gloed in de eigen kleuren van de tekening: klein maken en weer groot trekken werkt in elke browser.
  function gloed(x, im, l, t, w, h, kracht = 1) {
    x.save(); x.globalCompositeOperation = 'lighter'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; const rand = 0.25;
    for (const [n, a] of [[14, 0.75], [34, 0.8], [80, 0.6]]) {
      const c = doek(n * (1 + 2 * rand), n * (1 + 2 * rand) * h / w), y = c.getContext('2d'), k = c.width / (w * (1 + 2 * rand)); let bron = im, bw = im.width, bh = im.height;
      while (bw > n * 2.5) { const m = doek(bw / 2, bh / 2); m.getContext('2d').drawImage(bron, 0, 0, m.width, m.height); bron = m; bw = m.width; bh = m.height; }
      y.drawImage(bron, w * rand * k, h * rand * k, w * k, h * k); x.globalAlpha = Math.min(1, a * kracht); x.drawImage(c, l - w * rand, t - h * rand, w * (1 + 2 * rand), h * (1 + 2 * rand));
    }
    x.restore(); x.drawImage(im, l, t, w, h);
  }
  function zet(x, s, im, mx, my, mw, mh) {
    const k = Math.min(mw / im.width, mh / im.height), w = im.width * k, h = im.height * k;
    if (s.soort === 'foto') { x.save(); x.shadowColor = 'rgba(255,255,255,.6)'; x.shadowBlur = mw * 0.04; x.drawImage(im, mx - w / 2, my - h / 2, w, h); x.restore(); } else gloed(x, im, mx - w / 2, my - h / 2, w, h);
  }
  function bodem(w, h, tx) { const c = doek(w, h), x = c.getContext('2d'), k = Math.max(w / tx.width, h / tx.height); x.fillStyle = '#050505'; x.fillRect(0, 0, w, h); x.globalAlpha = 0.95; x.drawImage(tx, (w - tx.width * k) / 2, (h - tx.height * k) / 2, tx.width * k, tx.height * k); x.globalAlpha = 1; return [c, x]; }
  function buis(x, w, h) {
    x.save(); x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.24)'; for (let y = 0; y < h; y += 5) x.fillRect(0, y, w, 2);
    const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.56); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.65)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
  }
  function schrijf(x, tekst, mx, y, grootte, breed, letter = 'Almendra') {
    x.save(); x.textAlign = 'center'; x.font = `${grootte}px ${letter}`; const w = x.measureText(tekst).width; if (w > breed) x.font = `${Math.floor(grootte * breed / w)}px ${letter}`;
    x.fillStyle = 'rgba(255,30,80,.55)'; x.fillText(tekst, mx - 2, y); x.fillStyle = 'rgba(40,170,255,.5)'; x.fillText(tekst, mx + 2, y); x.shadowColor = 'rgba(255,255,255,.75)'; x.shadowBlur = grootte * 0.3; x.fillStyle = '#f7f6f0'; x.fillText(tekst, mx, y); x.restore();
  }
  function regels(x, tekst, grootte, breed) { x.font = `${grootte}px Almendra`; const uit = ['']; for (const w of tekst.split(' ')) { const p = (uit[uit.length - 1] + ' ' + w).trim(); if (x.measureText(p).width > breed && uit[uit.length - 1]) uit.push(w); else uit[uit.length - 1] = p; } return uit; }
  const letters = () => Promise.all([document.fonts.load('40px Almendra'), document.fonts.load('40px Jacquard')]).catch(() => {});
  const blob = (c) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.92));
  // Staand plaatje van een sigil, om te bewaren of te delen
  async function kaart(s, tx, kop, spreuk) {
    await letters(); const w = 1080, h = spreuk ? 1920 : 1440, [c, x] = bodem(w, h, tx), im = await laad(s.beeld), my = spreuk ? 850 : 690;
    schrijf(x, kop, w / 2, spreuk ? 250 : 150, 120, 960, 'Jacquard'); zet(x, s, im, w / 2, my, 800, spreuk ? 860 : 860); schrijf(x, s.naam || 'Anoniem', w / 2, my + 590, 92, 940);
    if (spreuk) regels(x, spreuk, 50, 860).forEach((r, i) => schrijf(x, r, w / 2, 1590 + i * 66, 50, 900)); buis(x, w, h); return blob(c);
  }
  async function poster(l, tx, kop) {
    await letters(); const n = l.length, kol = n < 5 ? n : Math.ceil(Math.sqrt(n * 1.45)), rij = Math.ceil(n / kol), cel = Math.max(300, Math.min(700, 2600 / kol)), w = Math.max(1400, kol * cel + 160), h = rij * (cel + 40) + 480, [c, x] = bodem(w, h, tx);
    schrijf(x, kop, w / 2, 250, 220, w * 0.86, 'Jacquard');
    for (const [i, s] of l.entries()) { const r = Math.floor(i / kol), m = Math.min(kol, n - r * kol), mx = w / 2 + (i % kol - (m - 1) / 2) * cel, y = 360 + r * (cel + 40); zet(x, s, await laad(s.beeld), mx, y + cel * 0.4, cel * 0.72, cel * 0.72); schrijf(x, s.naam || 'Anoniem', mx, y + cel * 0.93, cel * 0.1, cel * 0.9); }
    buis(x, w, h); return blob(c);
  }
  const laad = (src) => new Promise((ok, nee) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nee(new Error('beeld')); i.src = src; });
  return { kaart, poster, doek, klein, draai, meet, gloei, snij, tekst, laad };
})();
