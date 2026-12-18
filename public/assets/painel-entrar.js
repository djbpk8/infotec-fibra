// Tela de senha do /painel: mostrar ou esconder a senha e estado de envio.
(function () {
  var olho = document.querySelector('[data-olho]');
  var campo = document.getElementById('senha');
  var form = document.querySelector('.en-caixa');
  if (olho && campo) {
    olho.addEventListener('click', function () {
      var mostrar = campo.type === 'password';
      campo.type = mostrar ? 'text' : 'password';
      olho.setAttribute('aria-pressed', String(mostrar));
      olho.setAttribute('aria-label', mostrar ? 'Esconder senha' : 'Mostrar senha');
      campo.focus();
    });
  }
  if (form) form.addEventListener('submit', function () { form.classList.add('enviando'); });
})();
