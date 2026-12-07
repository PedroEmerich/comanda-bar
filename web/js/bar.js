import { sb, $, $$, esc, q, rpc, toast, exigirLogin, ativarSom, bip, minutosDesde, ico, foto } from './core.js';

const { perfil } = await exigirLogin(['admin', 'bar']);

const MIN_ATRASO = 10; // minutos até o card ficar vermelho
let pedidos = [];   // na fila (novo / preparando)
let feitos = [];    // prontos nos últimos 30 min
let fotos = {};     // produto_id -> produto (foto)
let idsConhecidos = new Set();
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
  const prods = await q(sb.from('produtos').select('id,nome,foto_url,categorias(nome)'));
  fotos = Object.fromEntries(prods.map((p) => [p.id, p]));
}

async function carregar() {
  const desde = new Date(Date.now() - 12 * 3600 * 1000).toISOString(); // últimas 12h
  const sel = 'id,numero,status,observacao,criado_em,atualizado_em,garcom_id, perfis:garcom_id(nome), comandas(cliente_nome, mesas(numero,nome)), itens_pedido(id,produto_id,produto_nome,quantidade,observacao,cancelado)';
  const [fila, prontos] = await Promise.all([
    q(sb.from('pedidos').select(sel).in('status', ['novo', 'preparando']).gte('criado_em', desde).order('criado_em')),
    q(sb.from('pedidos').select(sel).eq('status', 'pronto')
      .gte('atualizado_em', new Date(Date.now() - 30 * 60000).toISOString()).order('atualizado_em', { ascending: false }).limit(8)),
  ]);
  pedidos = fila;
  feitos = prontos;

  const novos = pedidos.filter((p) => !idsConhecidos.has(p.id));
  if (!primeiraCarga && novos.length) {
    bip(2);
    toast(`Novo pedido #${novos.map((n) => n.numero).join(', #')}`);
  }
  idsConhecidos = new Set(pedidos.map((p) => p.id));
  primeiraCarga = false;
  render();
}

function onde(p) {
  const c = p.comandas || {};
  const partes = [];
  if (c.mesas) partes.push(`Mesa ${c.mesas.numero}`);
  if (c.cliente_nome) partes.push(c.cliente_nome);
  return partes.join(' · ') || 'Balcão';
}

function card(p, i) {
  const min = minutosDesde(p.criado_em);
  const itens = (p.itens_pedido || []).filter((it) => !it.cancelado);
  const atrasado = min >= MIN_ATRASO;
  return `<article class="ticket ${i === 0 ? 'primeiro' : ''} ${atrasado ? 'atrasado' : ''}">
    <div class="head">
      <div><div class="ordem">${i === 0 ? 'Próximo' : `${i + 1}º da fila`}</div>
        <div class="numero">#${p.numero} <span class="onde">· ${esc(onde(p))}</span></div>
        <div class="subtle">${esc(p.perfis?.nome || '')} · ${new Date(p.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div></div>
      <span class="tempo">${ico('clock', 'sm')} ${min} min</span>
    </div>
    <ul class="itens">${itens.map((it) => `<li>${foto(fotos[it.produto_id] || { nome: it.produto_nome })}
      <div><b>${it.quantidade}×</b> ${esc(it.produto_nome)}
      ${it.observacao ? `<div class="obs">${ico('alert', 'sm')} ${esc(it.observacao)}</div>` : ''}</div></li>`).join('')}</ul>
    ${p.observacao ? `<div class="obs" style="margin-bottom:12px">${ico('note', 'sm')} ${esc(p.observacao)}</div>` : ''}
    <button class="good confirmar" data-ok="${p.id}">${ico('check')} Confirmar · pronto</button>
  </article>`;
}

function render() {
  $('#qtd').textContent = pedidos.length;
  $('#fila').innerHTML = pedidos.length ? pedidos.map(card).join('')
    : `<div class="bar-vazio" style="grid-column:1/-1"><div class="empty-ico">${ico('check', 'lg')}</div>
        <b>Tudo em dia</b>Nenhum pedido esperando. Os novos aparecem aqui sozinhos.</div>`;

  $('#feitos-box').classList.toggle('hidden', !feitos.length);
  $('#feitos').innerHTML = feitos.map((p) => `<div class="feito"><b>#${p.numero}</b> ${esc(onde(p))}
    <button class="small ghost" data-desfazer="${p.id}">${ico('undo', 'sm')} Desfazer</button></div>`).join('');

  $$('[data-ok]').forEach((b) => b.addEventListener('click', () => mudar(b, b.dataset.ok, 'pronto')));
  $$('[data-desfazer]').forEach((b) => b.addEventListener('click', () => mudar(b, b.dataset.desfazer, 'novo')));
}

async function mudar(btn, id, status) {
  btn.disabled = true;
  try {
    await rpc('mudar_status_pedido', { p_pedido_id: id, p_status: status });
    if (status === 'pronto') idsConhecidos.delete(id);
    else idsConhecidos.add(id);
    await carregar();
  } catch { btn.disabled = false; }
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
