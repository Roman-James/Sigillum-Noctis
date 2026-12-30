const $ = (id) => document.getElementById(id);
$('naamkop').textContent = CONFIG.naam;
{ const l = CONFIG.naam.length < 9 ? 0.34 : CONFIG.naam.length < 16 ? 0.1 : 0.03; Object.assign($('naamkop').style, { letterSpacing: l + 'em', textIndent: l + 'em' }); }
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

// ---- zelf tekenen
let dik = false, spiegel = false;
function tekenAlles() {
  const c = $('tekenvel'), x = c.getContext('2d'); x.clearRect(0, 0, 1000, 1000);
  if (spiegel) { x.save(); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 2; x.setLineDash([10, 14]); x.beginPath(); x.moveTo(500, 20); x.lineTo(500, 980); x.stroke(); x.restore(); }
  x.save(); x.strokeStyle = '#fbfaf5'; x.shadowColor = 'rgba(255,255,255,.8)'; x.shadowBlur = 22; strepen(x); x.restore();
  $('stapterug').disabled = $('leegmaken').disabled = $('tekenklaar').disabled = !teken.length;
}
function strepen(x) { for (const s of teken) { lijn(x, s, 1000, 1000); if (s.m) lijn(x, s, 1000, 1000, true); } }
veeg($('tekenvel'), () => true, (p) => { teken.push({ p: [p], d: dik ? 0.032 : 0.015, m: spiegel }); tekenAlles(); }, (l) => { teken[teken.length - 1].p.push(...l); tekenAlles(); });
$('zelf').onclick = () => { naar('teken'); tekenAlles(); };
$('dik').onclick = () => { dik = !dik; druk($('dik'), dik); };
$('spiegel').onclick = () => { spiegel = !spiegel; druk($('spiegel'), spiegel); tekenAlles(); };
$('stapterug').onclick = () => { teken.pop(); tekenAlles(); };
$('leegmaken').onclick = () => { teken = []; tekenAlles(); };
$('tekenklaar').onclick = () => {
  const c = Beeld.doek(1000, 1000), x = c.getContext('2d'); x.strokeStyle = '#fbfaf5'; strepen(x); getekend = Beeld.snij(c) || c; $('fotodeel').hidden = true; toonVel(getekend, true); naar('kijk');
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
function metGum() { const c = Beeld.doek(lijnen.width, lijnen.height), x = c.getContext('2d'); x.drawImage(lijnen, 0, 0); x.globalCompositeOperation = 'destination-out'; for (const s of gum) lijn(x, s, c.width, c.height); return c; }
function toonVel(c, gloeit) { const v = $('vel'); v.width = c.width; v.height = c.height; v.getContext('2d').drawImage(c, 0, 0); v.className = gloeit ? 'gl' : 'fo'; }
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
    laatst = { id, sleutel: s.sleutel }; poging = null; $('klaarbeeld').src = s.beeld; $('klaarbeeld').className = gloeit ? 'gl' : 'fo'; $('klaarkop').textContent = 'Kijk naar het scherm'; $('dank').textContent = naam + ', je sigil is onderweg.'; $('trek').hidden = false; $('klaarbeeld').hidden = false; naar('klaar');
  } catch (e) { console.error(e); fout(e.message === 'het is vol' ? 'Het scherm is vol. Vraag of er iets weg mag.' : 'Versturen lukte niet. Check je internet en probeer het nog eens.'); }
  $('stuur').disabled = $('anders').disabled = false; $('stuur').textContent = 'Stuur naar het scherm';
};
$('trek').onclick = async () => {
  try { if (!(await Winkel.weg(laatst.id, laatst.sleutel))) throw 0; $('klaarbeeld').hidden = $('trek').hidden = true; $('klaarkop').textContent = 'Hij is weg'; $('dank').textContent = 'Je sigil is van het scherm gehaald.'; }
  catch { $('dank').textContent = 'Weghalen lukte niet, probeer het nog eens.'; }
};
tekenAlles();
if (!Winkel.echt) $('beginfout').textContent = 'Proefstand: sigils komen nog niet op het scherm.';
