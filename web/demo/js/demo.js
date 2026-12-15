// Faixa do modo demonstração (topo de todas as telas):
// quem você é, trocar perfil, simular pedido (na tela do bar) e recomeçar os dados.
import { tabelas, usuarioAtual, recomecar } from './supabase-mock.js';
import { transacao } from './banco.js';
import { simularPedido } from './regras.js';
import { ico, esc, confirmar, toast, ativarSom, NOMES_PAPEL } from '../../js/core.js';

const eu = tabelas().perfis.find((p) => p.id === usuarioAtual());
const naTelaDoBar = /bar\.html$/.test(location.pathname);

const faixa = document.createElement('div');
faixa.className = 'demo-faixa';
faixa.setAttribute('role', 'region');
faixa.setAttribute('aria-label', 'Modo demonstração');
faixa.innerHTML = `
  <span class="demo-tag">${ico('play', 'sm')} Demonstração</span>
  <span class="demo-quem">${eu ? `<span class="demo-longo">Bar fictício · você é </span><b>${esc(eu.nome)}</b>
    <span class="demo-longo">(${NOMES_PAPEL[eu.papel] || eu.papel})</span>` : 'Bar fictício'}</span>
  <span class="demo-acoes">
    ${naTelaDoBar ? `<button class="primary" id="demo-simular" title="Um garçom manda um pedido agora">${ico('plus', 'sm')}<span class="rotulo">Simular pedido</span></button>` : ''}
    <button id="demo-perfil" title="Entrar com outro perfil">${ico('users', 'sm')}<span class="rotulo">Trocar perfil</span></button>
    <button class="ghost" id="demo-reset" title="Apagar o que você fez e gerar os dados de novo">${ico('refresh', 'sm')}<span class="rotulo">Recomeçar</span></button>
  </span>`;
document.body.prepend(faixa);
document.body.classList.add('demo-on');

faixa.querySelector('#demo-perfil').addEventListener('click', () => { location.href = 'index.html'; });

faixa.querySelector('#demo-reset').addEventListener('click', async () => {
  if (!(await confirmar('Apagar tudo o que você fez na demonstração e gerar os dados de novo?', { sim: 'Recomeçar' }))) return;
  recomecar();
  location.reload();
});

faixa.querySelector('#demo-simular')?.addEventListener('click', (e) => {
  ativarSom(); // o clique libera o som do alerta
  const btn = e.currentTarget;
  btn.disabled = true;
  try {
    transacao(() => simularPedido()); // chega na tela pelo "tempo real", com som e aviso
  } catch (err) {
    toast(err.message, 'erro');
  } finally {
    setTimeout(() => { btn.disabled = false; }, 600);
  }
});
