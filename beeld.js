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
  const laad = (src) => new Promise((ok, nee) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nee(new Error('beeld')); i.src = src; });
  return { doek, klein, draai, meet, gloei, snij, tekst, laad };
})();
