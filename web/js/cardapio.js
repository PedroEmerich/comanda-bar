// Cardápio digital (público, sem login): o cliente navega, monta a lista e mostra ao garçom.
import { MARUJO } from './marujo.js';

const { info, categorias } = MARUJO;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const precoCurto = (v) => (Number.isInteger(v) ? 'R$ ' + v : brl(v));
const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const FOTOS = 'img/marujo/';
const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ícones das categorias (traço simples)
const ICO = {
  porcao: '<path d="M3 13h18a9 9 0 0 1-18 0Z"/><path d="M7 9c0-2 2-2 2-4M12 9c0-2 2-2 2-4M17 9c0-2 2-2 2-4"/>',
  peixe: '<path d="M2 12c3-5 9-6 14-3l5-3-1.5 6L21 18l-5-3c-5 3-11 2-14-3Z"/><circle cx="7.5" cy="11" r=".8" fill="currentColor"/>',
  drink: '<path d="M5 4h14l-7 8Z"/><path d="M12 12v8M8 20h8"/><path d="m15 4 3-2"/>',
  cerveja: '<path d="M6 7h10v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z"/><path d="M16 10h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2"/><path d="M6 7a3 3 0 0 1 5-2 3 3 0 0 1 5 2"/>',
  garrafa: '<path d="M10 2h4v4l2 3v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3Z"/><path d="M8 13h8"/>',
  whisky: '<path d="M5 6h14l-1.5 13a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2Z"/><path d="M6 11h12"/><rect x="9" y="13" width="4" height="4" rx="1"/>',
  vinho: '<path d="M8 2h8l-.5 6a3.5 3.5 0 0 1-7 0Z"/><path d="M12 11.5V20M8 21h8"/>',
  copo: '<path d="M6 6h12l-1.5 14a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1Z"/><path d="M14 6l2-4h3"/>',
  doce: '<path d="M4 15h16v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/><path d="M5 15a7 7 0 0 1 14 0"/><path d="M12 5V3"/>',
};
const svg = (nome, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICO[nome] || ''}</svg>`;

// todos os itens com a categoria junto
const ITENS = categorias.flatMap((c) => c.itens.map((it) => ({ ...it, cat: c })));
const porId = new Map(ITENS.map((it) => [it.id, it]));

// ---------- aberto agora? (horário de Brasília) ----------
function statusCasa() {
  const agora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const dia = agora.getDay(), min = agora.getHours() * 60 + agora.getMinutes();
  const abreDia = (d) => info.horario.dias.includes(d);
  if (abreDia(dia) && min >= 17 * 60) return { aberto: true, txt: 'Aberto agora · até 00h' };
  const proximo = (() => { for (let i = 0; i < 7; i++) { const d = (dia + i) % 7; if (abreDia(d) && (i > 0 || min < 17 * 60)) return i; } return 0; })();
  const nomes = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  return { aberto: false, txt: proximo === 0 ? 'Fechado · abre hoje às 17h' : proximo === 1 ? 'Fechado · abre amanhã às 17h' : `Fechado · abre ${nomes[(dia + proximo) % 7]} às 17h` };
}
const st = statusCasa();
$('#status').classList.toggle('aberto', st.aberto);
$('#status b').textContent = st.txt;

// ---------- categorias ----------
$('#cats-lista').innerHTML = categorias.map((c) => `<a href="#${c.id}" data-cat="${c.id}">${svg(c.icone)}<span>${esc(c.nome)}</span></a>`).join('');

// ---------- cartões ----------
const foto = (it, cls = '') => (it.foto
  ? `<img src="${FOTOS}${it.foto}" alt="" loading="lazy" decoding="async" width="720" height="720" class="${cls}">`
  : `<div class="sem-foto ${cls}">${svg(it.cat.icone)}</div>`);
const selos = (it) => (it.tags || []).filter((t) => t === 'novidade' || t === 'da-casa')
  .map((t) => `<span class="selo ${t}">${t === 'novidade' ? 'Novidade' : 'Da casa'}</span>`).join('');
const precoHtml = (it) => (it.dose
  ? `<span class="preco"><small>garrafa</small> ${precoCurto(it.preco)}</span><span class="preco dose"><small>dose</small> ${precoCurto(it.dose)}</span>`
  : `<span class="preco">${it.soDose ? '<small>dose</small> ' : ''}${precoCurto(it.preco)}</span>`);

function cartaoComida(it) {
  return `<button class="prato revela" data-item="${it.id}" type="button">
    <span class="prato-foto">${foto(it)}${selos(it)}</span>
    <span class="prato-txt"><b>${esc(it.nome)}</b><span class="desc">${esc(it.descricao)}</span>
      <span class="prato-pe">${precoHtml(it)}<span class="mais" aria-hidden="true">+</span></span></span>
  </button>`;
}
function linhaBebida(it) {
  return `<button class="bebida revela" data-item="${it.id}" type="button">
    <span class="bebida-foto ${it.fundoBranco ? 'produto' : ''}">${foto(it)}</span>
    <span class="bebida-txt"><b>${esc(it.nome)}</b>${it.descricao ? `<span class="desc">${esc(it.descricao)}</span>` : ''}${selos(it)}</span>
    <span class="bebida-preco">${precoHtml(it)}</span>
  </button>`;
}

$('#secoes').innerHTML = categorias.map((c, i) => `
  <section class="secao tipo-${c.tipo}" id="${c.id}" aria-labelledby="t-${c.id}">
    <div class="sec-topo revela"><span class="sec-num">${String(i + 1).padStart(2, '0')}</span>
      <div><h2 id="t-${c.id}">${esc(c.nome)}</h2><p>${esc(c.frase)} · ${c.itens.length} ${c.itens.length === 1 ? 'item' : 'itens'}</p></div>
      ${svg(c.icone, 'sec-ico')}</div>
    <div class="${c.tipo === 'comida' ? 'pratos' : 'bebidas'}">${c.itens.map((it) => (c.tipo === 'comida' ? cartaoComida : linhaBebida)(porId.get(it.id))).join('')}</div>
  </section>`).join('');

// destaques: cartões grandes que deslizam
const destaques = ITENS.filter((it) => it.tags?.includes('destaque'));
$('#destaques').innerHTML = destaques.map((it) => `<button class="dest" data-item="${it.id}" type="button">
    ${foto(it)}<span class="dest-sombra"></span>${selos(it)}
    <span class="dest-txt"><small>${esc(it.cat.nome)}</small><b>${esc(it.nome)}</b><span>${precoCurto(it.preco)}</span></span>
  </button>`).join('');

// ---------- aparecer ao rolar ----------
if (!reduzido && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.revela').forEach((el) => io.observe(el));
} else $$('.revela').forEach((el) => el.classList.add('visto'));

// ---------- topo compacto + categoria ativa + leme gira ----------
const barra = $('#barra'), cats = $('#cats'), roda = $('.leme-roda');
let catAtiva = null;
function aoRolar() {
  const y = scrollY;
  const mostra = y > $('.capa').offsetHeight - 90;
  barra.classList.toggle('on', mostra);
  barra.setAttribute('aria-hidden', String(!mostra));
  barra.querySelector('button').tabIndex = mostra ? 0 : -1;
  cats.classList.toggle('grudou', cats.getBoundingClientRect().top <= 61);
  if (roda && !reduzido) roda.style.transform = `rotate(${y / 4}deg)`;
  let atual = null;
  for (const c of categorias) { const el = document.getElementById(c.id); if (el.getBoundingClientRect().top < 150) atual = c.id; }
  if (atual !== catAtiva) {
    catAtiva = atual;
    $$('#cats-lista a').forEach((a) => a.classList.toggle('ativo', a.dataset.cat === atual));
    const a = $(`#cats-lista a[data-cat="${atual}"]`);
    if (a) $('#cats-lista').scrollTo({ left: a.offsetLeft - 16, behavior: reduzido ? 'auto' : 'smooth' });
  }
}
let rolando = false;
addEventListener('scroll', () => { if (!rolando) { rolando = true; requestAnimationFrame(() => { aoRolar(); rolando = false; }); } }, { passive: true });
aoRolar();
$$('#cats-lista a').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const el = document.getElementById(a.dataset.cat);
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - 118, behavior: reduzido ? 'auto' : 'smooth' });
  history.replaceState(null, '', '#' + a.dataset.cat);
}));

// ---------- lista do cliente (fica salva no celular) ----------
const CHAVE = 'marujo:lista';
let lista = (() => { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; } })()
  .filter((l) => porId.has(l.id));
const precoDe = (l) => (l.dose ? porId.get(l.id).dose : porId.get(l.id).preco);
const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch { /* sem espaço */ } };
function atualizarBarra(pulse = false) {
  const qtd = lista.reduce((s, l) => s + l.q, 0);
  const total = lista.reduce((s, l) => s + l.q * precoDe(l), 0);
  const b = $('#lista-barra');
  b.hidden = !qtd;
  $('#lista-qtd').textContent = qtd;
  $('#lista-total').textContent = brl(total);
  if (pulse && !reduzido) { b.classList.remove('pulou'); void b.offsetWidth; b.classList.add('pulou'); }
}
function adicionar(id, q, dose) {
  const l = lista.find((x) => x.id === id && !!x.dose === !!dose);
  if (l) l.q += q; else lista.push({ id, q, dose: !!dose });
  lista = lista.filter((x) => x.q > 0);
  salvar(); atualizarBarra(true);
}
atualizarBarra();

function toast(txt) {
  const t = $('#toast');
  t.textContent = txt;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}

// ---------- folha (detalhe do item / minha lista) ----------
const folha = $('#folha'), caixa = $('#folha-caixa');
let focoAntes = null;
function abrirFolha(html) {
  focoAntes = document.activeElement;
  caixa.innerHTML = html;
  folha.hidden = false;
  document.body.classList.add('travado');
  requestAnimationFrame(() => folha.classList.add('aberta'));
  setTimeout(() => (caixa.querySelector('[data-foco]') || caixa.querySelector('button'))?.focus(), 60);
}
function fecharFolha() {
  folha.classList.remove('aberta');
  document.body.classList.remove('travado');
  setTimeout(() => { folha.hidden = true; caixa.innerHTML = ''; }, 260);
  focoAntes?.focus?.();
}

function abrirItem(id) {
  const it = porId.get(id);
  let q = 1, dose = false;
  const preco = () => (dose ? it.dose : it.preco);
  abrirFolha(`
    <button class="folha-x" type="button" data-fechar aria-label="Fechar">×</button>
    <div class="folha-foto ${it.fundoBranco ? 'produto' : ''}">${foto(it)}</div>
    <div class="folha-corpo">
      <p class="folha-cat">${svg(it.cat.icone)}${esc(it.cat.nome)}</p>
      <h3 id="folha-titulo">${esc(it.nome)}</h3>
      <div class="folha-selos">${selos(it)}</div>
      ${it.descricao ? `<p class="folha-desc">${esc(it.descricao)}</p>` : ''}
      ${it.dose ? `<div class="escolha" role="radiogroup" aria-label="Garrafa ou dose">
          <button type="button" role="radio" aria-checked="true" data-dose="0"><b>Garrafa</b><span>${brl(it.preco)}</span></button>
          <button type="button" role="radio" aria-checked="false" data-dose="1"><b>Dose</b><span>${brl(it.dose)}</span></button></div>` : ''}
      <div class="folha-pe">
        <div class="qtd" aria-label="Quantidade"><button type="button" data-q="-1" aria-label="Menos um">−</button><output id="q">1</output><button type="button" data-q="1" aria-label="Mais um">+</button></div>
        <button class="add" type="button" data-foco data-add><span>Adicionar à lista</span><b id="add-preco">${brl(preco())}</b></button>
      </div>
      <p class="folha-dica">A lista fica no seu celular. Na hora, é só mostrar ao garçom.</p>
    </div>`);
  const pinta = () => {
    $('#q', caixa).textContent = q;
    $('#add-preco', caixa).textContent = brl(preco() * q);
    $$('[data-dose]', caixa).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.dose === (dose ? '1' : '0'))));
  };
  caixa.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.q) { q = Math.max(1, Math.min(20, q + Number(b.dataset.q))); pinta(); }
    if (b.dataset.dose) { dose = b.dataset.dose === '1'; pinta(); }
    if ('add' in b.dataset) {
      adicionar(it.id, q, dose);
      fecharFolha();
      toast(`${q}× ${it.nome}${dose ? ' (dose)' : ''} na lista`);
    }
  };
}

function abrirLista() {
  const pinta = () => {
    const total = lista.reduce((s, l) => s + l.q * precoDe(l), 0);
    if (!lista.length) { fecharFolha(); return; }
    caixa.innerHTML = `
      <button class="folha-x" type="button" data-fechar aria-label="Fechar">×</button>
      <div class="folha-corpo">
        <p class="folha-cat">Para pedir</p>
        <h3 id="folha-titulo">Minha lista</h3>
        <ul class="lista">${lista.map((l, i) => { const it = porId.get(l.id); return `<li>
          <span class="lista-foto">${foto(it)}</span>
          <span class="lista-nome"><b>${esc(it.nome)}</b><small>${l.dose ? 'dose · ' : ''}${brl(precoDe(l))} cada</small></span>
          <span class="qtd mini"><button type="button" data-i="${i}" data-q="-1" aria-label="Menos um">−</button><output>${l.q}</output><button type="button" data-i="${i}" data-q="1" aria-label="Mais um">+</button></span>
        </li>`; }).join('')}</ul>
        <div class="lista-total"><span>Total estimado</span><b>${brl(total)}</b></div>
        <div class="lista-acoes">
          <button type="button" class="limpar" data-limpar>Limpar</button>
          <button type="button" class="add" data-foco data-garcom><span>Mostrar ao garçom</span><b>→</b></button>
        </div>
        <p class="folha-dica">O pedido só vale quando o garçom lança na comanda.</p>
      </div>`;
  };
  abrirFolha('');
  pinta();
  caixa.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.q) { lista[b.dataset.i].q += Number(b.dataset.q); lista = lista.filter((x) => x.q > 0); salvar(); atualizarBarra(); pinta(); }
    if ('limpar' in b.dataset) { lista = []; salvar(); atualizarBarra(); fecharFolha(); toast('Lista limpa'); }
    if ('garcom' in b.dataset) { fecharFolha(); mostrarGarcom(); }
  };
}

// tela grande, letra grande: o garçom lê de longe
function mostrarGarcom() {
  const g = $('#garcom');
  const total = lista.reduce((s, l) => s + l.q * precoDe(l), 0);
  g.innerHTML = `<div class="garcom-in">
      <p class="garcom-topo">${svg('drink')} Pedido da mesa</p>
      <ul>${lista.map((l) => `<li><b>${l.q}×</b><span>${esc(porId.get(l.id).nome)}${l.dose ? ' <em>(dose)</em>' : ''}</span></li>`).join('')}</ul>
      <p class="garcom-total">Total estimado <b>${brl(total)}</b></p>
      <button type="button" class="add" data-fechar-garcom>Voltar ao cardápio</button>
    </div>`;
  g.hidden = false;
  document.body.classList.add('travado');
  g.querySelector('button').focus();
  g.onclick = (e) => { if (e.target.closest('[data-fechar-garcom]')) { g.hidden = true; document.body.classList.remove('travado'); $('#lista-barra').focus(); } };
}

// ---------- busca ----------
const busca = $('#busca'), campo = $('#busca-campo');
const ATALHOS = ['Coxinha', 'Batata', 'Gin', 'Jack', 'Heineken', 'Caipirinha', 'Vinho', 'Sem álcool'];
$('#busca-atalhos').innerHTML = ATALHOS.map((a) => `<button type="button" data-atalho="${a}">${a}</button>`).join('');
function abrirBusca() {
  focoAntes = document.activeElement;
  busca.hidden = false;
  document.body.classList.add('travado');
  requestAnimationFrame(() => busca.classList.add('aberta'));
  campo.value = '';
  buscar();
  setTimeout(() => campo.focus(), 30);
}
function fecharBusca() {
  busca.classList.remove('aberta');
  document.body.classList.remove('travado');
  setTimeout(() => { busca.hidden = true; }, 200);
  focoAntes?.focus?.();
}
function buscar() {
  const t = semAcento(campo.value.trim());
  const res = $('#busca-res');
  $('#busca-atalhos').hidden = !!t;
  if (!t) { res.innerHTML = '<p class="busca-vazio">Digite o nome de um prato, drink ou bebida.</p>'; return; }
  const palavras = t.split(/\s+/);
  const achados = ITENS.filter((it) => {
    const texto = semAcento(`${it.nome} ${it.descricao} ${it.cat.nome} ${(it.tags || []).join(' ')}`);
    return palavras.every((p) => texto.includes(p));
  });
  res.innerHTML = achados.length
    ? `<p class="busca-qtd">${achados.length} ${achados.length === 1 ? 'resultado' : 'resultados'}</p>` + achados.map(linhaBebida).join('')
    : `<div class="busca-vazio"><span class="ancora">⚓</span><b>Nada no radar</b>Tente outro nome, como “porção” ou “drink”.</div>`;
  $$('.revela', res).forEach((el) => el.classList.add('visto'));
}
campo.addEventListener('input', buscar);
$('#busca-atalhos').addEventListener('click', (e) => { const b = e.target.closest('[data-atalho]'); if (b) { campo.value = b.dataset.atalho; buscar(); campo.focus(); } });

// ---------- cliques ----------
document.addEventListener('click', (e) => {
  const item = e.target.closest('[data-item]');
  if (item) { if (!busca.hidden) fecharBusca(); abrirItem(item.dataset.item); return; }
  if (e.target.closest('[data-abrir-busca]')) { abrirBusca(); return; }
  if (e.target.closest('[data-fechar-busca]')) { fecharBusca(); return; }
  if (e.target.closest('[data-fechar]')) { fecharFolha(); return; }
  if (e.target.closest('#lista-barra')) abrirLista();
});
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#garcom').hidden) { $('#garcom').hidden = true; document.body.classList.remove('travado'); }
  else if (!folha.hidden) fecharFolha();
  else if (!busca.hidden) fecharBusca();
});

// abre direto numa categoria (#drinks)
if (location.hash) {
  const el = document.getElementById(location.hash.slice(1));
  if (el) setTimeout(() => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 118 }), 50);
}
