import { sb, $, $$, esc, q, rpc, toast, exigirLogin, ativarSom, bip, minutosDesde } from './core.js';

const { perfil } = await exigirLogin(['admin', 'bar']);

const MIN_ATRASO = 10; // minutos até o card ficar vermelho
let pedidos = [];
let idsConhecidos = new Set();
let primeiraCarga = true;

$('#btn-som').addEventListener('click', () => {
  ativarSom();
  bip(1);
  $('#btn-som').textContent = '🔔 Som ligado';
  $('#btn-som').classList.remove('primary');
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
  novo: { status: 'preparando', txt: 'Começar ▶', cls: 'primary' },
  preparando: { status: 'pronto', txt: 'Pronto ✔', cls: 'good' },
  pronto: { status: 'entregue', txt: 'Entregue', cls: '' },
};

function card(p) {
  const min = minutosDesde(p.criado_em);
  const itens = (p.itens_pedido || []).filter((i) => !i.cancelado);
  const atrasado = p.status !== 'pronto' && min >= MIN_ATRASO;
  const prox = PROXIMO[p.status];
  return `<div class="ticket ${p.status} ${atrasado ? 'atrasado' : ''}">
    <div class="head"><span>#${p.numero} · ${esc(onde(p))}</span><span>${min} min</span></div>
    <div class="muted">${esc(p.perfis?.nome || '')}</div>
    <ul class="itens">${itens.map((i) => `<li><b>${i.quantidade}×</b> ${esc(i.produto_nome)}
      ${i.observacao ? `<div class="obs">⚠ ${esc(i.observacao)}</div>` : ''}</li>`).join('')}</ul>
    ${p.observacao ? `<div class="obs">📝 ${esc(p.observacao)}</div>` : ''}
    <div class="row" style="margin-top:8px">
      <button class="${prox.cls}" style="flex:1" data-id="${p.id}" data-st="${prox.status}">${prox.txt}</button>
      ${p.status !== 'novo' ? `<button class="small" data-id="${p.id}" data-st="${p.status === 'pronto' ? 'preparando' : 'novo'}" title="Voltar etapa">↩</button>` : ''}
    </div>
  </div>`;
}

function render() {
  for (const s of ['novo', 'preparando', 'pronto']) {
    const lista = pedidos.filter((p) => p.status === s);
    $(`#col-${s}`).innerHTML = lista.map(card).join('') || '<p class="muted">—</p>';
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
    el.textContent = ok ? '● ao vivo' : 'reconectando...';
    el.className = `badge ${ok ? 'pronto' : 'cancelado'}`;
    if (ok) carregar();
  });

// rede de segurança: se o tempo real cair, atualiza a cada 15s; relógio dos cards a cada 30s
setInterval(carregar, 15000);
setInterval(render, 30000);

// tela não apaga (tablet fixo no balcão)
try { await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ }

await carregar();
