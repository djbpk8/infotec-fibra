// /painel: mostra a tela de senha ou o painel, conforme o cookie de sessão.
const fs = require('fs');
const path = require('path');
const { logado, senhaCerta, cookieEntrada, cookieSaida } = require('./_sessao');

const painel = fs.readFileSync(path.join(__dirname, '_painel.html'), 'utf8');
const versaoPainel = (painel.match(/painel\.css\?v=(\d+)/) || [])[1] || '1';

const FONTES = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap';

function telaSenha({ erro = false, semSenha = false } = {}) {
  const aviso = semSenha
    ? '<p class="en-erro" role="alert">O acesso ao painel ainda não foi configurado.</p>'
    : erro ? '<p class="en-erro" role="alert">Senha incorreta. Confira e tente de novo.</p>' : '';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Entrar no painel | Infotec Fibra Óptica</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#0f1624">
  <link rel="icon" href="/favicon.ico">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTES}">
  <link rel="stylesheet" href="/assets/painel.css?v=${versaoPainel}">
</head>
<body class="app-entrar${erro || semSenha ? ' com-erro' : ''}">
<div class="en-fundo" aria-hidden="true"><span></span><span></span><span></span></div>
<a class="en-voltar" href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 5l-7 7 7 7"/></svg>Voltar ao site</a>
<main class="en-centro">
  <form class="en-caixa" method="post" action="/painel">
    <img class="en-logo" src="/assets/logo-6c9c53ce.webp" alt="Infotec Fibra Óptica" width="240" height="142">
    <span class="en-cadeado" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.4"/></svg></span>
    <h1>Painel do site</h1>
    <p class="en-texto">Visitas e números do Google em um só lugar. Digite a senha para entrar.</p>
    ${aviso}
    <label class="en-campo">
      <span>Senha</span>
      <span class="en-input">
        <input id="senha" name="senha" type="password" autocomplete="current-password" placeholder="Sua senha" required autofocus>
        <button type="button" class="en-olho" data-olho aria-label="Mostrar senha" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/></svg></button>
      </span>
    </label>
    <button class="en-botao" type="submit">Entrar<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    <p class="en-rodape">Área restrita da Infotec Fibra Óptica</p>
  </form>
</main>
<a class="en-dev" href="https://innetworks.com.br" target="_blank" rel="noopener"><span>Desenvolvido por</span><img src="/assets/in-networks-logo-branca-d46b8f4b.png" alt="IN Networks" width="347" height="72"></a>
<script src="/assets/painel-entrar.js?v=${versaoPainel}" defer></script>
</body>
</html>`;
}

function lerCorpo(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') return Promise.resolve(Object.fromEntries(new URLSearchParams(req.body)));
  return new Promise((ok) => {
    let dados = '';
    req.on('data', (c) => { dados += c; if (dados.length > 4096) req.destroy(); });
    req.on('end', () => ok(Object.fromEntries(new URLSearchParams(dados))));
    req.on('error', () => ok({}));
  });
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const semSenha = !process.env.PAINEL_SENHA;

  if (req.method === 'POST') {
    const corpo = await lerCorpo(req);
    if (senhaCerta(corpo.senha)) {
      res.setHeader('Set-Cookie', cookieEntrada());
      res.statusCode = 303;
      res.setHeader('Location', '/painel');
      res.end();
      return;
    }
    await new Promise((r) => setTimeout(r, 1200));
    res.statusCode = 401;
    res.end(telaSenha({ erro: !semSenha, semSenha }));
    return;
  }

  const url = new URL(req.url, 'https://infotecfibra.com.br');
  if (url.searchParams.has('sair')) {
    res.setHeader('Set-Cookie', cookieSaida());
    res.statusCode = 303;
    res.setHeader('Location', '/painel');
    res.end();
    return;
  }

  if (logado(req)) {
    res.statusCode = 200;
    res.end(painel);
    return;
  }
  res.statusCode = 200;
  res.end(telaSenha({ semSenha }));
};
