const $ = (id) => document.getElementById(id);
const PER = 14, DY = [6, -16, 14, -6, 18, -12, 10], STIL = matchMedia('(prefers-reduced-motion: reduce)').matches;
let alles = [], rij = [], bezig = null, open = -1, blad = 0, bladTijd = 0, eerste = true, laatsteOk = Date.now(), laatsteDaad = 0, wisVraag = 0, begonnen = false;
const kent = new Set(), weg = new Set();
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- vaste dingen
document.title = CONFIG.naam;
function kop(el, max, breed) {
  el.textContent = CONFIG.naam; const ruim = CONFIG.naam.length < 9 ? 0.38 : CONFIG.naam.length < 16 ? 0.2 : 0.08;
  el.style.letterSpacing = ruim + 'em'; el.style.textIndent = ruim + 'em'; el.style.fontSize = max + 'px';
  const r = document.createRange(); r.selectNodeContents(el); const w = r.getBoundingClientRect().width / schaal;
  if (w > breed) el.style.fontSize = Math.floor(max * breed / w) + 'px';
}
let schaal = 1;
function pas() { schaal = Math.min(innerWidth / 1920, innerHeight / 1080); $('toneel').style.transform = `scale(${schaal}) translate(-50%,-50%)`; }
addEventListener('resize', pas); pas();
document.fonts.load('40px Almendra').finally(() => { kop($('titel'), 76, 1500); kop($('poortnaam'), 120, 1600); });
{
  const adres = new URL('.', location.href).href, q = qrcode(0, 'M'); q.addData(adres); q.make();
  $('adres').textContent = adres.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const n = q.getModuleCount(), x = $('qr').getContext('2d'), m = 600 / (n + 6); x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 600, 600); x.fillStyle = '#050505';
  for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) if (q.isDark(y, k)) x.fillRect(Math.floor((k + 3) * m), Math.floor((y + 3) * m), Math.ceil(m), Math.ceil(m));
}

// ---- de muur
const naamVan = (s) => s.naam || 'Anoniem';
function maakEl(s) {
  const el = document.createElement('button'), v = document.createElement('span'), b = document.createElement('b');
  el.className = 's uit'; v.className = 'v'; b.className = 't'; b.textContent = naamVan(s); el.setAttribute('aria-label', 'Sigil van ' + naamVan(s) + ', open op volledig scherm');
  const i = new Image(); i.src = s.beeld; i.alt = ''; i.className = s.soort === 'foto' ? 'fo' : 'gl'; v.append(i); el.append(v, b);
  el.onclick = () => { if (!bezig) toon(alles.indexOf(s)); };
  $('muur').append(el); s.el = el;
}
const bladen = () => Math.max(1, Math.ceil(alles.length / PER));
function schik() {
  const n = alles.length, B = bladen(); blad = Math.min(blad, B - 1);
  alles.forEach((s, i) => {
    const p = Math.min(B - 1, Math.floor(i * B / n)), van = Math.ceil(p * n / B), m = Math.ceil((p + 1) * n / B) - van, j = i - van;
    const rijen = m <= 5 ? 1 : 2, per = Math.ceil(m / rijen), r = Math.floor(j / per), len = Math.min(per, m - r * per), cw = Math.min(1740 / per, 420), ch = 660 / rijen;
    const z = Math.round(Math.min(cw * 0.76, ch - 88)), groot = s === bezig; s.blad = p;
    const x = groot ? 660 : 960 - len * cw / 2 + (j % per) * cw + (cw - z) / 2, y = groot ? 180 : 176 + r * ch + DY[j % 7] + (rijen === 1 ? (ch - z - 60) / 2 : 0);
    Object.assign(s.el.style, { left: x + 'px', top: y + 'px', width: (groot ? 600 : z) + 'px' });
    s.el.classList.toggle('groot', groot); s.el.classList.toggle('uit', p !== blad && !groot); s.el.tabIndex = p === blad ? 0 : -1;
  });
  $('muur').classList.toggle('dof', !!bezig); $('toneel').classList.toggle('dof', !!bezig);
  $('leeg').hidden = n > 0; $('teller').textContent = n === 0 ? '' : n === 1 ? '1 sigil opgeroepen' : n + ' sigils opgeroepen';
}
async function binnenkomst(s) {
  const snel = rij.length > 3, duur = STIL ? 0.1 : snel ? 1.6 : 2.6;
  alles.push(s); maakEl(s); bezig = s; blad = bladen() - 1; bladTijd = Date.now();
  const v = s.el.firstChild; s.el.classList.add('stil'); s.el.classList.remove('uit'); v.style.setProperty('--duur', duur + 's'); v.classList.add('nieuw'); schik();
  Geluid.verschijn(s.id, duur);
  await wacht(duur * 1000);
  s.el.classList.remove('stil'); const r = document.createElement('div'); r.className = 'ring'; $('toneel').append(r); setTimeout(() => r.remove(), 1600);
  await wacht(snel ? 1500 : 3200);
  v.classList.remove('nieuw'); s.el.classList.remove('groot'); s.el.getBoundingClientRect(); bezig = null; schik();
  await wacht(snel ? 300 : 1500);
}
(async () => { for (;;) { if (begonnen && rij.length && open < 0 && $('beheer').hidden) { const s = rij.shift(); if (!weg.has(s.id)) await binnenkomst(s); } else await wacht(200); } })();

// ---- ophalen
async function haal() {
  const l = await Winkel.lijst(), nu = new Set(l.map((s) => s.id)); laatsteOk = Date.now();
  for (const s of [...alles, ...rij]) if (!nu.has(s.id)) haalWeg(s.id);
  const nieuw = l.filter((s) => !kent.has(s.id) && !weg.has(s.id));
  for (let i = 0; i < nieuw.length; i += 6) {
    const deel = await Promise.all(nieuw.slice(i, i + 6).map(async (s) => {
      const beeld = await Winkel.beeld(s.id); if (!beeld) return null;
      try { const im = await Beeld.laad(beeld); if (im.decode) await Promise.race([im.decode().catch(() => {}), wacht(1500)]); } catch { weg.add(s.id); return null; }
      return { ...s, beeld };
    }));
    for (const s of deel) if (s) { kent.add(s.id); if (eerste) { alles.push(s); maakEl(s); } else rij.push(s); }
  }
  if (eerste) { eerste = false; schik(); }
}
(async () => { for (;;) {
  try { await haal(); } catch (e) { console.warn(e); }
  const kwijt = Date.now() - laatsteOk > 12000; $('net').hidden = !kwijt && Winkel.echt; $('net').textContent = kwijt ? 'Geen verbinding, ik blijf proberen' : 'Proefstand: telefoons zijn nog niet gekoppeld';
  const n = alles.length + rij.length; if (!begonnen) $('wachtend').textContent = kwijt ? 'Geen verbinding, ik blijf proberen' : !n ? '' : n === 1 ? 'Er wacht 1 sigil achter de poort' : `Er wachten ${n} sigils achter de poort`;
  $('wachtrij').textContent = rij.length ? 'Er wacht een nieuwe sigil' : '';
  await wacht(2500);
} })();
function haalWeg(id) {
  weg.add(id); rij = rij.filter((s) => s.id !== id); const i = alles.findIndex((s) => s.id === id); if (i < 0) return;
  const [s] = alles.splice(i, 1); s.el.remove(); if (open >= 0) { if (!alles.length) sluit(); else if (i <= open) toon(Math.max(0, i === open ? Math.min(open, alles.length - 1) : open - 1)); }
  schik(); if (!$('beheer').hidden) lijst();
}
setInterval(() => {
  if (!bezig && open < 0 && bladen() > 1 && Date.now() - bladTijd > 14000) { blad = (blad + 1) % bladen(); bladTijd = Date.now(); schik(); }
  if (!$('beheer').hidden && rij.length && Date.now() - laatsteDaad > 60000) beheer(false); // beheer vergeten te sluiten
  if (open >= 0 && Date.now() - laatsteDaad > (rij.length ? 15000 : 90000)) sluit(); // vergeten open te laten: dan weer ruimte voor nieuwe sigils
}, 500);

// ---- fullscreen
function toon(i) {
  open = i; laatsteDaad = Date.now(); wisVraag = 0; $('vraag').textContent = ''; const s = alles[i]; $('vol').hidden = false; $('pos').textContent = i + 1 + ' van ' + alles.length;
  const d = document.createElement('div'), v = document.createElement('div'), b = document.createElement('b'), im = new Image(); d.className = 'in'; v.className = 'v'; b.className = 't'; b.textContent = naamVan(s);
  im.src = s.beeld; im.alt = 'Sigil van ' + naamVan(s); im.className = s.soort === 'foto' ? 'fo' : 'gl'; v.append(im); d.append(v, b); d.onclick = sluit; $('volbeeld').replaceChildren(d);
}
const stap = (d) => toon((open + d + alles.length) % alles.length);
function sluit() { open = -1; $('vol').hidden = true; if (alles.length) { bladTijd = Date.now(); schik(); } }
$('vorige').onclick = () => stap(-1); $('volgende').onclick = () => stap(1); $('sluit').onclick = sluit;

// ---- beheer: toets B, of de onzichtbare knop linksonder
let code = ''; try { code = localStorage.getItem('sigil-code') || ''; } catch {}
$('code').value = code; $('codeform').onsubmit = (e) => e.preventDefault();
$('code').oninput = () => { code = $('code').value.trim(); try { localStorage.setItem('sigil-code', code); } catch {} };
async function wis(s, meld) {
  if (Winkel.echt && !code) return meld('Vul eerst bij beheer (toets B) de geheime code in');
  try { if (await Winkel.weg(s.id, code)) { haalWeg(s.id); meld(naamVan(s) + ' is weggehaald'); } else meld('De geheime code klopt niet'); } catch { meld('Weghalen lukte niet, probeer het nog eens'); }
}
function lijst() {
  $('lijst').replaceChildren(...[...alles].reverse().map((s) => {
    const d = document.createElement('div'), im = new Image(), b = document.createElement('button'); im.src = s.beeld; im.alt = ''; b.textContent = 'Haal weg'; b.setAttribute('aria-label', 'Haal de sigil van ' + naamVan(s) + ' weg');
    b.onclick = () => wis(s, (t) => { $('melding').textContent = t; }); d.append(im, naamVan(s), document.createElement('br'), b); return d;
  }));
  $('alles').disabled = !alles.length; $('geluid').textContent = Geluid.aan ? 'Geluid staat aan' : 'Geluid staat uit';
}
function beheer(aan) { if (bezig) return; laatsteDaad = Date.now(); $('beheer').hidden = !aan; $('melding').textContent = ''; if (aan) lijst(); else document.activeElement.blur(); }
$('geheim').onclick = () => beheer(true); $('terug').onclick = () => beheer(false);
$('geluid').onclick = () => { Geluid.aan = !Geluid.aan; lijst(); };
$('test').onclick = async () => { await Geluid.start(); Geluid.verschijn(Math.floor(Math.random() * 7)); };

// ---- alles downloaden als zip
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(bestanden) {
  const delen = [], mid = []; let plek = 0; const T = new TextEncoder();
  for (const { naam, data } of bestanden) {
    const n = T.encode(naam), h = new DataView(new ArrayBuffer(30)), c = crc(data), m = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, n.length, true);
    m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); m.setUint16(6, 20, true); m.setUint16(8, 0x800, true); m.setUint16(14, 33, true); m.setUint32(16, c, true); m.setUint32(20, data.length, true); m.setUint32(24, data.length, true); m.setUint16(28, n.length, true); m.setUint32(42, plek, true);
    delen.push(h.buffer, n, data); mid.push(m.buffer, n); plek += 30 + n.length + data.length;
  }
  const lang = mid.reduce((s, d) => s + d.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, bestanden.length, true); e.setUint16(10, bestanden.length, true); e.setUint32(12, lang, true); e.setUint32(16, plek, true);
  return new Blob([...delen, ...mid, e.buffer], { type: 'application/zip' });
}
async function kaart(s, tx) { // sigil met gloed en naam op de donkere achtergrond
  const c = Beeld.doek(1400, 1600), x = c.getContext('2d'), im = await Beeld.laad(s.beeld); x.drawImage(tx, 260, 0, 945, 1080, 0, 0, 1400, 1600);
  const k = Math.min(1120 / im.width, 1120 / im.height), w = im.width * k, h = im.height * k, l = 700 - w / 2, t = 720 - h / 2; x.shadowColor = 'rgba(255,255,255,.75)';
  for (const b of s.soort === 'foto' ? [30] : [36, 8]) { x.shadowBlur = b; x.drawImage(im, l, t, w, h); }
  x.fillStyle = '#f4f3ee'; x.textAlign = 'center'; x.font = '92px Almendra'; x.shadowBlur = 22; x.fillText(naamVan(s), 700, 1470, 1200);
  return new Promise((ok) => c.toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), 'image/jpeg', 0.92));
}
$('alles').onclick = async () => {
  $('alles').disabled = true;
  try {
    const tx = await Beeld.laad('img/textuur.jpg'), uit = [];
    for (const [i, s] of alles.entries()) {
      $('melding').textContent = `Bezig, ${i + 1} van ${alles.length}`;
      const naam = String(i + 1).padStart(3, '0') + '-' + (naamVan(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/^\.+/, '').trim() || 'sigil');
      uit.push({ naam: naam + '.jpg', data: await kaart(s, tx) });
      const [kopje, b64] = s.beeld.split(','); uit.push({ naam: 'los/' + naam + (kopje.includes('png') ? '.png' : '.jpg'), data: Uint8Array.from(atob(b64), (q) => q.charCodeAt(0)) });
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(zip(uit)); a.download = CONFIG.naam.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $('melding').textContent = 'Staat in je downloads';
  } catch (e) { console.error(e); $('melding').textContent = 'Downloaden lukte niet, probeer het nog eens'; }
  $('alles').disabled = false;
};

for (const s of ['pointerdown', 'wheel', 'keydown']) addEventListener(s, () => { if (!$('beheer').hidden) laatsteDaad = Date.now(); }, { capture: true, passive: true });

// ---- toetsen
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') beheer(false); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || !begonnen) return;
  if (e.key === 'b' || e.key === 'B') { if (open >= 0) sluit(); beheer($('beheer').hidden); e.preventDefault(); return; }
  if (!$('beheer').hidden) { if (e.key === 'Escape') beheer(false); return; }
  if (open >= 0) {
    laatsteDaad = Date.now();
    if (e.key === 'ArrowRight') stap(1); else if (e.key === 'ArrowLeft') stap(-1); else if (e.key === 'Escape' || e.key === 'ArrowUp') sluit();
    else if (e.key === 'Delete' || e.key === 'Backspace') { const s = alles[open]; if (wisVraag === s.id) wis(s, (t) => { $('vraag').textContent = t; }); else { wisVraag = s.id; $('vraag').textContent = 'Nog een keer Delete om deze weg te halen'; } }
    else return; e.preventDefault();
  } else if (!bezig && alles.length && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { toon(e.key === 'ArrowRight' ? 0 : alles.length - 1); e.preventDefault(); }
});

// ---- begin: de klik is nodig voor geluid en volledig scherm
const wakker = () => { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); };
$('open').onclick = async () => {
  begonnen = true; $('poort').hidden = true; Geluid.start().catch(() => {}); wakker(); document.addEventListener('visibilitychange', wakker);
  try { document.documentElement.requestFullscreen?.()?.catch(() => {}); } catch {}
};
$('open').focus();
