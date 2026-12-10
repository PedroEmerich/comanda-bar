import { sb, $, $$, esc, brl, num, q, modal, dlg, exigirLogin, hojeISO, ico, vazio, carregando, NOMES_STATUS, minutosDesde } from './core.js';

await exigirLogin(['admin', 'garcom', 'caixa']);
const out = $('#hist');
const FORMAS = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito', outro: 'Outro' };
const STATUS = { aberta: ['Aberta', 'info'], fechada: ['Fechada', 'ok'], cancelada: ['Cancelada', 'crit'] };
const st = { lista: [], status: '', tipo: '', busca: '' };

const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const dataBR = (iso) => iso.split('-').reverse().join('/');
const duracao = (a, b) => {
  const m = Math.round((new Date(b) - new Date(a)) / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
};
const onde = (c) => (c.mesa_numero ? `Mesa ${c.mesa_numero}` : 'Balcão');

// ---------- período ----------
function periodo(p) {
  if (p === 'hoje') return [hojeISO(), hojeISO()];
  if (p === 'ontem') return [hojeISO(-1), hojeISO(-1)];
  if (p === '7') return [hojeISO(-6), hojeISO()];
  if (p === '30') return [hojeISO(-29), hojeISO()];
}
$$('[data-p]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-p]').forEach((x) => x.classList.toggle('ativo', x === b));
  [$('#ini').value, $('#fim').value] = periodo(b.dataset.p);
  carregar();
}));
$('#filtrar').addEventListener('click', () => { $$('[data-p]').forEach((x) => x.classList.remove('ativo')); carregar(); });

async function carregar() {
  const ini = $('#ini').value, fim = $('#fim').value;
  if (!ini || !fim || ini > fim) return;
  out.innerHTML = carregando();
  $('#periodo-txt').textContent = ini === fim ? `Comandas abertas em ${dataBR(ini)} · mesas e balcão` : `Comandas abertas de ${dataBR(ini)} até ${dataBR(fim)} · mesas e balcão`;
  // dia no fuso de São Paulo
  st.lista = await q(sb.from('v_historico_comandas').select('*')
    .gte('aberta_em', `${ini}T00:00:00-03:00`).lte('aberta_em', `${fim}T23:59:59.999-03:00`)
    .order('aberta_em', { ascending: false }).limit(1000));
  render();
}

function filtrada() {
  const t = st.busca.toLowerCase().trim();
  return st.lista.filter((c) => (!st.status || c.status === st.status)
    && (!st.tipo || (st.tipo === 'mesa' ? c.mesa_numero : !c.mesa_numero))
    && (!t || [onde(c), c.cliente_nome, c.garcom_nome, String(c.mesa_numero || '')].some((x) => (x || '').toLowerCase().includes(t))));
}

function render() {
  const todas = st.lista;
  const fechadas = todas.filter((c) => c.status === 'fechada');
  const abertas = todas.filter((c) => c.status === 'aberta');
  const canceladas = todas.filter((c) => c.status === 'cancelada');
  const recebido = fechadas.reduce((s, c) => s + Number(c.total), 0);
  const kpi = (rotulo, valor, icone, extra = '', cls = '') => `<div class="card kpi ${cls}">
    <div class="rotulo"><span class="ico">${ico(icone)}</span>${rotulo}</div><div class="valor">${valor}</div>${extra ? `<div class="extra">${extra}</div>` : ''}</div>`;

  out.innerHTML = `
    <div class="grid grid-kpi">
      ${kpi('Comandas', num(todas.length), 'receipt', `${todas.filter((c) => c.mesa_numero).length} mesa · ${todas.filter((c) => !c.mesa_numero).length} balcão`, 'destaque')}
      ${kpi('Recebido', brl(recebido), 'money', `${fechadas.length} fechadas`)}
      ${kpi('Abertas', num(abertas.length), 'clock', abertas.length ? brl(abertas.reduce((s, c) => s + Number(c.total), 0)) + ' em aberto' : 'nenhuma')}
      ${kpi('Canceladas', num(canceladas.length), 'x')}
    </div>

    <div class="card flush mt">
      <div class="card-head" style="margin-bottom:0;padding-bottom:16px">
        <div class="filtros-hist" style="margin:0;width:100%">
          <div class="input-icon">${ico('search', 'sm')}<input id="busca" placeholder="Buscar mesa, cliente ou garçom..." value="${esc(st.busca)}"></div>
          <select id="f-status"><option value="">Todos os status</option>
            ${Object.entries(STATUS).map(([k, [v]]) => `<option value="${k}" ${st.status === k ? 'selected' : ''}>${v}s</option>`).join('')}</select>
          <select id="f-tipo"><option value="">Mesa e balcão</option>
            <option value="mesa" ${st.tipo === 'mesa' ? 'selected' : ''}>Só mesas</option>
            <option value="balcao" ${st.tipo === 'balcao' ? 'selected' : ''}>Só balcão</option></select>
        </div>
      </div>
      <div id="tabela"></div>
    </div>`;

  $('#busca').addEventListener('input', (e) => { st.busca = e.target.value; tabela(); });
  $('#f-status').addEventListener('change', (e) => { st.status = e.target.value; tabela(); });
  $('#f-tipo').addEventListener('change', (e) => { st.tipo = e.target.value; tabela(); });
  tabela();
}

function tabela() {
  const lista = filtrada();
  $('#tabela').innerHTML = lista.length ? `<div class="table-wrap"><table>
    <thead><tr><th>Comanda</th><th>Abertura</th><th class="hist-col-opt">Duração</th><th class="hist-col-opt">Garçom</th>
      <th class="num hist-col-opt">Itens</th><th class="hist-col-opt">Pagamento</th><th class="num">Total</th><th>Status</th></tr></thead>
    <tbody>${lista.map((c) => `<tr class="hist-row" data-id="${c.id}">
      <td><div class="hist-onde"><span class="tag ${c.mesa_numero ? '' : 'balcao'}">${c.mesa_numero || ico('user', 'sm')}</span>
        <div><div class="cell-main">${onde(c)}${c.cliente_nome ? ` · ${esc(c.cliente_nome)}` : ''}</div>
        <div class="cell-sub">${c.mesa_nome ? esc(c.mesa_nome) : c.mesa_numero ? '' : 'Sem mesa'}</div></div></div></td>
      <td class="tnum">${dataHora(c.aberta_em)}</td>
      <td class="hist-col-opt tnum">${c.fechada_em ? duracao(c.aberta_em, c.fechada_em) : `<span class="subtle">${duracao(c.aberta_em, new Date())}…</span>`}</td>
      <td class="hist-col-opt">${esc(c.garcom_nome || '—')}</td>
      <td class="num hist-col-opt">${c.itens}</td>
      <td class="hist-col-opt">${c.formas ? c.formas.split(',').map((f) => `<span class="badge">${FORMAS[f] || f}</span>`).join(' ') : '<span class="subtle">—</span>'}</td>
      <td class="num"><b>${brl(c.total)}</b></td>
      <td><span class="badge ${STATUS[c.status][1]}"><span class="dot"></span>${STATUS[c.status][0]}</span></td>
    </tr>`).join('')}</tbody></table></div>
    <p class="subtle" style="padding:12px 20px">${lista.length} de ${st.lista.length} comandas · toque numa linha para ver os detalhes</p>`
    : `<div style="padding:0 20px 8px">${vazio('Nenhuma comanda encontrada', 'Mude o período ou os filtros.', 'history')}</div>`;
  $$('.hist-row').forEach((tr) => tr.addEventListener('click', () => detalhe(st.lista.find((c) => c.id === tr.dataset.id))));
}

async function detalhe(c) {
  const [itens, pags] = await Promise.all([
    q(sb.from('itens_pedido').select('*, pedidos(numero,status,criado_em)').eq('comanda_id', c.id).order('criado_em')),
    q(sb.from('pagamentos').select('*').eq('comanda_id', c.id).order('criado_em')),
  ]);
  const porPedido = {};
  itens.forEach((i) => (porPedido[i.pedido_id] ||= { ped: i.pedidos, itens: [] }).itens.push(i));

  modal(dlg({
    titulo: `${onde(c)}${c.cliente_nome ? ' · ' + esc(c.cliente_nome) : ''}`,
    sub: `<span class="badge ${STATUS[c.status][1]}">${STATUS[c.status][0]}</span>`,
    corpo: `
      <div class="det-grid">
        <div><span>Aberta</span><b>${dataHora(c.aberta_em)}</b></div>
        <div><span>${c.status === 'cancelada' ? 'Cancelada' : 'Fechada'}</span><b>${c.fechada_em ? dataHora(c.fechada_em) : '—'}</b></div>
        <div><span>Garçom</span><b>${esc(c.garcom_nome || '—')}</b></div>
        <div><span>${c.fechada_em ? 'Fechada por' : 'Tempo aberta'}</span><b>${c.fechada_em ? esc(c.fechada_por_nome || '—') : duracao(c.aberta_em, new Date())}</b></div>
      </div>
      ${Object.values(porPedido).map(({ ped, itens: its }) => `
        <div class="card pedido-bloco" style="margin-bottom:10px">
          <div class="ph"><div class="row"><b>Pedido #${ped.numero}</b><span class="subtle">${hora(ped.criado_em)}</span></div>
            <span class="badge ${ped.status}">${NOMES_STATUS[ped.status] || ped.status}</span></div>
          ${its.map((i) => `<div class="item-linha ${i.cancelado ? 'cancelado' : ''}"><span class="q">${i.quantidade}×</span>
            <div class="grow"><div class="nome">${esc(i.produto_nome)}</div>
              ${i.observacao ? `<div class="obs">${esc(i.observacao)}</div>` : ''}
              ${i.cancelado ? `<div class="subtle">Cancelado${i.motivo_cancel ? ': ' + esc(i.motivo_cancel) : ''}</div>` : ''}</div>
            <span class="preco">${brl(i.quantidade * i.preco_unitario)}</span></div>`).join('')}
        </div>`).join('') || '<p class="muted">Sem itens.</p>'}
      <div class="resumo-conta" style="margin-top:16px">
        <div class="linha"><span>Subtotal</span><b>${brl(c.subtotal)}</b></div>
        ${c.status === 'fechada' ? `<div class="linha"><span>Serviço</span><b>${brl(c.taxa_servico)}</b></div>
          ${Number(c.desconto) ? `<div class="linha"><span>Desconto</span><b>− ${brl(c.desconto)}</b></div>` : ''}` : ''}
        <div class="linha total"><span>Total</span><b>${brl(c.total)}</b></div>
        ${pags.map((p) => `<div class="linha"><span>${ico('money', 'sm')} ${FORMAS[p.forma] || p.forma}</span><b>${brl(p.valor)}</b></div>`).join('')}
      </div>`,
    rodape: c.status === 'aberta'
      ? `<button data-fechar>Fechar</button><a class="btn primary" href="garcom.html#comanda=${c.id}" style="background:var(--accent);border-color:var(--accent);color:var(--on-accent)">Abrir comanda</a>`
      : '<button data-fechar>Fechar</button>',
  }), { wide: true });
}

[$('#ini').value, $('#fim').value] = periodo('hoje');
carregar();
