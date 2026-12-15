import { sb, $, $$, esc, q, rpc, toast, exigirLogin, ativarSom, bip, minutosDesde, ico, foto } from './core.js';

const { perfil } = await exigirLogin(['admin', 'bar']);

const MIN_ATENCAO = 5; // minutos até o card ficar laranja
const MIN_ATRASO = 10; // minutos até o card ficar vermelho
let pedidos = [];   // na fila (novo / preparando)
let feitos = [];    // histórico: prontos/entregues das últimas 12h (gaveta do relógio)
let fotos = {};     // produto_id -> produto (foto)
let idsConhecidos = new Set();
let chegaram = new Set(); // pedidos que acabaram de chegar: o card entra animado
let primeiraCarga = true;

const btnSom = $('#btn-som');
btnSom.innerHTML = `${ico('bell', 'sm')} Ativar som`;
btnSom.addEventListener('click', () => {
  ativarSom();
  bip(1);
  btnSom.innerHTML = `${ico('check', 'sm')} Som ligado`;
  btnSom.classList.remove('primary');
});

async function carregarFotos() {
  const prods = await q(sb.from('produtos').select('*')); // '*': banco sem a coluna vai_pro_bar não quebra
  fotos = Object.fromEntries(prods.map((p) => [p.id, p]));
}

async function carregar() {
  const desde = new Date(Date.now() - 12 * 3600 * 1000).toISOString(); // últimas 12h
  const sel = 'id,numero,status,observacao,criado_em,atualizado_em,garcom_id, perfis:garcom_id(nome), comandas(cliente_nome, mesas(numero,nome)), itens_pedido(id,produto_id,produto_nome,quantidade,observacao,cancelado)';
  const [fila, prontos] = await Promise.all([
    q(sb.from('pedidos').select(sel).in('status', ['novo', 'preparando']).gte('criado_em', desde).order('criado_em')),
    q(sb.from('pedidos').select(sel).in('status', ['pronto', 'entregue'])
      .gte('atualizado_em', desde).order('atualizado_em', { ascending: false }).limit(60)),
  ]);
  // geladeira não passa pelo bar: pedido sem nada pra preparar nem aparece
  pedidos = fila.filter((p) => ativos(p).length);
  feitos = prontos.filter((p) => ativos(p).length).slice(0, 40);

  const novos = pedidos.filter((p) => !idsConhecidos.has(p.id));
  if (!primeiraCarga && novos.length) {
    bip(2);
    avisarNovos(novos.map((n) => n.numero));
  }
  chegaram = new Set(primeiraCarga ? [] : novos.map((n) => n.id));
  idsConhecidos = new Set(pedidos.map((p) => p.id));
  primeiraCarga = false;
  render();
  chegaram.clear();
}

// Aviso de pedido novo: um só na tela, juntando os números que chegam em sequência
// (mesa grande pede tudo junto: nada de pilha de avisos cobrindo a tela)
let avisados = [];
let zerarAvisos;
function avisarNovos(nums) {
  avisados = [...avisados, ...nums];
  $$('#toasts .toast.pedido').forEach((t) => t.remove());
  toast(avisados.length === 1 ? `Novo pedido #${avisados[0]}` : `${avisados.length} pedidos novos: #${avisados.join(', #')}`, 'pedido');
  clearTimeout(zerarAvisos);
  zerarAvisos = setTimeout(() => { avisados = []; }, 3500);
}

// Fila maior que a tela: a borda direita esmaece (tem mais card para o lado)
const fila = $('#fila');
const marcarSobra = () => fila.classList.toggle('sobra', fila.scrollLeft + fila.clientWidth < fila.scrollWidth - 4);
fila.addEventListener('scroll', marcarSobra, { passive: true });
addEventListener('resize', marcarSobra);

function onde(p) {
  const c = p.comandas || {};
  const partes = [];
  if (c.mesas) partes.push(`Mesa ${c.mesas.numero}`);
  if (c.cliente_nome) partes.push(c.cliente_nome);
  return partes.join(' · ') || 'Balcão';
}

const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
// item de geladeira (vai_pro_bar = false) o garçom pega: some da tela do bar
const doBar = (it) => fotos[it.produto_id]?.vai_pro_bar !== false;
const ativos = (p) => (p.itens_pedido || []).filter((it) => !it.cancelado && doBar(it));
const qtdItens = (p) => ativos(p).reduce((s, it) => s + it.quantidade, 0);

// Um card por pedido: cor do topo mostra o tempo de espera
function card(p, i) {
  const min = minutosDesde(p.criado_em);
  const n = qtdItens(p);
  const estado = min >= MIN_ATRASO ? 'atrasado' : min >= MIN_ATENCAO ? 'atencao' : '';
  const meta = [p.perfis?.nome, hora(p.criado_em), `${n} ${n === 1 ? 'item' : 'itens'}`].filter(Boolean).map(esc).join(' · ');
  return `<article class="pcard ${estado} ${i === 0 ? 'primeiro' : ''} ${chegaram.has(p.id) ? 'chegou' : ''}">
    <header class="pcard-topo">
      <span class="pcard-pos">${i === 0 ? `${ico('zap', 'sm')} Próximo` : `${i + 1}º da fila`}</span>
      <span class="pcard-tempo">${ico('clock', 'sm')} ${min} min</span>
    </header>
    <div class="pcard-id">
      <span class="pcard-num">#${p.numero}</span>
      <div class="pcard-onde"><b>${esc(onde(p))}</b><span>${meta}</span></div>
    </div>
    <ul class="pcard-itens">${ativos(p).map((it) => `<li>${foto(fotos[it.produto_id] || { nome: it.produto_nome })}
      <div class="grow"><div class="pcard-prod"><b>${it.quantidade}×</b> ${esc(it.produto_nome)}</div>
      ${it.observacao ? `<div class="pcard-obs">${ico('alert', 'sm')} ${esc(it.observacao)}</div>` : ''}</div></li>`).join('')}</ul>
    ${p.observacao ? `<div class="pcard-nota">${ico('note', 'sm')} ${esc(p.observacao)}</div>` : ''}
    <button class="good pcard-ok" data-ok="${p.id}">${ico('check')} Pronto</button>
  </article>`;
}

function render() {
  const atrasados = pedidos.filter((p) => minutosDesde(p.criado_em) >= MIN_ATRASO).length;
  const itens = pedidos.reduce((s, p) => s + qtdItens(p), 0);
  $('#qtd').textContent = pedidos.length;
  $('#resumo').innerHTML = `
    <div class="stat-pill"><span class="sw" style="background:var(--accent)"></span><b>${pedidos.length}</b><span>na fila</span></div>
    <div class="stat-pill"><span class="sw" style="background:var(--text-3)"></span><b>${itens}</b><span>itens para preparar</span></div>
    <div class="stat-pill"><span class="sw" style="background:var(--critical)"></span><b>${atrasados}</b><span>atrasados (${MIN_ATRASO}+ min)</span></div>
    <div class="stat-pill"><span class="sw" style="background:var(--good)"></span><b>${recentes()}</b><span>prontos há pouco</span></div>`;

  fila.innerHTML = pedidos.length ? pedidos.map(card).join('')
    : `<div class="bar-vazio"><div class="empty-ico">${ico('check', 'lg')}</div>
        <b>Tudo em dia</b>Nenhum pedido esperando. Os novos aparecem aqui sozinhos.</div>`;

  renderHistorico();
  marcarSobra();
  $$('[data-ok]').forEach((b) => b.addEventListener('click', () => mudar(b, b.dataset.ok, 'pronto')));
  $$('[data-desfazer]').forEach((b) => b.addEventListener('click', () => mudar(b, b.dataset.desfazer, 'novo')));
}

// ---------- histórico: relógio no topo abre a gaveta da direita ----------
const recentes = () => feitos.filter((p) => minutosDesde(p.atualizado_em) < 30).length;
const gaveta = document.createElement('div');
gaveta.className = 'gaveta';
gaveta.hidden = true;
gaveta.innerHTML = `<div class="gaveta-fundo" data-fechar></div>
  <aside class="gaveta-painel" role="dialog" aria-modal="true" aria-labelledby="hist-titulo">
    <header class="gaveta-topo"><div><div class="eyebrow">Últimas 12 horas</div><h2 id="hist-titulo">Histórico</h2></div>
      <button class="icon ghost" data-fechar title="Fechar">${ico('x')}</button></header>
    <div class="gaveta-lista" id="historico"></div>
  </aside>`;
document.body.append(gaveta);

const btnHist = document.createElement('button');
btnHist.className = 'icon ghost btn-hist';
btnHist.title = 'Histórico';
btnHist.setAttribute('aria-label', 'Histórico de pedidos prontos');
btnHist.innerHTML = ico('clock');
const lugarHist = document.querySelector('.solo-top .row');
if (lugarHist) lugarHist.prepend(btnHist);
else { btnHist.classList.remove('ghost'); $('.page-head .actions').append(btnHist); } // admin: tela com menu lateral

let focoAntes;
function abrirHistorico(abrir) {
  if (abrir) {
    focoAntes = document.activeElement;
    gaveta.hidden = false;
    requestAnimationFrame(() => gaveta.classList.add('aberta'));
    gaveta.querySelector('.gaveta-topo button').focus();
  } else {
    gaveta.classList.remove('aberta');
    setTimeout(() => { gaveta.hidden = true; }, 220);
    focoAntes?.focus?.();
  }
}
btnHist.addEventListener('click', () => abrirHistorico(true));
gaveta.addEventListener('click', (e) => { if (e.target.closest('[data-fechar]')) abrirHistorico(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !gaveta.hidden) abrirHistorico(false); });

function renderHistorico() {
  $('#historico').innerHTML = feitos.length ? feitos.map((p) => {
    const itens = ativos(p).map((it) => `${it.quantidade}× ${esc(it.produto_nome)}`).join(', ');
    return `<div class="hist">
      <div class="hist-topo"><b>#${p.numero}</b><span class="hist-onde">${esc(onde(p))}</span>
        <span class="badge ${p.status === 'pronto' ? 'ok' : ''}">${p.status === 'pronto' ? 'Pronto' : 'Entregue'}</span></div>
      <div class="hist-itens">${itens}</div>
      <div class="hist-pe"><span class="subtle">${hora(p.atualizado_em)} · há ${tempo(p.atualizado_em)}${p.perfis?.nome ? ` · ${esc(p.perfis.nome)}` : ''}</span>
        ${p.status === 'pronto' ? `<button class="small ghost" data-desfazer="${p.id}">${ico('undo', 'sm')} Desfazer</button>` : ''}</div>
    </div>`;
  }).join('') : `<div class="bar-vazio" style="padding:48px 12px"><b>Nada ainda</b>Os pedidos prontos aparecem aqui.</div>`;
}
const tempo = (iso) => { const m = minutosDesde(iso); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };

async function mudar(btn, id, status) {
  const cartao = btn.closest('.pcard, .hist');
  btn.disabled = true;
  cartao?.classList.add('saindo');
  try {
    await rpc('mudar_status_pedido', { p_pedido_id: id, p_status: status });
    if (status === 'pronto') idsConhecidos.delete(id);
    else idsConhecidos.add(id);
    await carregar();
  } catch {
    btn.disabled = false;
    cartao?.classList.remove('saindo');
  }
}

// tempo real: qualquer mudança em pedidos/itens recarrega
let timer;
const recarregar = () => { clearTimeout(timer); timer = setTimeout(carregar, 300); };

sb.channel('kds-' + perfil.bar_id)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `bar_id=eq.${perfil.bar_id}` }, recarregar)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'itens_pedido', filter: `bar_id=eq.${perfil.bar_id}` }, recarregar)
  .subscribe((status) => {
    const el = $('#status-conexao');
    const ok = status === 'SUBSCRIBED';
    el.innerHTML = `<span class="pulse"></span>${ok ? 'Ao vivo' : 'Reconectando...'}`;
    el.className = `live ${ok ? 'on' : 'off'}`;
    if (ok) carregar();
  });

// rede de segurança: se o tempo real cair, atualiza a cada 15s; relógio dos cards a cada 30s
setInterval(carregar, 15000);
setInterval(render, 30000);

// tela não apaga (tablet fixo no balcão)
try { await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ }

await carregarFotos();
await carregar();
