import { $, $$, esc, brl, num, rpc, exigirLogin, hojeISO, ico, vazio, carregando } from './core.js';

await exigirLogin(['admin']);
const out = $('#rel');
const tip = $('#tip');

// ---------- período ----------
function periodo(p) {
  if (p === 'hoje') return [hojeISO(), hojeISO()];
  if (p === 'ontem') return [hojeISO(-1), hojeISO(-1)];
  if (p === '7') return [hojeISO(-6), hojeISO()];
  if (p === '30') return [hojeISO(-29), hojeISO()];
  if (p === 'mes') return [hojeISO().slice(0, 8) + '01', hojeISO()];
}

$$('[data-p]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-p]').forEach((x) => x.classList.toggle('ativo', x === b));
  [$('#ini').value, $('#fim').value] = periodo(b.dataset.p);
  carregar();
}));
$('#filtrar').addEventListener('click', () => { $$('[data-p]').forEach((x) => x.classList.remove('ativo')); carregar(); });

// ---------- CSV ----------
const tabelasCSV = {};
function baixarCSV(nome) {
  const { cab, linhas } = tabelasCSV[nome];
  const fmt = (v) => (typeof v === 'number' ? String(v).replace('.', ',') : `"${String(v ?? '').replace(/"/g, '""')}"`);
  const csv = [cab.map(fmt).join(';'), ...linhas.map((l) => l.map(fmt).join(';'))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nome}_${$('#ini').value}_${$('#fim').value}.csv`;
  a.click();
}

// ---------- gráfico de barras (1 série, cor da marca) ----------
const compacto = (v) => (v >= 1000 ? 'R$ ' + num(v / 1000, 1) + 'k' : brl(v).replace(',00', ''));
function grafico(dados, { rotulo, valor, dica }) {
  const max = Math.max(...dados.map(valor), 0) || 1;
  const pular = Math.ceil(dados.length / 12); // não lotar o eixo
  return `<div class="chart">
    <div class="plot">
      <div class="grid-lines">${[1, 0.5, 0].map((f) => `<div>${f > 0 ? `<span>${compacto(max * f)}</span>` : ''}</div>`).join('')}</div>
      <div class="bars">${dados.map((d) => `<div class="bar-slot" data-tip="${esc(dica(d))}">
        <div class="bar" style="height:${(valor(d) / max) * 100}%"></div></div>`).join('')}</div>
    </div>
    <div class="eixo">${dados.map((d, i) => `<span>${i % pular === 0 ? esc(rotulo(d)) : ''}</span>`).join('')}</div>
  </div>`;
}

function ligarDicas() {
  $$('[data-tip]').forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      tip.textContent = el.dataset.tip;
      tip.classList.remove('hidden');
      tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + 'px';
      tip.style.top = e.clientY - 40 + 'px';
    });
    el.addEventListener('mouseleave', () => tip.classList.add('hidden'));
  });
}

function tabela(nome, titulo, cab, linhas, alinhNum = [], sub = '') {
  tabelasCSV[nome] = { cab, linhas: linhas.map((l) => l.map((c) => (c && typeof c === 'object' ? c.csv : c))) };
  return `<div class="card flush">
    <div class="card-head"><div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
      <button class="small ghost" data-csv="${nome}" ${linhas.length ? '' : 'disabled'}>${ico('download', 'sm')} CSV</button></div>
    ${linhas.length ? `<div class="table-wrap"><table>
      <thead><tr>${cab.map((c, i) => `<th class="${alinhNum.includes(i) ? 'num' : ''}">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${linhas.map((l) => `<tr>${l.map((c, i) => `<td class="${alinhNum.includes(i) ? 'num' : ''}">${
        c && typeof c === 'object' ? c.html : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>` : `<div style="padding:0 20px 8px">${vazio('Sem dados no período', '', 'relatorios')}</div>`}</div>`;
}

const kpi = (rotulo, valor, icone, extra = '', cls = '') => `<div class="card kpi ${cls}">
  <div class="rotulo"><span class="ico">${ico(icone)}</span>${rotulo}</div>
  <div class="valor">${valor}</div>${extra ? `<div class="extra">${extra}</div>` : ''}</div>`;
const dataBR = (iso) => iso.split('-').reverse().join('/');

// ---------- carregar ----------
async function carregar() {
  const args = { p_inicio: $('#ini').value, p_fim: $('#fim').value };
  if (!args.p_inicio || !args.p_fim || args.p_inicio > args.p_fim) return;
  out.innerHTML = carregando();
  $('#periodo-txt').textContent = args.p_inicio === args.p_fim ? `Dia ${dataBR(args.p_inicio)}` : `De ${dataBR(args.p_inicio)} até ${dataBR(args.p_fim)}`;

  const [resumo, dias, top, pags, garcons, horas, consumo] = await Promise.all([
    rpc('relatorio_resumo', args),
    rpc('relatorio_por_dia', args),
    rpc('relatorio_top_produtos', { ...args, p_limite: 20 }),
    rpc('relatorio_por_pagamento', args),
    rpc('relatorio_por_garcom', args),
    rpc('relatorio_por_hora', args),
    rpc('relatorio_consumo_insumos', args),
  ]);
  const r = resumo[0];
  const nomesPag = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito', outro: 'Outro' };
  const totalPag = pags.reduce((s, p) => s + Number(p.valor), 0) || 1;
  const maxTop = Math.max(...top.map((t) => Number(t.faturamento)), 1);
  const horasComVenda = horas.filter((h) => h.itens > 0);
  // dia do bar começa às 6h: madrugada (0h–5h) vai para o fim do gráfico
  const noite = [...horas].sort((a, b) => ((a.hora + 18) % 24) - ((b.hora + 18) % 24));
  const iIni = noite.findIndex((h) => h.itens > 0);
  const iFim = noite.length - 1 - [...noite].reverse().findIndex((h) => h.itens > 0);
  const faixaHoras = horasComVenda.length ? noite.slice(iIni, iFim + 1) : [];

  const barra = (v, max) => `<div class="hbar-track"><div class="hbar" style="width:${Math.max(2, (v / (max || 1)) * 100)}%"></div></div>`;
  const maxPag = Math.max(...pags.map((p) => Number(p.valor)), 1);
  const maxGar = Math.max(...garcons.map((g) => Number(g.vendas)), 1);
  const pico = horasComVenda.length ? horasComVenda.reduce((a, b) => (Number(b.vendas) > Number(a.vendas) ? b : a)) : null;

  out.innerHTML = `
    <div class="grid grid-kpi">
      ${kpi('Faturamento', brl(r.faturamento), 'money', `${num(r.comandas)} comandas fechadas`, 'destaque')}
      ${kpi('Ticket médio', brl(r.ticket_medio), 'receipt', 'por comanda')}
      ${kpi('Itens vendidos', num(r.itens_vendidos), 'cart', pico ? `pico às ${pico.hora}h` : '')}
      ${kpi('CMV', brl(r.custo_mercadoria), 'box', 'custo das mercadorias')}
      ${kpi('Lucro bruto', brl(r.lucro_bruto), 'trend', `margem de ${num(r.margem_pct, 1)}%`)}
    </div>
    <div class="alert info mt">${ico('info')}<span class="muted">
      Vendas ${brl(r.vendas_itens)} + serviço ${brl(r.taxa_servico)} − descontos ${brl(r.descontos)} = <b style="color:var(--text)">${brl(r.faturamento)}</b>.
      Cancelados: ${brl(r.cancelamentos)}. O lucro bruto não inclui a taxa de serviço.</span></div>

    <div class="grid grid-2 mt">
      <div class="card"><div class="card-head"><div><h2>Faturamento por dia</h2><p>Passe o mouse nas barras para ver o valor.</p></div></div>
        ${dias.some((d) => Number(d.faturamento) > 0) ? grafico(dias, {
          rotulo: (d) => d.dia.slice(8, 10) + '/' + d.dia.slice(5, 7),
          valor: (d) => Number(d.faturamento),
          dica: (d) => `${dataBR(d.dia)}: ${brl(d.faturamento)} · ${d.comandas} comandas`,
        }) : vazio('Sem vendas no período', '', 'relatorios')}</div>
      <div class="card"><div class="card-head"><div><h2>Movimento por hora</h2><p>Vendas somadas por hora do dia.</p></div></div>
        ${faixaHoras.length ? grafico(faixaHoras, {
          rotulo: (h) => h.hora + 'h', valor: (h) => Number(h.vendas),
          dica: (h) => `${h.hora}h–${h.hora + 1}h: ${brl(h.vendas)} · ${h.itens} itens`,
        }) : vazio('Sem vendas no período', '', 'clock')}</div>
    </div>

    <div class="stack mt">
      ${tabela('produtos', 'Produtos mais vendidos', ['Produto', 'Qtd', 'Faturamento', '', 'Custo', 'Lucro'],
        top.map((t) => [t.produto, Number(t.quantidade),
          { html: `<b>${brl(t.faturamento)}</b>`, csv: Number(t.faturamento) },
          { html: barra(Number(t.faturamento), maxTop), csv: '' },
          { html: brl(t.custo), csv: Number(t.custo) }, { html: brl(t.lucro), csv: Number(t.lucro) }]), [1, 2, 4, 5], 'Top 20 por faturamento')}

      <div class="grid grid-2" style="align-items:start">
        ${tabela('pagamentos', 'Formas de pagamento', ['Forma', 'Valor', '', '%'],
          pags.map((p) => [nomesPag[p.forma] || p.forma, { html: `<b>${brl(p.valor)}</b><div class="cell-sub">${p.qtd} pagamentos</div>`, csv: Number(p.valor) },
            { html: barra(Number(p.valor), maxPag), csv: '' },
            { html: num((p.valor / totalPag) * 100, 1) + '%', csv: Number(((p.valor / totalPag) * 100).toFixed(1)) }]), [1, 3])}
        ${tabela('garcons', 'Vendas por garçom', ['Garçom', 'Pedidos', 'Vendas', ''],
          garcons.map((g) => [g.garcom, Number(g.pedidos), { html: `<b>${brl(g.vendas)}</b><div class="cell-sub">${g.itens} itens</div>`, csv: Number(g.vendas) },
            { html: barra(Number(g.vendas), maxGar), csv: '' }]), [1, 2])}
      </div>

      ${tabela('insumos', 'Consumo de estoque', ['Insumo', 'Entradas', 'Vendido', 'Perdas', 'Ajustes', 'Saldo atual', 'Custo vendido'],
        consumo.map((c) => [c.insumo,
          { html: `${num(c.entradas, 3)} <span class="subtle">${c.unidade}</span>`, csv: Number(c.entradas) },
          { html: `${num(c.vendido, 3)} <span class="subtle">${c.unidade}</span>`, csv: Number(c.vendido) },
          { html: Number(c.perdas) ? `<span style="color:var(--critical)">${num(c.perdas, 3)}</span> <span class="subtle">${c.unidade}</span>` : '<span class="subtle">—</span>', csv: Number(c.perdas) },
          { html: Number(c.ajustes) ? `${num(c.ajustes, 3)} <span class="subtle">${c.unidade}</span>` : '<span class="subtle">—</span>', csv: Number(c.ajustes) },
          { html: `<b>${num(c.saldo_atual, 3)}</b> <span class="subtle">${c.unidade}</span>`, csv: Number(c.saldo_atual) },
          { html: brl(c.custo_vendido), csv: Number(c.custo_vendido) }]), [1, 2, 3, 4, 5, 6], 'Entradas, vendas e perdas no período')}

      ${tabela('dias', 'Resumo por dia', ['Dia', 'Faturamento', 'Comandas', 'Ticket médio'],
        dias.map((d) => [dataBR(d.dia), { html: brl(d.faturamento), csv: Number(d.faturamento) },
          Number(d.comandas), { html: brl(d.ticket_medio), csv: Number(d.ticket_medio) }]), [1, 2, 3])}
    </div>`;

  $$('[data-csv]').forEach((b) => b.addEventListener('click', () => baixarCSV(b.dataset.csv)));
  ligarDicas();
}

[$('#ini').value, $('#fim').value] = periodo('hoje');
carregar();
