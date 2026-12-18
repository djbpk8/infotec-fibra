// Visitas do site para o /painel, a partir do Vercel Web Analytics.
// A chave fica só na variável VERCEL_ANALYTICS_TOKEN do projeto; a página recebe apenas os totais.
const API = 'https://api.vercel.com/v1/query/web-analytics/visits';
const PROJETO = 'infotec-fibra';
const TIME = 'in-networks';
const DIAS = 28;
const { logado } = require('./_sessao');

const dia = (d) => d.toISOString().slice(0, 10);

async function consulta(tipo, params, token) {
  const url = new URL(`${API}/${tipo}`);
  url.searchParams.set('projectId', PROJETO);
  url.searchParams.set('slug', TIME);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`${tipo} ${r.status}`);
  return (await r.json()).data;
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (!logado(req)) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(401).send(JSON.stringify({ entrar: true }));
    return;
  }
  const token = process.env.VERCEL_ANALYTICS_TOKEN;
  if (!token) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(JSON.stringify({ configurado: false }));
    return;
  }

  const ate = new Date();
  const desde = new Date(ate.getTime() - (DIAS - 1) * 864e5);
  const periodo = { since: dia(desde), until: dia(ate) };

  try {
    const [total, porDia, paginas, origens, aparelhos] = await Promise.all([
      consulta('count', periodo, token),
      consulta('aggregate', { ...periodo, by: 'day', limit: '100' }, token),
      consulta('aggregate', { ...periodo, by: 'requestPath', limit: '5' }, token),
      consulta('aggregate', { ...periodo, by: 'referrerHostname', limit: '5' }, token),
      consulta('aggregate', { ...periodo, by: 'deviceType', limit: '5' }, token),
    ]);
    const lista = (dados, chave) => (Array.isArray(dados) ? dados : []).map((l) => ({
      nome: l[chave] || '', visitantes: l.visitors || 0, paginas: l.pageviews || 0,
    }));
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.status(200).send(JSON.stringify({
      configurado: true,
      desde: periodo.since,
      ate: periodo.until,
      visitantes: (total && total.visitors) || 0,
      paginas: (total && total.pageviews) || 0,
      porDia: (() => {
        const mapa = {};
        (Array.isArray(porDia) ? porDia : []).forEach((l) => { mapa[String(l.timestamp || '').slice(0, 10)] = l; });
        return Array.from({ length: DIAS }, (_, i) => {
          const d = dia(new Date(desde.getTime() + i * 864e5));
          const l = mapa[d] || {};
          return { dia: d, visitantes: l.visitors || 0, paginas: l.pageviews || 0 };
        });
      })(),
      maisVistas: lista(paginas, 'requestPath'),
      origens: lista(origens, 'referrerHostname'),
      aparelhos: lista(aparelhos, 'deviceType'),
    }));
  } catch (e) {
    console.error('visitas', e.message);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(JSON.stringify({ configurado: true, erro: true }));
  }
};
