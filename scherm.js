const $ = (id) => document.getElementById(id);
const PER = 14, DY = [6, -16, 14, -6, 18, -12, 10], STIL = matchMedia('(prefers-reduced-motion: reduce)').matches;
let alles = [], rij = [], opgloei = [], bezig = null, open = -1, blad = 0, bladTijd = 0, eerste = true, laatsteOk = Date.now(), laatsteDaad = 0, wisVraag = 0, begonnen = false;
const kent = new Set(), weg = new Set();
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- vaste dingen
document.title = CONFIG.naam;
let schaal = 1;
function pas() { schaal = Math.min(innerWidth / 1920, innerHeight / 1080); $('toneel').style.transform = `scale(${schaal}) translate(-50%,-50%)`; }
addEventListener('resize', pas); pas();
$('poortnaam').textContent = CONFIG.naam; document.fonts.load('40px Jacquard').finally(() => { const w = $('poortnaam').offsetWidth; if (w > 1700) $('poortnaam').style.fontSize = Math.floor(210 * 1700 / w) + 'px'; });
{
  const adres = new URL('.', location.href).href, q = qrcode(0, 'M'); q.addData(adres); q.make();
  $('adres').textContent = adres.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const n = q.getModuleCount(), x = $('qr').getContext('2d'), m = 600 / (n + 6); x.fillStyle = '#f4f3ee'; x.fillRect(0, 0, 600, 600); x.fillStyle = '#050505';
  for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) if (q.isDark(y, k)) x.fillRect(Math.floor((k + 3) * m), Math.floor((y + 3) * m), Math.ceil(m), Math.ceil(m));
}

// ---- de muur
const naamVan = (s) => s.naam || 'Anoniem';
function beeldVan(s) {
  const im = () => { const i = new Image(); i.src = s.beeld; i.alt = ''; return i; }; if (s.soort === 'foto') { const i = im(); i.className = 'fo'; return i; }
  const z = document.createElement('span'); z.className = 'zg'; z.append(im(), im()); return z;
}
function maakEl(s) {
  const el = document.createElement('button'), v = document.createElement('span'), b = document.createElement('b');
  el.className = 's uit'; v.className = 'v'; b.className = 't'; b.textContent = naamVan(s); el.setAttribute('aria-label', 'Sigil van ' + naamVan(s) + ', open op volledig scherm');
  v.append(beeldVan(s)); el.style.setProperty('--tik', -(s.id % 7) / 7 + 's'); el.append(v, b);
  el.onclick = () => { if (!bezig) toon(alles.indexOf(s)); };
  $('muur').append(el); s.el = el;
}
const bladen = () => Math.max(1, Math.ceil(alles.length / PER));
function schik() {
  const n = alles.length, B = bladen(); blad = Math.min(blad, B - 1);
  alles.forEach((s, i) => {
    const p = Math.min(B - 1, Math.floor(i * B / n)), van = Math.ceil(p * n / B), m = Math.ceil((p + 1) * n / B) - van, j = i - van;
    const rijen = m <= 5 ? 1 : 2, per = Math.ceil(m / rijen), r = Math.floor(j / per), len = Math.min(per, m - r * per), cw = Math.min(1740 / per, 420), ch = 770 / rijen;
    const z = Math.round(Math.min(cw * 0.8, ch - 92)), groot = s === bezig; s.blad = p;
    const x = groot ? 630 : 960 - len * cw / 2 + (j % per) * cw + (cw - z) / 2, y = groot ? 70 : 64 + r * ch + DY[j % 7] + (rijen === 1 ? (ch - z - 60) / 2 : 0);
    Object.assign(s.el.style, { left: x + 'px', top: y + 'px', width: (groot ? 660 : z) + 'px' });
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
  s.el.classList.remove('stil'); const r = document.createElement('div'); r.className = 'ring'; r.style.cssText = 'left:630px;top:70px'; $('toneel').append(r); setTimeout(() => r.remove(), 1600); ruk();
  await wacht(snel ? 1500 : 3200);
  v.classList.remove('nieuw'); s.el.classList.remove('groot'); s.el.getBoundingClientRect(); bezig = null; schik();
  await wacht(snel ? 300 : 1500);
}
(async () => { for (;;) { if (begonnen && rij.length && open < 0 && $('menu').hidden) { const s = rij.shift(); if (!weg.has(s.id)) await binnenkomst(s); }
  else if (begonnen && opgloei.length && $('menu').hidden) await laatOpgloeien(opgloei.shift()); else await wacht(200); } })();
function ruk() { const b = $('beeld'); b.classList.remove('ruk'); b.offsetWidth; b.classList.add('ruk'); setTimeout(() => b.classList.remove('ruk'), 500); }
// De maker tikt op de telefoon op 'Laat hem opgloeien'
async function laatOpgloeien(s) {
  if (!alles.includes(s)) return; let el = s.el;
  if (open >= 0) { if (alles[open] !== s) return; el = $('volbeeld').firstChild; } else if (s.blad !== blad) { blad = s.blad; schik(); await wacht(1000); }
  bladTijd = Date.now(); Geluid.gloei(s.id); if (open >= 0) { const v = el.querySelector('.v'); v.style.animation = 'puls 2.4s ease-in-out'; await wacht(2400); v.style.animation = ''; return; }
  el.classList.add('puls'); const r = document.createElement('div'), z = parseFloat(el.style.width); r.className = 'ring'; Object.assign(r.style, { left: el.style.left, top: el.style.top, width: z + 'px', height: z + 'px' }); $('toneel').append(r); setTimeout(() => r.remove(), 1600);
  await wacht(2400); el.classList.remove('puls');
}

// ---- ophalen
async function haal() {
  const l = await Winkel.lijst(), nu = new Set(l.map((s) => s.id)); laatsteOk = Date.now();
  for (const s of [...alles, ...rij]) if (!nu.has(s.id)) haalWeg(s.id);
  for (const n of l) { const s = alles.find((x) => x.id === n.id) || rij.find((x) => x.id === n.id); if (s && n.g > (s.g || 0)) { s.g = n.g; if (alles.includes(s) && !opgloei.includes(s) && opgloei.length < 12) opgloei.push(s); } }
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
  schik(); if (!$('menu').hidden) lijst();
}
setInterval(() => {
  if (!bezig && open < 0 && bladen() > 1 && Date.now() - bladTijd > 14000) { blad = (blad + 1) % bladen(); bladTijd = Date.now(); schik(); }
  if (!$('menu').hidden && rij.length && Date.now() - laatsteDaad > 60000) beheer(false); // beheer vergeten te sluiten
  if (open >= 0 && Date.now() - laatsteDaad > (rij.length ? 15000 : 90000)) sluit(); // vergeten open te laten: dan weer ruimte voor nieuwe sigils
}, 500);

// ---- fullscreen
function toon(i) {
  open = i; laatsteDaad = Date.now(); wisVraag = 0; $('vraag').textContent = ''; const s = alles[i]; $('vol').hidden = false; $('pos').textContent = i + 1 + ' van ' + alles.length;
  const d = document.createElement('div'), v = document.createElement('div'), b = document.createElement('b'), z = beeldVan(s); d.className = 'in'; v.className = 'v'; b.className = 't'; b.textContent = naamVan(s);
  v.append(z); d.setAttribute('aria-label', 'Sigil van ' + naamVan(s)); d.append(v, b); d.onclick = sluit; $('volbeeld').replaceChildren(d); dicht();
}
const dicht = () => $('toneel').classList.toggle('dicht', open >= 0 || !$('menu').hidden || !$('poort').hidden);
const stap = (d) => toon((open + d + alles.length) % alles.length);
function sluit() { open = -1; $('vol').hidden = true; dicht(); if (alles.length) { bladTijd = Date.now(); schik(); } }
$('vorige').onclick = () => stap(-1); $('volgende').onclick = () => stap(1); $('sluit').onclick = sluit;

// ---- menu
// Weghalen mag alleen op de laptop die één keer via de eigen link (scherm.html#...) is geopend. Die onthoudt het.
let code = ''; try { code = localStorage.getItem('sigil-code') || ''; } catch {}
if (location.hash.length > 5) { code = decodeURIComponent(location.hash.slice(1)); try { localStorage.setItem('sigil-code', code); } catch {} history.replaceState(null, '', location.pathname + location.search); }
const magWeg = () => !Winkel.echt || !!code, KEUS = { geluid: true, volume: 100, bos: true, crt: true, qr: true };
try { Object.assign(KEUS, JSON.parse(localStorage.getItem('sigil-keus') || '{}')); } catch {}
function pasKeus() {
  Geluid.aan = KEUS.geluid; Geluid.volume = Math.pow(KEUS.volume / 100, 1.6); Achtergrond.aan = KEUS.bos; $('crt').hidden = !KEUS.crt; $('scan').hidden = !KEUS.qr; $('m-volume').value = KEUS.volume;
  $('m-geluid').textContent = 'Geluid staat ' + (KEUS.geluid ? 'aan' : 'uit'); $('m-bos').textContent = 'Achtergrond ' + (KEUS.bos ? 'beweegt' : 'staat stil'); $('m-crt').textContent = 'Beeldbuis staat ' + (KEUS.crt ? 'aan' : 'uit'); $('m-qr').textContent = 'QR-code is ' + (KEUS.qr ? 'zichtbaar' : 'verborgen');
  try { localStorage.setItem('sigil-keus', JSON.stringify(KEUS)); } catch {}
}
for (const [k, n] of [['geluid', 'm-geluid'], ['bos', 'm-bos'], ['crt', 'm-crt'], ['qr', 'm-qr']]) $(n).onclick = () => { KEUS[k] = !KEUS[k]; pasKeus(); };
$('m-volume').oninput = () => { KEUS.volume = +$('m-volume').value; pasKeus(); };
async function wis(s, meld) {
  if (!magWeg()) return meld('Open het scherm eerst één keer via je eigen link, dan kan weghalen');
  try { if (await Winkel.weg(s.id, code)) { haalWeg(s.id); meld(naamVan(s) + ' is weggehaald'); } else meld('Je eigen link klopt niet meer'); } catch { meld('Weghalen lukte niet, probeer het nog eens'); }
}
const meldt = (t) => { $('melding').textContent = t; };
function lijst() {
  const kop = document.createElement('p'); kop.textContent = !alles.length ? 'Nog geen sigils.' : magWeg() ? '' : 'Weghalen kan op de laptop die via je eigen link is geopend.'; kop.hidden = !kop.textContent;
  $('lijst').replaceChildren(kop, ...[...alles].reverse().map((s) => {
    const d = document.createElement('div'), im = new Image(); im.src = s.beeld; im.alt = ''; d.append(im, naamVan(s)); if (!magWeg()) return d;
    const b = document.createElement('button'); b.textContent = 'Haal weg'; b.setAttribute('aria-label', 'Haal de sigil van ' + naamVan(s) + ' weg'); b.onclick = () => { if (b.dataset.zeker) return wis(s, meldt); b.dataset.zeker = 1; b.textContent = 'Zeker weten?'; setTimeout(() => { delete b.dataset.zeker; b.textContent = 'Haal weg'; }, 4000); }; d.append(document.createElement('br'), b); return d;
  }));
  $('m-alles').disabled = $('m-poster').disabled = !alles.length;
}
function beheer(aan) { laatsteDaad = Date.now(); $('menu').hidden = !aan; meldt(''); dicht(); if (aan) { lijst(); $('m-terug').focus({ preventScroll: true }); } else document.activeElement.blur(); }
$('geheim').onclick = () => beheer(true); $('m-terug').onclick = () => beheer(false);
$('m-test').onclick = async () => { await Geluid.start(); Geluid.verschijn(Math.floor(Math.random() * 7)); };
$('m-vol').onclick = volledig; pasKeus();

// ---- volledig scherm. Chrome geeft Esc met een toetsenslot door aan het menu; in andere browsers sluit Esc
// het volledige scherm zelf, en dan openen we het menu op dat moment.
let zelfUit = false, laatsteEsc = 0;
async function volledig() {
  try {
    if (document.fullscreenElement) { zelfUit = true; await document.exitFullscreen(); }
    else { await document.documentElement.requestFullscreen(); await navigator.keyboard?.lock?.(['Escape']); }
  } catch (e) { console.warn(e); }
}
document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) return; navigator.keyboard?.unlock?.(); if (zelfUit) zelfUit = false; else esc(); });
function esc() { const nu = Date.now(); if (nu - laatsteEsc < 700 || !begonnen) { laatsteEsc = nu; return; } laatsteEsc = nu; if (open >= 0) sluit(); else beheer($('menu').hidden); }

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
const bytes = async (b) => new Uint8Array(await b.arrayBuffer()), bestand = CONFIG.naam.toLowerCase().replace(/[^a-z0-9]+/g, '-');
function geef(b, naam) { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = naam; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
$('m-poster').onclick = async () => {
  $('m-poster').disabled = true; meldt('Poster wordt gemaakt...');
  try { geef(await Beeld.poster(alles, await Beeld.laad('img/textuur.jpg'), CONFIG.naam), bestand + '-poster.jpg'); meldt('Poster staat in je downloads'); } catch (e) { console.error(e); meldt('De poster lukte niet, probeer het nog eens'); }
  $('m-poster').disabled = false;
};
$('m-alles').onclick = async () => {
  $('m-alles').disabled = true;
  try {
    const tx = await Beeld.laad('img/textuur.jpg'), uit = [];
    for (const [i, s] of alles.entries()) {
      $('melding').textContent = `Bezig, ${i + 1} van ${alles.length}`;
      const naam = String(i + 1).padStart(3, '0') + '-' + (naamVan(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/^\.+/, '').trim() || 'sigil');
      uit.push({ naam: naam + '.jpg', data: await bytes(await Beeld.kaart(s, tx, CONFIG.naam)) });
      const [kopje, b64] = s.beeld.split(','); uit.push({ naam: 'los/' + naam + (kopje.includes('png') ? '.png' : '.jpg'), data: Uint8Array.from(atob(b64), (q) => q.charCodeAt(0)) });
    }
    geef(zip(uit), bestand + '.zip');
    $('melding').textContent = 'Staat in je downloads';
  } catch (e) { console.error(e); $('melding').textContent = 'Downloaden lukte niet, probeer het nog eens'; }
  $('m-alles').disabled = false;
};

for (const s of ['pointerdown', 'wheel', 'keydown']) addEventListener(s, () => { if (!$('menu').hidden) laatsteDaad = Date.now(); }, { capture: true, passive: true });

// ---- toetsen
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.preventDefault(); if (e.repeat) laatsteEsc = Date.now(); else esc(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat && e.key === 'f') return;
  if (e.key === 'f' || e.key === 'F') { volledig(); e.preventDefault(); return; }
  if (!begonnen) return;
  if (e.key === 'm' || e.key === 'M') { KEUS.geluid = !KEUS.geluid; pasKeus(); return; }
  if (!$('menu').hidden) return;
  if (open >= 0) {
    laatsteDaad = Date.now();
    if (e.key === 'ArrowRight') stap(1); else if (e.key === 'ArrowLeft') stap(-1); else if (e.key === 'ArrowUp') sluit();
    else if (e.key === 'Delete' || e.key === 'Backspace') { const s = alles[open]; if (wisVraag === s.id) wis(s, (t) => { $('vraag').textContent = t; }); else { wisVraag = s.id; $('vraag').textContent = 'Nog een keer Delete om deze weg te halen'; } }
    else return; e.preventDefault();
  } else if (!bezig && alles.length && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { toon(e.key === 'ArrowRight' ? 0 : alles.length - 1); e.preventDefault(); }
});

// ---- begin: de klik is nodig voor geluid en volledig scherm
const wakker = () => { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); };
$('open').onclick = async () => {
  begonnen = true; $('poort').hidden = true; dicht(); Geluid.start().catch(() => {}); wakker(); document.addEventListener('visibilitychange', wakker);
  if (!document.fullscreenElement) volledig();
};
$('open').focus();
