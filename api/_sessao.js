// Sessão do /painel: um cookie assinado com a senha de administrador (variável PAINEL_SENHA).
// Trocar a senha no Vercel desconecta todo mundo.
const crypto = require('crypto');

const COOKIE = 'painel_infotec';
const DIAS = 90;

function assinatura(senha) {
  return crypto.createHmac('sha256', senha).update('infotec-painel-v1').digest('hex');
}

function iguais(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function lerCookie(req) {
  const linha = req.headers.cookie || '';
  for (const parte of linha.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return '';
}

function logado(req) {
  const senha = process.env.PAINEL_SENHA;
  if (!senha) return false;
  const valor = lerCookie(req);
  return !!valor && iguais(valor, assinatura(senha));
}

function senhaCerta(tentativa) {
  const senha = process.env.PAINEL_SENHA;
  if (!senha || !tentativa) return false;
  return iguais(assinatura(String(tentativa)), assinatura(senha));
}

function cookieEntrada() {
  return `${COOKIE}=${assinatura(process.env.PAINEL_SENHA)}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax`;
}

function cookieSaida() {
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

module.exports = { logado, senhaCerta, cookieEntrada, cookieSaida };
