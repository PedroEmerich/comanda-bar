import { sb, $, $$, esc, q, rpc, toast, exigirLogin, ativarSom, bip, minutosDesde, ico } from './core.js';

const { perfil } = await exigirLogin(['admin', 'bar']);

const MIN_ATRASO = 10; // minutos até o card ficar vermelho
let pedidos = [];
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

async function carregar() {
  const desde = new Date(Date.now() - 12 * 3600 * 1000).toISOString(); // últimas 12h
  pedidos = await q(sb.from('pedidos')
    .select('id,numero,status,observacao,criado_em,atualizado_em,garcom_id, perfis:garcom_id(nome), comandas(cliente_nome, mesas(numero,nome)), itens_pedido(id,produto_nome,quantidade,observacao,cancelado)')
    .in('status', ['novo', 'preparando', 'pronto'])
    .gte('criado_em', desde)
    .order('criado_em'));

  const novos = pedidos.filter((p) => p.status === 'novo' && !idsConhecidos.has(p.id));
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

const PROXIMO = {
  novo: { status: 'preparando', txt: 'Começar preparo', icone: 'play', cls: 'primary' },
  preparando: { status: 'pronto', txt: 'Marcar pronto', icone: 'check', cls: 'good' },
  pronto: { status: 'entregue', txt: 'Entregue', icone: 'send', cls: '' },
};

function card(p) {
  const min = minutosDesde(p.criado_em);
  const itens = (p.itens_pedido || []).filter((i) => !i.cancelado);
  const atrasado = p.status !== 'pronto' && min >= MIN_ATRASO;
  const prox = PROXIMO[p.status];
  return `<article class="ticket ${p.status} ${atrasado ? 'atrasado' : ''}">
    <div class="head">
      <div><div class="numero">#${p.numero}</div><div class="onde">${esc(onde(p))}</div>
        <div class="subtle">${esc(p.perfis?.nome || '')}</div></div>
      <span class="tempo">${ico('clock', 'sm')} ${min} min</span>
    </div>
    <ul class="itens">${itens.map((i) => `<li><b>${i.quantidade}×</b>${esc(i.produto_nome)}
      ${i.observacao ? `<div class="obs">${ico('alert', 'sm')} ${esc(i.observacao)}</div>` : ''}</li>`).join('')}</ul>
    ${p.observacao ? `<div class="obs" style="margin-bottom:12px">${ico('note', 'sm')} ${esc(p.observacao)}</div>` : ''}
    <div class="acoes">
      <button class="${prox.cls}" data-id="${p.id}" data-st="${prox.status}">${ico(prox.icone, 'sm')} ${prox.txt}</button>
      ${p.status !== 'novo' ? `<button class="icon" style="height:48px;width:48px" data-id="${p.id}" data-st="${p.status === 'pronto' ? 'preparando' : 'novo'}" title="Voltar etapa">${ico('undo', 'sm')}</button>` : ''}
    </div>
  </article>`;
}

const VAZIO = { novo: 'Nenhum pedido novo', preparando: 'Nada em preparo', pronto: 'Nada aguardando retirada' };

function render() {
  for (const s of ['novo', 'preparando', 'pronto']) {
    const lista = pedidos.filter((p) => p.status === s);
    $(`#col-${s}`).innerHTML = lista.map(card).join('') || `<div class="kds-vazio">${VAZIO[s]}</div>`;
    $(`#c-${s}`).textContent = lista.length;
  }
  $$('[data-st]').forEach((b) => b.addEventListener('click', async () => {
    b.disabled = true;
    try {
      await rpc('mudar_status_pedido', { p_pedido_id: b.dataset.id, p_status: b.dataset.st });
      await carregar();
    } catch { b.disabled = false; }
  }));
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

await carregar();
