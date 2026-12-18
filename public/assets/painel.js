// Painel do site (/painel): lê /api/visitas e monta os números, o gráfico e as listas.
(function () {
  var bloco = document.querySelector('[data-visitas]');
  if (!bloco) return;
  var aviso = bloco.querySelector('[data-visitas-aviso]');
  var conteudo = bloco.querySelector('[data-visitas-conteudo]');
  var fmt = new Intl.NumberFormat('pt-BR');
  var fmt1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
  var nomesPagina = { '/': 'Página inicial', '/privacidade': 'Privacidade', '/cookies': 'Cookies', '/painel': 'Painel' };
  var nomesAparelho = { desktop: 'Computador', mobile: 'Celular', tablet: 'Tablet' };
  var SVG = 'http://www.w3.org/2000/svg';
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  function q(nome) { return bloco.querySelector('[data-v="' + nome + '"]'); }
  function dm(iso) { var p = iso.split('-'); return p[2] + '/' + p[1]; }
  function el(tag, attrs, pai) {
    var e = document.createElementNS(SVG, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (pai) pai.appendChild(e);
    return e;
  }
  function avisar(texto) { aviso.textContent = texto; aviso.hidden = false; }

  function origem(nome) {
    if (!nome) return 'Direto ou WhatsApp';
    var n = nome.replace(/^(www|l|lm|m)\./, '');
    if (/google\./.test(n)) return 'Google';
    if (/instagram\.com/.test(n)) return 'Instagram';
    if (/facebook\.com/.test(n)) return 'Facebook';
    if (/infotecfibra\.com\.br/.test(n)) return 'O próprio site';
    return n;
  }

  function lista(alvo, itens, nomear) {
    alvo.textContent = '';
    var soma = {}, ordem = [], total = 0;
    itens.forEach(function (i) {
      var nome = nomear(i.nome);
      if (!(nome in soma)) { soma[nome] = 0; ordem.push(nome); }
      soma[nome] += i.visitantes;
      total += i.visitantes;
    });
    ordem.sort(function (a, b) { return soma[b] - soma[a]; });
    if (!total) {
      var vazio = document.createElement('li');
      vazio.className = 'pn-vazio';
      vazio.textContent = 'Ainda sem visitas neste período.';
      alvo.appendChild(vazio);
      return;
    }
    ordem.forEach(function (nome) {
      var pct = soma[nome] / total * 100;
      var li = document.createElement('li');
      var rot = document.createElement('span');
      rot.className = 'pn-lista-nome';
      rot.textContent = nome;
      var val = document.createElement('span');
      val.className = 'pn-lista-val';
      val.innerHTML = '<b></b><small></small>';
      val.firstChild.textContent = fmt.format(soma[nome]);
      val.lastChild.textContent = Math.round(pct) + '%';
      var barra = document.createElement('span');
      barra.className = 'pn-lista-barra';
      var fill = document.createElement('i');
      fill.style.width = Math.max(3, pct) + '%';
      barra.appendChild(fill);
      li.append(rot, val, barra);
      alvo.appendChild(li);
    });
  }

  function grafico(alvo, dias) {
    alvo.textContent = '';
    var W = 760, H = 240, pe = 28, topo = 14, esq = 8, dir = 8;
    var max = dias.reduce(function (m, d) { return Math.max(m, d.visitantes); }, 0);
    var teto = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
    var n = Math.max(dias.length - 1, 1);
    var x = function (i) { return esq + i * (W - esq - dir) / n; };
    var y = function (v) { return topo + (1 - v / teto) * (H - topo - pe); };

    var plot = document.createElement('div');
    plot.className = 'pn-plot';
    alvo.appendChild(plot);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', class: 'pn-svg' }, plot);
    var defs = el('defs', {}, svg);
    var grad = el('linearGradient', { id: 'pnArea', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0', 'stop-color': '#3378cc', 'stop-opacity': '.3' }, grad);
    el('stop', { offset: '1', 'stop-color': '#3378cc', 'stop-opacity': '0' }, grad);
    var gl = el('linearGradient', { id: 'pnLinha', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    el('stop', { offset: '0', 'stop-color': '#2a62b8' }, gl);
    el('stop', { offset: '1', 'stop-color': '#3f8ae0' }, gl);

    for (var g = 0; g <= 4; g++) {
      var gy = y(teto * g / 4);
      el('line', { x1: esq, x2: W - dir, y1: gy, y2: gy, class: 'pn-grade-linha' }, svg);
    }

    if (dias.length) {
      var pts = dias.map(function (d, i) { return [x(i), y(d.visitantes)]; });
      var linha = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L');
      el('path', { d: linha + ' L' + x(dias.length - 1) + ' ' + y(0) + ' L' + x(0) + ' ' + y(0) + 'Z', fill: 'url(#pnArea)' }, svg);
      el('path', { d: linha, class: 'pn-linha', stroke: 'url(#pnLinha)' }, svg);
    }

    var guia = el('line', { y1: topo, y2: H - pe, class: 'pn-guia-linha' }, svg);

    var ponto = document.createElement('span');
    ponto.className = 'pn-ponto-g';
    var dica = document.createElement('div');
    dica.className = 'pn-dica';
    var eixo = document.createElement('div');
    eixo.className = 'pn-eixo';
    var escala = document.createElement('div');
    escala.className = 'pn-escala';
    [teto, teto / 2, 0].forEach(function (v) { var s = document.createElement('span'); s.textContent = fmt.format(v); escala.appendChild(s); });
    if (dias.length) {
      [0, Math.floor((dias.length - 1) / 2), dias.length - 1].forEach(function (i) {
        var s = document.createElement('span'); s.textContent = dm(dias[i].dia); eixo.appendChild(s);
      });
    }
    plot.append(ponto, dica);
    alvo.append(escala, eixo);

    function mostrar(i) {
      var d = dias[i];
      var px = x(i) / W * 100, py = y(d.visitantes) / H * 100;
      guia.setAttribute('x1', x(i)); guia.setAttribute('x2', x(i));
      alvo.classList.add('ativo');
      ponto.style.left = px + '%'; ponto.style.top = py + '%';
      dica.style.left = Math.min(Math.max(px, 12), 88) + '%';
      dica.innerHTML = '<small></small><b></b><span></span>';
      dica.children[0].textContent = dm(d.dia);
      dica.children[1].textContent = fmt.format(d.visitantes) + (d.visitantes === 1 ? ' pessoa' : ' pessoas');
      dica.children[2].textContent = fmt.format(d.paginas) + (d.paginas === 1 ? ' página vista' : ' páginas vistas');
    }
    function mover(ev) {
      if (!dias.length) return;
      var r = svg.getBoundingClientRect();
      var rel = (ev.clientX - r.left) / r.width * W;
      var i = Math.round((rel - esq) / ((W - esq - dir) / n));
      mostrar(Math.min(Math.max(i, 0), dias.length - 1));
    }
    alvo.addEventListener('pointermove', mover);
    alvo.addEventListener('pointerdown', mover);
    alvo.addEventListener('pointerleave', function () { alvo.classList.remove('ativo'); });
  }

  // Aba ativa conforme a rolagem
  var abas = document.querySelectorAll('.pn-abas a');
  if ('IntersectionObserver' in window && abas.length) {
    var obs = new IntersectionObserver(function (ents) {
      ents.forEach(function (e) {
        if (!e.isIntersecting) return;
        abas.forEach(function (a) { a.classList.toggle('ativo', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.pn-secao[id]').forEach(function (s) { obs.observe(s); });
  }

  grafico(q('porDia'), []);
  lista(q('maisVistas'), [], String);
  lista(q('origens'), [], String);
  lista(q('aparelhos'), [], String);

  fetch('/api/visitas', { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (d.entrar) { location.reload(); return; }
      if (!d.configurado) return avisar('A contagem de visitas ainda está sendo ligada. Em breve os números aparecem aqui.');
      if (d.erro) return avisar('Não foi possível carregar as visitas agora. Tente de novo mais tarde.');
      var dias = d.porDia || [];
      q('visitantes').textContent = fmt.format(d.visitantes);
      q('paginas').textContent = fmt.format(d.paginas);
      q('porPessoa').textContent = d.visitantes ? fmt1.format(d.paginas / d.visitantes) : '0';
      var melhor = dias.reduce(function (m, x) { return !m || x.visitantes > m.visitantes ? x : m; }, null);
      q('melhorDia').textContent = melhor && melhor.visitantes ? dm(melhor.dia) : 'Nenhum';
      var periodo = document.querySelector('[data-periodo]');
      if (periodo && d.desde && d.ate) periodo.textContent = 'Últimos 28 dias, de ' + dm(d.desde) + ' a ' + dm(d.ate);
      grafico(q('porDia'), dias);
      lista(q('maisVistas'), d.maisVistas || [], function (n) { return nomesPagina[n] || n; });
      lista(q('origens'), d.origens || [], origem);
      lista(q('aparelhos'), d.aparelhos || [], function (n) { return nomesAparelho[n] || n || 'Outro'; });
      aviso.hidden = true;
      if (!d.visitantes) avisar('A contagem começou em 18/12. As primeiras visitas aparecem aqui em até 1 hora.');
    })
    .catch(function () { avisar('Não foi possível carregar as visitas agora. Tente de novo mais tarde.'); });
})();
