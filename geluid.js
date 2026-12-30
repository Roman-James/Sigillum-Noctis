// Alle geluid wordt ter plekke gemaakt: een lage dreun, gefluister dat aanzwelt en dan een klok.
const Geluid = (() => {
  let c = null, uit = null, galm = null, aan = true, vol = 1;
  const TOON = [0, 1, 3, 5, 7, 8, 10];
  function bouw(ctx) {
    c = ctx; const pers = c.createDynamicsCompressor(); pers.threshold.value = -14; pers.ratio.value = 6;
    uit = c.createGain(); uit.gain.value = 0.6 * vol; uit.connect(pers); pers.connect(c.destination);
    const n = c.sampleRate * 4.5, ir = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const b = ir.getChannelData(k); for (let i = 0; i < n; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    galm = c.createConvolver(); galm.buffer = ir; const g = c.createGain(); g.gain.value = 0.55; galm.connect(g); g.connect(uit);
  }
  const start = () => { if (!c) bouw(new (window.AudioContext || window.webkitAudioContext)()); return c.resume(); };
  function ruis(d) { const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; }
  function env(t, punten) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); for (const [d, v] of punten) g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0001), t + d); return g; }
  // raak = seconden tot de sigil af is; dan slaat de klok
  function verschijn(nr = 0, raak = 2.6) {
    if (!c || !aan) return;
    const t = c.currentTime + 0.03, hoog = Math.pow(2, TOON[Math.abs(nr) % 7] / 12);
    const dreun = env(t, [[0.25, 0.1], [raak * 0.95, 0.45], [raak + 0.5, 0.3], [raak + 3.4, 0.0001]]), laag = c.createBiquadFilter();
    laag.type = 'lowpass'; laag.frequency.setValueAtTime(90, t); laag.frequency.exponentialRampToValueAtTime(620, t + raak); laag.frequency.exponentialRampToValueAtTime(80, t + raak + 3);
    for (const [f, soort, v] of [[55, 'sawtooth', 0.4], [55.4, 'sawtooth', 0.4], [82.1, 'triangle', 0.5], [58.4, 'sine', 0.35], [41.2, 'sine', 0.6]]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = soort; o.frequency.setValueAtTime(f * 0.94, t); o.frequency.linearRampToValueAtTime(f, t + raak); g.gain.value = v; o.connect(g); g.connect(laag); o.start(t); o.stop(t + raak + 3.5);
    }
    laag.connect(dreun); dreun.connect(uit); dreun.connect(galm);
    // gefluister: ruis door drie klinkerfilters, in losse lettergrepen
    for (const kant of [-0.8, 0.8]) {
      const r = ruis(raak + 0.5), pan = c.createStereoPanner(), hap = c.createGain(), zwel = env(t, [[0.3, 0.05], [raak, 0.55], [raak + 0.35, 0.0001]]);
      pan.pan.setValueAtTime(kant, t); pan.pan.linearRampToValueAtTime(0, t + raak);
      hap.gain.setValueAtTime(0, t);
      for (let s = 0.1; s < raak; s += 0.09 + Math.random() * 0.17) hap.gain.linearRampToValueAtTime(Math.random() < 0.3 ? 0.03 : 0.35 + Math.random() * 0.65, t + s);
      for (const [f, q, v] of [[700, 5, 0.5], [1900, 7, 1], [3400, 6, 0.8]]) {
        const b = c.createBiquadFilter(), g = c.createGain(); b.type = 'bandpass'; b.Q.value = q; g.gain.value = v;
        for (let s = 0; s < raak; s += 0.28) b.frequency.linearRampToValueAtTime(f * (0.72 + Math.random() * 0.6), t + s);
        r.connect(b); b.connect(g); g.connect(hap);
      }
      hap.connect(zwel); zwel.connect(pan); pan.connect(uit); pan.connect(galm); r.start(t);
    }
    // klok
    const k = t + raak;
    for (const [m, v, d] of [[0.5, 0.3, 5], [1, 0.26, 4.4], [1.19, 0.17, 3.6], [1.5, 0.12, 3], [2.02, 0.14, 2.4], [2.74, 0.08, 1.7], [4.1, 0.045, 0.9]]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 196 * hoog * m; g.gain.setValueAtTime(0.0001, k); g.gain.exponentialRampToValueAtTime(v, k + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, k + d);
      o.connect(g); g.connect(uit); g.connect(galm); o.start(k); o.stop(k + d + 0.1);
    }
  }
  // korte, hoge toon als iemand een sigil laat opgloeien
  function gloei(nr = 0) {
    if (!c || !aan) return; const t = c.currentTime + 0.02, f = 392 * Math.pow(2, TOON[Math.abs(nr) % 7] / 12);
    for (const [m, v, d, s] of [[1, 0.12, 2.6, 0], [1.5, 0.08, 2.2, 0.16], [2.01, 0.07, 1.8, 0.34]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * m * 0.985, t + s); o.frequency.linearRampToValueAtTime(f * m, t + s + 0.3); g.gain.setValueAtTime(0.0001, t + s); g.gain.exponentialRampToValueAtTime(v, t + s + 0.09); g.gain.exponentialRampToValueAtTime(0.0001, t + s + d); o.connect(g); g.connect(uit); g.connect(galm); o.start(t + s); o.stop(t + s + d + 0.1); }
  }
  return { gloei, get volume() { return vol; }, set volume(v) { vol = v; if (uit) uit.gain.setTargetAtTime(0.6 * v, c.currentTime, 0.05); }, start, bouw, verschijn, get aan() { return aan; }, set aan(v) { aan = v; } };
})();
