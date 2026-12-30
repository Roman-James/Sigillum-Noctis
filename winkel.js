// Brengt sigils van de telefoons naar het scherm. Zonder Supabase-gegevens werkt alles in de proefstand:
// dan delen alleen tabbladen in dezelfde browser hun sigils.
const Winkel = (() => {
  const echt = !!(CONFIG.url && CONFIG.key);
  async function rpc(naam, data, tijd = 15000) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), tijd);
    try {
      const r = await fetch(CONFIG.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + naam, {
        method: 'POST', headers: { apikey: CONFIG.key, 'content-type': 'application/json' },
        body: JSON.stringify(data || {}), signal: stop.signal, cache: 'no-store',
      });
      if (!r.ok) { const f = new Error((await r.json().catch(() => ({}))).message || 'fout ' + r.status); f.status = r.status; throw f; }
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const lees = () => { try { return JSON.parse(localStorage.getItem('sigil-proef') || '[]'); } catch { return []; } };
  const proef = {
    async stuur(s) {
      const a = lees(); if (a.some((x) => x.sleutel === s.sleutel)) return a.find((x) => x.sleutel === s.sleutel).id;
      const id = a.reduce((m, x) => Math.max(m, x.id), 0) + 1;
      localStorage.setItem('sigil-proef', JSON.stringify([...a, { id, ...s }])); return id;
    },
    async lijst() { return lees().map(({ id, naam, soort, g }) => ({ id, naam, soort, g: g || 0 })); },
    async beeld(id) { return (lees().find((x) => x.id === id) || {}).beeld || null; },
    async weg(id) { localStorage.setItem('sigil-proef', JSON.stringify(lees().filter((x) => x.id !== id))); return true; },
  };
  proef.gloei = async (sleutel) => { localStorage.setItem('sigil-proef', JSON.stringify(lees().map((x) => x.sleutel === sleutel ? { ...x, g: (x.g || 0) + 1 } : x))); return true; };
  const net = {
    gloei: (sleutel) => rpc('sigil_gloei', { p_sleutel: sleutel }),
    stuur: (s) => rpc('sigil_stuur', { p_naam: s.naam, p_soort: s.soort, p_beeld: s.beeld, p_sleutel: s.sleutel }, 45000),
    lijst: () => rpc('sigil_lijst'),
    beeld: (id) => rpc('sigil_beeld', { p_id: id }, 30000),
    weg: (id, geheim) => rpc('sigil_weg', { p_id: id, p_geheim: geheim }),
  };
  return { echt, ...(echt ? net : proef) };
})();
