'use strict';

function nav(base = '') {
  return `
    <aside class="demo-switch" aria-label="Navegação entre ambientes da demonstração">
      <strong>NUTRICOMP · Demonstração integrada</strong>
      <nav aria-label="Ambientes">
        <a href="${base}index.html">Vitrine</a>
        <a href="${base}gestao/index.html">Gestão e Logística</a>
        <a href="${base}cozinha/index.html">Cozinha</a>
        <a href="${base}pedido/acompanhar/index.html">Acompanhar pedido</a>
      </nav>
      <small>Simulação local · dados fictícios · sem backend de produção</small>
    </aside>
  `;
}

function message(text) {
  const el = document.getElementById('feedback');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  el.focus();
}

function copyText(text, okLabel) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      () => message(okLabel),
      () => message('Copie manualmente o conteúdo exibido na caixa.')
    );
  } else {
    message('Copie manualmente o conteúdo exibido na caixa.');
  }
}
