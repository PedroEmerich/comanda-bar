import { $, $$, esc, brl, num, rpc, exigirLogin, hojeISO } from './core.js';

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

// ---------- gráfico de barras (1 série) ----------
function grafico(dados, { rotulo, valor, fmt, dica }) {
  const max = Math.max(...dados.map(valor), 0) || 1;
  const pular = Math.ceil(dados.length / 15); // não lotar o eixo
  return `<div class="chart">
    <div class="bars">${dados.map((d, i) => `<div class="bar-slot" data-tip="${esc(dica(d))}">
      <div class="bar" style="height:${(valor(d) / max) * 100}%"></div></div>`).join('')}</div>
    <div class="eixo">${dados.map((d, i) => `<span>${i % pular === 0 ? esc(rotulo(d)) : ''}</span>`).join('')}</div>
    <div class="muted" style="margin-top:4px">Maior: ${fmt(Math.max(...dados.map(valor), 0))} · passe o mouse nas barras</div>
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

function tabela(nome, titulo, cab, linhas, alinhNum = []) {
  tabelasCSV[nome] = { cab, linhas: linhas.map((l) => l.map((c) => (c && typeof c === 'object' ? c.csv : c))) };
  return `<div class="card">
    <div class="row between"><h2>${titulo}</h2><button class="small" data-csv="${nome}">⬇ CSV</button></div>
    <div class="table-wrap"><table>
      <tr>${cab.map((c, i) => `<th class="${alinhNum.includes(i) ? 'num' : ''}">${esc(c)}</th>`).join('')}</tr>
      ${linhas.map((l) => `<tr>${l.map((c, i) => `<td class="${alinhNum.includes(i) ? 'num' : ''}">${
        c && typeof c === 'object' ? c.html : esc(c)}</td>`).join('')}</tr>`).join('')
        || `<tr><td colspan="${cab.length}" class="muted">Sem dados no período.</td></tr>`}
    </table></div></div>`;
}

// ---------- carregar ----------
async function carregar() {
  const args = { p_inicio: $('#ini').value, p_fim: $('#fim').value };
  if (!args.p_inicio || !args.p_fim || args.p_inicio > args.p_fim) return;
  out.innerHTML = '<p class="muted">Carregando...</p>';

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
  const faixaHoras = horasComVenda.length
    ? horas.filter((h) => h.hora >= horasComVenda[0].hora && h.hora <= horasComVenda.at(-1).hora) : [];

  out.innerHTML = `
    <div class="grid grid-kpi">
      <div class="card kpi"><div class="rotulo">Faturamento (recebido)</div><div class="valor">${brl(r.faturamento)}</div></div>
      <div class="card kpi"><div class="rotulo">Comandas fechadas</div><div class="valor">${num(r.comandas)}</div></div>
      <div class="card kpi"><div class="rotulo">Ticket médio</div><div class="valor">${brl(r.ticket_medio)}</div></div>
      <div class="card kpi"><div class="rotulo">Itens vendidos</div><div class="valor">${num(r.itens_vendidos)}</div></div>
      <div class="card kpi"><div class="rotulo">Custo das mercadorias (CMV)</div><div class="valor">${brl(r.custo_mercadoria)}</div></div>
      <div class="card kpi"><div class="rotulo">Lucro bruto · margem</div><div class="valor">${brl(r.lucro_bruto)}</div>
        <div class="rotulo">${num(r.margem_pct, 1)}% sobre vendas</div></div>
    </div>
    <p class="muted" style="margin:8px 0 16px">
      Vendas ${brl(r.vendas_itens)} + taxa de serviço ${brl(r.taxa_servico)} − descontos ${brl(r.descontos)} = ${brl(r.faturamento)}.
      Itens cancelados: ${brl(r.cancelamentos)}. Lucro bruto não inclui a taxa de serviço (costuma ir para a equipe).
    </p>

    <div class="grid grid-2" style="margin-bottom:12px">
      <div class="card"><h2>Faturamento por dia</h2>
        ${grafico(dias, {
          rotulo: (d) => d.dia.slice(8, 10) + '/' + d.dia.slice(5, 7),
          valor: (d) => Number(d.faturamento), fmt: brl,
          dica: (d) => `${d.dia.split('-').reverse().join('/')}: ${brl(d.faturamento)} · ${d.comandas} comandas`,
        })}</div>
      <div class="card"><h2>Movimento por hora</h2>
        ${faixaHoras.length ? grafico(faixaHoras, {
          rotulo: (h) => h.hora + 'h', valor: (h) => Number(h.vendas), fmt: brl,
          dica: (h) => `${h.hora}h–${h.hora + 1}h: ${brl(h.vendas)} · ${h.itens} itens`,
        }) : '<p class="muted">Sem vendas no período.</p>'}</div>
    </div>

    <div class="stack">
      ${tabela('produtos', 'Produtos mais vendidos', ['Produto', 'Qtd', 'Faturamento', '', 'Custo', 'Lucro'],
        top.map((t) => [t.produto, Number(t.quantidade),
          { html: brl(t.faturamento), csv: Number(t.faturamento) },
          { html: `<div class="hbar" style="width:${(t.faturamento / maxTop) * 100}%;min-width:2px"></div>`, csv: '' },
          { html: brl(t.custo), csv: Number(t.custo) }, { html: brl(t.lucro), csv: Number(t.lucro) }]), [1, 2, 4, 5])}

      <div class="grid grid-2" style="align-items:start">
        ${tabela('pagamentos', 'Formas de pagamento', ['Forma', 'Valor', '%', 'Qtd'],
          pags.map((p) => [nomesPag[p.forma] || p.forma, { html: brl(p.valor), csv: Number(p.valor) },
            { html: num((p.valor / totalPag) * 100, 1) + '%', csv: Number(((p.valor / totalPag) * 100).toFixed(1)) }, Number(p.qtd)]), [1, 2, 3])}
        ${tabela('garcons', 'Vendas por garçom', ['Garçom', 'Pedidos', 'Itens', 'Vendas'],
          garcons.map((g) => [g.garcom, Number(g.pedidos), Number(g.itens), { html: brl(g.vendas), csv: Number(g.vendas) }]), [1, 2, 3])}
      </div>

      ${tabela('insumos', 'Consumo de estoque no período', ['Insumo', 'Entradas', 'Vendido', 'Perdas', 'Ajustes', 'Saldo atual', 'Custo vendido'],
        consumo.map((c) => [c.insumo,
          { html: `${num(c.entradas, 3)} ${c.unidade}`, csv: Number(c.entradas) },
          { html: `${num(c.vendido, 3)} ${c.unidade}`, csv: Number(c.vendido) },
          { html: `${num(c.perdas, 3)} ${c.unidade}`, csv: Number(c.perdas) },
          { html: `${num(c.ajustes, 3)} ${c.unidade}`, csv: Number(c.ajustes) },
          { html: `${num(c.saldo_atual, 3)} ${c.unidade}`, csv: Number(c.saldo_atual) },
          { html: brl(c.custo_vendido), csv: Number(c.custo_vendido) }]), [1, 2, 3, 4, 5, 6])}

      ${tabela('dias', 'Tabela por dia', ['Dia', 'Faturamento', 'Comandas', 'Ticket médio'],
        dias.map((d) => [d.dia.split('-').reverse().join('/'), { html: brl(d.faturamento), csv: Number(d.faturamento) },
          Number(d.comandas), { html: brl(d.ticket_medio), csv: Number(d.ticket_medio) }]), [1, 2, 3])}
    </div>`;

  $$('[data-csv]').forEach((b) => b.addEventListener('click', () => baixarCSV(b.dataset.csv)));
  ligarDicas();
}

[$('#ini').value, $('#fim').value] = periodo('hoje');
carregar();
