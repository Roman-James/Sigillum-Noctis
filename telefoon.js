const $ = (id) => document.getElementById(id);
$('naamkop').textContent = CONFIG.naam;
let bron = null, meting = null, lijnen = null, gum = [], glo = true, teken = [], getekend = null, laatst = null, poging = null;
function naar(s) { for (const x of ['begin', 'teken', 'kijk', 'klaar']) $('s-' + x).hidden = x !== s; scrollTo(0, 0); }
const druk = (el, aan) => el.setAttribute('aria-pressed', aan);
function begin() { bron = meting = lijnen = getekend = null; gum = []; teken = []; $('beginfout').textContent = $('stuurfout').textContent = ''; tekenAlles(); naar('begin'); }
document.querySelectorAll('[data-terug]').forEach((b) => { b.onclick = begin; });

// Vloeiende lijn door punten; punten lopen van 0 tot 1
function lijn(x, s, w, h, spiegel) {
  const P = s.p.map(([a, b]) => [(spiegel ? 1 - a : a) * w, b * h]); x.lineWidth = s.d * w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(...P[0]);
  if (P.length < 3) x.lineTo(P[P.length - 1][0] + 0.01, P[P.length - 1][1]);
  else { for (let i = 1; i < P.length - 1; i++) x.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); x.lineTo(...P[P.length - 1]); }
  x.stroke();
}
function veeg(el, mag, start, verder, af) {
  let id = null; const punt = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  el.addEventListener('pointerdown', (e) => { if (id !== null || !mag()) return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} start(punt(e)); e.preventDefault(); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; verder((l.length ? l : [e]).map(punt)); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; if (af) af(); } });
}

// ---- kleuren
const KLEUREN = [['Bot', '#fbfaf5'], ['Bloed', '#ff4a4a'], ['Vuur', '#ff9a3d'], ['Goud', '#ffdf5c'], ['Gif', '#86ff62'], ['IJs', '#66dcff'], ['Nacht', '#b394ff'], ['Betovering', '#ff7ad9']];
let kleur = KLEUREN[0][1];
document.querySelectorAll('.kleuren').forEach((d) => d.append(...KLEUREN.map(([n, k]) => { const b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; b.dataset.kleur = k; b.setAttribute('aria-label', n); i.style.setProperty('--k', k); b.append(i); b.onclick = () => { kleur = k; toonKeus(); if (lijnen && !getekend) werkBij(); }; return b; })));

// ---- zelf tekenen
let dik = 0.015, sym = 2, vast = Beeld.doek(1000, 1000);
function toonKeus() {
  document.querySelectorAll('[data-kleur]').forEach((b) => druk(b, b.dataset.kleur === kleur)); document.querySelectorAll('[data-dik]').forEach((b) => druk(b, +b.dataset.dik === dik)); document.querySelectorAll('[data-sym]').forEach((b) => druk(b, +b.dataset.sym === sym));
  let g = 'M150 18C223 17 283 77 282 150C281 224 222 283 149 282C77 281 17 222 18 149C19 77 78 18 152 18'; if (sym === 2) g += 'M150 6V294'; if (sym === 6) for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; g += `M150 150L${(150 + 144 * Math.cos(a)).toFixed(1)} ${(150 + 144 * Math.sin(a)).toFixed(1)}`; } $('gids').setAttribute('d', g);
}
function streep(x, s, gloeit) { // elke lijn, met zijn spiegelbeeld of zes keer rond
  for (let i = 0; i < s.m; i++) {
    x.save(); x.strokeStyle = s.k; if (s.m === 6) { x.translate(500, 500); x.rotate(i * Math.PI / 3); x.translate(-500, -500); }
    for (const [d, a] of gloeit ? [[0.034, 0.12], [0.014, 0.24], [0, 1]] : [[0, 1]]) { x.globalAlpha = a; lijn(x, { p: s.p, d: s.d + d }, 1000, 1000, s.m === 2 && i === 1); }
    x.restore();
  }
}
function tekenAlles(opnieuwVast = true) {
  if (opnieuwVast) { const v = vast.getContext('2d'); v.clearRect(0, 0, 1000, 1000); for (const s of teken) if (!s.bezig) streep(v, s, true); }
  const x = $('tekenvel').getContext('2d'); x.clearRect(0, 0, 1000, 1000); x.drawImage(vast, 0, 0); const l = teken[teken.length - 1]; if (l && l.bezig) streep(x, l, true);
  $('stapterug').disabled = $('leegmaken').disabled = $('tekenklaar').disabled = !teken.length;
}
let beeldBeurt = 0;
veeg($('tekenvel'), () => true, (p) => { teken.push({ p: [p], d: dik, m: sym, k: kleur, bezig: true }); tekenAlles(false); }, (l) => { teken[teken.length - 1].p.push(...l); cancelAnimationFrame(beeldBeurt); beeldBeurt = requestAnimationFrame(() => tekenAlles(false)); }, () => { cancelAnimationFrame(beeldBeurt); const s = teken[teken.length - 1]; s.bezig = false; streep(vast.getContext('2d'), s, true); tekenAlles(false); });
$('zelf').onclick = () => { naar('teken'); tekenAlles(); };
document.querySelectorAll('[data-dik]').forEach((b) => { b.onclick = () => { dik = +b.dataset.dik; toonKeus(); }; });
document.querySelectorAll('[data-sym]').forEach((b) => { b.onclick = () => { sym = +b.dataset.sym; toonKeus(); }; });
$('stapterug').onclick = () => { teken.pop(); tekenAlles(); };
$('leegmaken').onclick = () => { teken = []; tekenAlles(); };
$('tekenklaar').onclick = () => {
  const c = Beeld.doek(1000, 1000), x = c.getContext('2d'); for (const s of teken) streep(x, s, false); getekend = Beeld.snij(c) || c; $('fotodeel').hidden = true; toonVel(getekend, true); naar('kijk');
};

// ---- foto of screenshot
async function kies(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('beginfout').textContent = 'Even kijken...'; const u = URL.createObjectURL(f);
  try {
    const i = await Beeld.laad(u); await new Promise((r) => setTimeout(r, 30));
    bron = Beeld.klein(i, i.naturalWidth, i.naturalHeight, 1000); getekend = null; gum = []; $('gevoelig').value = 55; glo = true; $('fotodeel').hidden = false; opnieuw(); naar('kijk'); $('beginfout').textContent = '';
  } catch (err) { console.error(err); $('beginfout').textContent = 'Dit bestand kan ik niet openen. Kies een andere foto of maak er een screenshot van.'; } finally { URL.revokeObjectURL(u); }
}
$('cam').onchange = $('lib').onchange = kies;
function opnieuw() { meting = Beeld.meet(bron); trekLijnen(); }
function trekLijnen() { lijnen = Beeld.gloei(meting, $('gevoelig').value / 100); werkBij(); }
function metGum() { const c = Beeld.doek(lijnen.width, lijnen.height), x = c.getContext('2d'); x.drawImage(lijnen, 0, 0); x.globalCompositeOperation = 'destination-out'; for (const s of gum) lijn(x, s, c.width, c.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = kleur; x.fillRect(0, 0, c.width, c.height); return c; }
function toonVel(c, gloeit) { const v = $('vel'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); v.className = gloeit ? '' : 'fo'; const k = getekend ? teken[teken.length - 1].k : kleur; v.style.filter = gloeit ? `drop-shadow(0 0 2px ${k}) drop-shadow(0 0 13px ${k})` : ''; }
function werkBij() { toonVel(glo ? metGum() : bron, glo); druk($('gloei'), glo); druk($('gewoon'), !glo); $('lijndeel').hidden = !glo; $('gumterug').disabled = !gum.length; $('stuurfout').textContent = ''; }
$('gloei').onclick = () => { glo = true; werkBij(); }; $('gewoon').onclick = () => { glo = false; werkBij(); };
let beurt = 0; $('gevoelig').oninput = () => { cancelAnimationFrame(beurt); beurt = requestAnimationFrame(trekLijnen); };
$('draai').onclick = () => { bron = Beeld.draai(bron); gum = gum.map((s) => ({ d: s.d * lijnen.width / lijnen.height, p: s.p.map(([a, b]) => [1 - b, a]) })); opnieuw(); };
$('gumterug').onclick = () => { gum.pop(); werkBij(); };
veeg($('vel'), () => glo && !getekend, (p) => { gum.push({ p: [p], d: 26 / $('vel').getBoundingClientRect().width }); werkBij(); }, (l) => { gum[gum.length - 1].p.push(...l); werkBij(); });
$('anders').onclick = () => { if (getekend) naar('teken'); else begin(); };

// ---- versturen
const sleutel = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
$('stuur').onclick = async () => {
  const fout = (t) => { $('stuurfout').textContent = t; }, naam = $('naam').value.trim(); fout('');
  if (!naam) { fout('Vul je naam nog in.'); $('naam').focus(); return; }
  const gloeit = !!getekend || glo, c = getekend || (glo ? Beeld.snij(metGum()) : bron);
  if (!c) { fout('Ik zie geen lijnen. Schuif "Meer lijnen" naar rechts of kies "Gewone foto".'); return; }
  const s = { naam, soort: gloeit ? 'gloei' : 'foto', beeld: Beeld.tekst(c, gloeit ? 'image/png' : 'image/jpeg'), sleutel: '' };
  // Zelfde sigil nog eens proberen houdt dezelfde sleutel, zodat hij nooit dubbel verschijnt.
  if (!poging || poging.beeld !== s.beeld || poging.naam !== naam) poging = { beeld: s.beeld, naam, sleutel: sleutel() };
  s.sleutel = poging.sleutel;
  $('stuur').disabled = $('anders').disabled = true; $('stuur').textContent = 'Onderweg...';
  try {
    let id; for (let n = 0; ; n++) try { id = await Winkel.stuur(s); break; } catch (e) { if (n >= 3 || (e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429)) throw e; await new Promise((r) => setTimeout(r, 1200 * (n + 1))); }
    laatst = { id, sleutel: s.sleutel, s }; poging = null; klaar(s); naar('klaar');
  } catch (e) { console.error(e); fout(e.message === 'het is vol' ? 'Het scherm is vol. Vraag of er iets weg mag.' : 'Versturen lukte niet. Check je internet en probeer het nog eens.'); }
  $('stuur').disabled = $('anders').disabled = false; $('stuur').textContent = 'Roep hem op';
};
// ---- na het insturen
let plaatje = null, rust = 0;
function klaar(s) {
  const d = $('klaarbeeld'), im = () => { const i = new Image(); i.src = s.beeld; i.alt = ''; return i; }; d.className = 'nieuw'; d.hidden = false;
  if (s.soort === 'foto') { const i = im(); i.className = 'fo'; d.replaceChildren(i); } else { const z = document.createElement('span'); z.className = 'zg'; z.append(im(), im()); d.replaceChildren(z); }
  d.lastChild.lastChild ? (d.lastChild.lastChild.alt = 'Jouw sigil') : (d.lastChild.alt = 'Jouw sigil');
  const spreuk = SPREUKEN[parseInt(s.sleutel.slice(0, 8), 16) % SPREUKEN.length]; $('klaarkop').textContent = 'Kijk naar het scherm'; $('dank').textContent = s.naam + ', je zegel fluistert:'; $('spreuk').textContent = spreuk;
  $('spreuk').hidden = $('opgloei').hidden = $('bewaar').hidden = $('trek').hidden = false; $('opgloei').disabled = false; $('opgloei').textContent = 'Laat hem opgloeien'; clearTimeout(rust);
  // Alvast maken: delen mag een telefoon alleen direct na een tik.
  plaatje = null; $('bewaar').disabled = true; Beeld.laad('img/textuur.jpg').then((tx) => Beeld.kaart(s, tx, CONFIG.naam, spreuk)).then((b) => { if (laatst && laatst.s === s) { plaatje = b; $('bewaar').disabled = false; } }).catch((e) => console.warn(e));
}
$('opgloei').onclick = async () => {
  const b = $('opgloei'); b.disabled = true; const d = $('klaarbeeld'); d.className = ''; d.offsetWidth; d.className = 'puls'; let ok = false; try { ok = await Winkel.gloei(laatst.sleutel); } catch (e) { console.warn(e); }
  b.textContent = ok ? 'Kijk, hij gloeit' : 'Even rusten...'; clearTimeout(rust); rust = setTimeout(() => { b.disabled = false; b.textContent = 'Laat hem opgloeien'; }, 5000);
};
$('bewaar').onclick = async () => {
  if (!plaatje) return; const naam = 'sigil-' + (laatst.s.naam.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'noctis') + '.jpg', f = new File([plaatje], naam, { type: 'image/jpeg' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(plaatje); a.download = naam; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$('trek').onclick = async () => {
  try { if (!(await Winkel.weg(laatst.id, laatst.sleutel))) throw 0; $('klaarbeeld').hidden = $('trek').hidden = $('opgloei').hidden = $('bewaar').hidden = $('spreuk').hidden = true; $('klaarkop').textContent = 'Hij is weg'; $('dank').textContent = 'Je sigil is van het scherm gehaald.'; }
  catch { $('dank').textContent = 'Weghalen lukte niet, probeer het nog eens.'; }
};
toonKeus(); tekenAlles();
if (!Winkel.echt) $('beginfout').textContent = 'Proefstand: sigils komen nog niet op het scherm.';
