// Tela inicial do demo: escolher com qual pessoa da equipe entrar.
import { tabelas, entrarComo, usuarioAtual, recomecar } from './supabase-mock.js';

const PERFIS = [
  // id, papel mostrado, página, o que vê
  ['rafael', 'Dono', 'garcom.html', 'Vê tudo: comandas, tela do bar, gestão, estoque e relatórios.'],
  ['ana', 'Garçom', 'garcom.html', 'Abre mesa, lança pedido e fecha a conta.'],
  ['diego', 'Bartender', 'bar.html', 'Tela do bar: cada pedido chega como um card.'],
  ['elisa', 'Caixa', 'garcom.html', 'Como o garçom, e também cancela item em preparo.'],
];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iniciais = (nome) => nome.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const seta = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

function render() {
  const pessoas = tabelas().perfis;
  const atual = usuarioAtual();
  document.getElementById('perfis').innerHTML = PERFIS.map(([id, papel, , txt]) => {
    const p = pessoas.find((x) => x.id === id);
    return `<button class="perfil ${id === 'rafael' ? 'dono' : ''}" data-id="${id}">
      <span class="avatar">${esc(iniciais(p.nome))}</span>
      <span class="txt"><b>${esc(p.nome)} <span class="badge ${id === 'rafael' ? 'accent' : ''}">${papel}</span>
        ${id === atual ? '<span class="badge ok">você agora</span>' : ''}</b><span>${txt}</span></span>${seta}</button>`;
  }).join('');
  document.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
    entrarComo(b.dataset.id);
    // perfil também na URL: se o navegador bloquear o armazenamento, a próxima tela ainda sabe quem é
    location.href = `${PERFIS.find(([id]) => id === b.dataset.id)[2]}?perfil=${b.dataset.id}`;
  }));
}

document.getElementById('recomecar').addEventListener('click', (e) => {
  const b = e.currentTarget;
  recomecar();
  b.textContent = 'Dados novos gerados';
  setTimeout(() => { b.textContent = 'Recomeçar dados'; }, 2000);
  render();
});

render();
