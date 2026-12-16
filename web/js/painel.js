// Painel do dono: o que está acontecendo agora + como vai o mês.
// Tudo vem de leituras simples (sem função nova no banco): comandas, itens, estoque.
import { sb, $, $$, esc, brl, num, q, exigirLogin, hojeISO, minutosDesde, ico } from './core.js';

const { perfil } = await exigirLogin(['admin']);

const TZ = 'America/Sao_Paulo';
const MIN_ATRASO = 10;       // pedido no bar há 10+ min = atrasado
const HORAS_COMANDA = 4;     // comanda aberta há 4h+ = conferir
const MARGEM_BAIXA = 30;     // % abaixo disso merece aviso
const DIAS_RITMO = 14;       // consumo médio do estoque: últimos 14 dias

// ---------- datas (dia do Brasil) ----------
const diaBR = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: TZ });
const inicio = (dia) => new Date(`${dia}T00:00:00-03:00`).toISOString();
const somaDias = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const entre = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const MESES_LONGO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const diaCurto = (d) => `${Number(d.slice(8))} ${MESES[Number(d.slice(5, 7)) - 1]}`;
const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const diaSemana = (d) => new Date(`${d}T12:00:00Z`).getUTCDay();

function periodo(tipo) {
  const hoje = hojeISO();
  const mes1 = hoje.slice(0, 8) + '01';
  const fimAnt = somaDias(mes1, -1);
  const ant1 = fimAnt.slice(0, 8) + '01';
  if (tipo === '30') {
    const ini = somaDias(hoje, -29);
    return { ini, fim: hoje, pIni: somaDias(ini, -30), pFim: somaDias(ini, -1), nome: 'Últimos 30 dias', vs: 'vs. 30 dias antes' };
  }
  if (tipo === 'passado') {
    const fimAnt2 = somaDias(ant1, -1);
    return { ini: ant1, fim: fimAnt, pIni: fimAnt2.slice(0, 8) + '01', pFim: fimAnt2,
      nome: `${MESES_LONGO[Number(ant1.slice(5, 7)) - 1]} de ${ant1.slice(0, 4)}`, vs: 'vs. mês anterior' };
  }
  // este mês, comparado com o mesmo pedaço do mês passado (1 até o mesmo dia)
  const pFim = [somaDias(ant1, entre(mes1, hoje)), fimAnt].sort()[0];
  return { ini: mes1, fim: hoje, pIni: ant1, pFim, nome: `${MESES_LONGO[Number(hoje.slice(5, 7)) - 1]} até hoje`, vs: 'vs. mesmo período do mês passado' };
}

// Supabase entrega no máximo 1000 linhas por vez: busca em páginas
async function todas(fazer) {
  const out = [];
  for (let de = 0; ; de += 1000) {
    const l = await q(fazer().order('id').range(de, de + 999));
    out.push(...l);
    if (l.length < 1000) return out;
  }
}

// ---------- formatos ----------
const curto = (v) => {
  const a = Math.abs(v);
  if (a >= 1e6) return 'R$ ' + num(v / 1e6, 1) + ' mi';
  if (a >= 1000) return 'R$ ' + num(v / 1000, a >= 1e4 ? 0 : 1) + ' mil';
  return 'R$ ' + num(v, 0);
};
const inteiro = (v) => brl(v).replace(/,\d\d$/, '');
const pct = (v, d = 0) => num(v, d) + '%';
function delta(atual, antes, { inverso = false, pontos = false } = {}) {
  if (antes == null || (!antes && !pontos)) return '<span class="pk-delta neutro">sem base para comparar</span>';
  const d = pontos ? atual - antes : ((atual - antes) / Math.abs(antes)) * 100;
  if (!isFinite(d) || Math.abs(d) < 0.05) return '<span class="pk-delta neutro">igual ao período anterior</span>';
  const bom = inverso ? d < 0 : d > 0;
  return `<span class="pk-delta ${bom ? 'bom' : 'ruim'}">${d > 0 ? '↑' : '↓'} ${num(Math.abs(d), 1)}${pontos ? ' p.p.' : '%'}</span>`;
}
function qtd(v, un) {
  const n = Number(v);
  if (un === 'ml' && Math.abs(n) >= 1000) return num(n / 1000, 1) + ' L';
  if (un === 'g' && Math.abs(n) >= 1000) return num(n / 1000, 1) + ' kg';
  return num(n, un === 'un' ? 0 : 1) + ' ' + un;
}
// escala "redonda" para o eixo (0, 1,5 mil, 3 mil, 4,5 mil...)
function escala(max) {
  if (max <= 0) return [1, 0.25];
  const bruto = max / 4;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 1.5, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => p >= bruto);
  return [passo * 4, passo];
}

// ---------- estado ----------
let tipo = new URLSearchParams(location.hash.slice(1)).get('p') || 'mes';
const caixa = $('#painel');

$$('[data-p]').forEach((b) => {
  b.classList.toggle('ativo', b.dataset.p === tipo);
  b.addEventListener('click', () => {
    tipo = b.dataset.p;
    history.replaceState(null, '', '#p=' + tipo);
    $$('[data-p]').forEach((x) => x.classList.toggle('ativo', x === b));
    carregarPeriodo();
  });
});

// ---------- AO VIVO ----------
let vivo = null;
async function carregarVivo() {
  const hoje = hojeISO();
  const [abertas, mesas, fila, fechadas] = await Promise.all([
    q(sb.from('v_comandas_abertas').select('*')),
    q(sb.from('mesas').select('id').eq('ativa', true)),
    q(sb.from('pedidos').select('id,criado_em').in('status', ['novo', 'preparando'])
      .gte('criado_em', new Date(Date.now() - 12 * 3600e3).toISOString())),
    q(sb.from('comandas').select('total').eq('status', 'fechada').gte('fechada_em', inicio(hoje))),
  ]);
  vivo = {
    mesasOcup: new Set(abertas.filter((c) => c.mesa_id).map((c) => c.mesa_id)).size,
    mesasTotal: mesas.length,
    balcao: abertas.filter((c) => !c.mesa_id).length,
    emAberto: abertas.reduce((s, c) => s + Number(c.subtotal || 0), 0),
    contas: abertas.length,
    fila: fila.length,
    atrasados: fila.filter((p) => minutosDesde(p.criado_em) >= MIN_ATRASO).length,
    maisAntigo: fila.reduce((m, p) => Math.max(m, minutosDesde(p.criado_em)), 0),
    fechadoHoje: fechadas.reduce((s, c) => s + Number(c.total || 0), 0),
    contasHoje: fechadas.length,
    longas: abertas.filter((c) => minutosDesde(c.aberta_em) >= HORAS_COMANDA * 60),
  };
  renderVivo();
  if (dados) renderAvisos();
}

function renderVivo() {
  const v = vivo;
  const ocup = v.mesasTotal ? Math.round((v.mesasOcup / v.mesasTotal) * 100) : 0;
  $('#vivo').innerHTML = `
    <div class="vivo-topo"><span class="vivo-tag"><span class="pulse"></span>Agora · ao vivo</span>
      <span class="vivo-hora">atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>
    <div class="vivo-grade">
      <div class="vivo-cel"><span>Mesas ocupadas</span><b>${v.mesasOcup}<small> de ${v.mesasTotal}</small></b>
        <div class="vivo-barra"><div style="width:${ocup}%"></div></div>
        <em>${ocup}% do salão${v.balcao ? ` · ${v.balcao} no balcão` : ''}</em></div>
      <div class="vivo-cel"><span>Contas abertas</span><b>${inteiro(v.emAberto)}</b>
        <em>${v.contas} ${v.contas === 1 ? 'comanda' : 'comandas'} consumindo</em></div>
      <div class="vivo-cel ${v.atrasados ? 'alerta' : ''}"><span>Fila do bar</span><b>${v.fila}<small> ${v.fila === 1 ? 'pedido' : 'pedidos'}</small></b>
        <em>${v.atrasados ? `${v.atrasados} atrasado${v.atrasados > 1 ? 's' : ''} (${MIN_ATRASO}+ min)` : v.fila ? `mais antigo há ${v.maisAntigo} min` : 'tudo em dia'}</em></div>
      <div class="vivo-cel"><span>Fechado hoje</span><b>${inteiro(v.fechadoHoje)}</b>
        <em>${v.contasHoje} ${v.contasHoje === 1 ? 'conta paga' : 'contas pagas'}</em></div>
      <div class="vivo-cel destaque"><span>Previsto hoje</span><b>${inteiro(v.fechadoHoje + v.emAberto)}</b>
        <em>pago + o que está aberto</em></div>
    </div>`;
}

// ---------- PERÍODO ----------
let dados = null;
async function carregarPeriodo() {
  const P = periodo(tipo);
  caixa.classList.add('carregando-periodo');
  const hoje = hojeISO();
  const [comandas, itens, produtos, categorias, perfis, insumos, movs, [primeira]] = await Promise.all([
    todas(() => sb.from('comandas').select('id,total,subtotal,taxa_servico,desconto,fechada_em,garcom_id')
      .eq('status', 'fechada').gte('fechada_em', inicio(P.pIni)).lt('fechada_em', inicio(somaDias(P.fim, 1)))),
    todas(() => sb.from('itens_pedido').select('id,comanda_id,produto_id,produto_nome,quantidade,preco_unitario,custo_unitario,cancelado')
      .gte('criado_em', inicio(somaDias(P.pIni, -2))).lt('criado_em', inicio(somaDias(P.fim, 1)))),
    q(sb.from('produtos').select('*')),
    q(sb.from('categorias').select('id,nome,ordem')),
    q(sb.from('perfis').select('id,nome')),
    q(sb.from('insumos').select('*').eq('ativo', true)),
    todas(() => sb.from('movimentos_estoque').select('id,insumo_id,tipo,quantidade,criado_em')
      .in('tipo', ['saida_venda', 'estorno']).gte('criado_em', inicio(somaDias(hoje, -DIAS_RITMO))).lt('criado_em', inicio(hoje))),
    q(sb.from('comandas').select('fechada_em').eq('status', 'fechada').order('fechada_em').limit(1)),
  ]);
  // bar começou no meio do período anterior: comparar daria "+3.000%". Melhor não comparar.
  const semBase = !primeira || diaBR(primeira.fechada_em) > P.pIni;
  dados = { P, comandas, itens, produtos, categorias, perfis, insumos, movs, semBase };
  caixa.classList.remove('carregando-periodo');
  render();
}

// números de um conjunto de comandas fechadas
function contas(cs, itensPor) {
  const r = { fat: 0, sub: 0, desc: 0, taxa: 0, custo: 0, cancel: 0, n: cs.length, itens: 0 };
  for (const c of cs) {
    r.fat += Number(c.total || 0); r.sub += Number(c.subtotal || 0);
    r.desc += Number(c.desconto || 0); r.taxa += Number(c.taxa_servico || 0);
    for (const i of itensPor.get(c.id) || []) {
      if (i.cancelado) { r.cancel += i.quantidade * i.preco_unitario; continue; }
      r.custo += i.quantidade * Number(i.custo_unitario || 0);
      r.itens += i.quantidade;
    }
  }
  r.vendas = r.sub - r.desc;           // o que entrou pelos itens (sem a taxa de serviço)
  r.lucro = r.vendas - r.custo;        // lucro bruto
  r.margem = r.vendas > 0 ? (r.lucro / r.vendas) * 100 : 0;
  r.ticket = r.n ? r.fat / r.n : 0;
  r.cmv = r.vendas > 0 ? (r.custo / r.vendas) * 100 : 0;
  return r;
}

function render() {
  const { P, comandas, itens, produtos, categorias, perfis } = dados;
  const itensPor = new Map();
  for (const i of itens) (itensPor.get(i.comanda_id) || itensPor.set(i.comanda_id, []).get(i.comanda_id)).push(i);
  const dentro = (c, a, b) => { const d = diaBR(c.fechada_em); return d >= a && d <= b; };
  const cur = comandas.filter((c) => dentro(c, P.ini, P.fim));
  const ant = comandas.filter((c) => dentro(c, P.pIni, P.pFim));
  const A = contas(cur, itensPor);
  const B = dados.semBase ? new Proxy({}, { get: () => null }) : contas(ant, itensPor);
  dados.A = A;

  $('#periodo-nome').textContent = `${P.nome} · ${diaCurto(P.ini)} a ${diaCurto(P.fim)} · ${P.vs}`;

  // KPIs
  const baixos = classificarEstoque().filter((x) => x.nivel !== 'olho').length;
  const kpi = (rot, val, extra, cls = '') => `<div class="pk ${cls}"><div class="pk-rot">${rot}</div><div class="pk-val">${val}</div><div class="pk-extra">${extra}</div></div>`;
  $('#kpis').innerHTML = [
    kpi('Faturamento', inteiro(A.fat), `${delta(A.fat, B.fat)} <span>${B.fat ? 'antes ' + curto(B.fat) : ''}</span>`, 'destaque'),
    kpi('Lucro bruto', inteiro(A.lucro), `${delta(A.lucro, B.lucro)} <span>margem ${pct(A.margem)}</span>`),
    kpi('Custo da mercadoria', inteiro(A.custo), `${delta(A.cmv, B.cmv, { inverso: true, pontos: true })} <span>${pct(A.cmv)} das vendas</span>`),
    kpi('Contas pagas', num(A.n), `${delta(A.n, B.n)} <span>${num(A.itens)} itens</span>`),
    kpi('Tíquete médio', brl(A.ticket), `${delta(A.ticket, B.ticket)} <span>por conta</span>`),
    kpi('Itens a repor', String(baixos).padStart(2, '0'), `<span class="${baixos ? 'pk-alerta' : ''}">${baixos ? 'abaixo do mínimo ou acabando' : 'estoque em dia'}</span>`),
  ].join('');

  // por dia: custo + lucro = vendas
  const porDia = new Map();
  for (let d = P.ini; d <= P.fim; d = somaDias(d, 1)) porDia.set(d, { dia: d, vendas: 0, custo: 0, fat: 0, n: 0 });
  for (const c of cur) {
    const x = porDia.get(diaBR(c.fechada_em));
    if (!x) continue;
    const r = contas([c], itensPor);
    x.vendas += r.vendas; x.custo += r.custo; x.fat += r.fat; x.n += 1;
  }
  const dias = [...porDia.values()];
  $('#grafico-dia').innerHTML = graficoDias(dias);
  $('#semana').innerHTML = graficoSemana(dias);

  // categorias e produtos (itens das contas do período)
  const prodPor = new Map(produtos.map((p) => [p.id, p]));
  const catPor = new Map(categorias.map((c) => [c.id, c]));
  const vendidos = cur.flatMap((c) => (itensPor.get(c.id) || []).filter((i) => !i.cancelado));
  const agrupa = (chave) => {
    const m = new Map();
    for (const i of vendidos) {
      const k = chave(i);
      const g = m.get(k) || m.set(k, { nome: k, vendas: 0, custo: 0, qtd: 0 }).get(k);
      g.vendas += i.quantidade * i.preco_unitario; g.custo += i.quantidade * Number(i.custo_unitario || 0); g.qtd += i.quantidade;
    }
    return [...m.values()].map((g) => ({ ...g, lucro: g.vendas - g.custo, margem: g.vendas ? ((g.vendas - g.custo) / g.vendas) * 100 : 0 }));
  };
  const cats = agrupa((i) => catPor.get(prodPor.get(i.produto_id)?.categoria_id)?.nome || 'Sem categoria').sort((a, b) => b.vendas - a.vendas);
  $('#categorias').innerHTML = blocoCategorias(cats);
  const prods = agrupa((i) => i.produto_nome);
  $('#produtos').innerHTML = blocoProdutos(prods);

  // equipe
  const nomes = new Map(perfis.map((p) => [p.id, p.nome]));
  const eq = new Map();
  for (const c of cur) {
    const g = eq.get(c.garcom_id) || eq.set(c.garcom_id, { nome: nomes.get(c.garcom_id) || '(removido)', fat: 0, n: 0 }).get(c.garcom_id);
    g.fat += Number(c.total || 0); g.n += 1;
  }
  $('#equipe').innerHTML = blocoEquipe([...eq.values()].sort((a, b) => b.fat - a.fat));

  dados.prods = prods;
  renderEstoque();
  renderAvisos();
  ligarDicas();
}

// ---------- gráficos ----------
function graficoDias(dias) {
  const max = Math.max(...dias.map((d) => Math.max(d.vendas, d.custo)), 0);
  const [topo, passo] = escala(max);
  const melhor = dias.reduce((m, d) => (d.vendas > (m?.vendas ?? 0) ? d : m), null);
  const pular = Math.ceil(dias.length / 10);
  const hoje = hojeISO();
  const ticks = [4, 3, 2, 1, 0].map((k) => k * passo);
  if (!max) return `<div class="pc-vazio">Nenhuma conta fechada no período.</div>`;
  return `<div class="pc">
    <div class="pc-escala">${ticks.map((t) => `<span>${curto(t)}</span>`).join('')}</div>
    <div class="pc-area">
      <div class="pc-linhas">${ticks.map(() => '<i></i>').join('')}</div>
      <div class="pc-barras" style="--n:${dias.length}">${dias.map((d) => {
        const lucro = Math.max(0, d.vendas - d.custo);
        const m = d.vendas ? ((d.vendas - d.custo) / d.vendas) * 100 : 0;
        const dica = d.n ? `${diaCurto(d.dia)} (${SEMANA[diaSemana(d.dia)]})\nVendas ${brl(d.vendas)}\nCusto ${brl(d.custo)}\nLucro ${brl(d.vendas - d.custo)} · margem ${pct(m)}\n${d.n} ${d.n === 1 ? 'conta' : 'contas'}`
          : `${diaCurto(d.dia)} (${SEMANA[diaSemana(d.dia)]})\nSem vendas`;
        return `<div class="pc-col ${d === melhor ? 'melhor' : ''} ${d.dia === hoje ? 'hoje' : ''}" data-tip="${esc(dica)}">
          ${d === melhor ? `<span class="pc-valor">${curto(d.vendas)}</span>` : ''}
          <div class="pc-pilha" style="height:${(d.vendas / topo) * 100}%">
            <div class="pc-lucro" style="flex:${lucro}"></div><div class="pc-custo" style="flex:${Math.min(d.custo, d.vendas)}"></div></div>
        </div>`;
      }).join('')}</div>
    </div>
    <div></div>
    <div class="pc-eixo" style="--n:${dias.length}">${dias.map((d, i) => `<span>${i % pular === 0 || d.dia === hoje ? (dias.length > 10 ? Number(d.dia.slice(8)) : diaCurto(d.dia)) : ''}</span>`).join('')}</div>
  </div>`;
}

function graficoSemana(dias) {
  const sem = SEMANA.map((nome, i) => ({ nome, tot: 0, n: 0, i }));
  for (const d of dias) { if (d.dia > hojeISO()) continue; sem[diaSemana(d.dia)].tot += d.fat; sem[diaSemana(d.dia)].n += 1; }
  sem.forEach((s) => { s.media = s.n ? s.tot / s.n : 0; });
  const max = Math.max(...sem.map((s) => s.media), 0) || 1;
  const top = sem.reduce((m, s) => (s.media > m.media ? s : m), sem[0]);
  const ordem = [1, 2, 3, 4, 5, 6, 0].map((i) => sem[i]); // seg → dom
  return `<div class="sem">${ordem.map((s) => `<div class="sem-col ${s === top && s.media ? 'melhor' : ''}" data-tip="${esc(`${s.nome}: média de ${brl(s.media)} por dia (${s.n} ${s.n === 1 ? 'dia' : 'dias'})`)}">
      <span class="sem-val">${s.media ? (s.media >= 1000 ? num(s.media / 1000, 1) + 'k' : num(s.media, 0)) : '–'}</span>
      <div class="sem-trilha"><div style="height:${(s.media / max) * 100}%"></div></div>
      <span class="sem-dia">${s.nome}</span></div>`).join('')}</div>
    <p class="nota">Faturamento médio por dia da semana, no período.</p>`;
}

function blocoCategorias(cats) {
  const total = cats.reduce((s, c) => s + c.vendas, 0) || 1;
  const max = Math.max(...cats.map((c) => c.vendas), 1);
  if (!cats.length) return '<div class="pc-vazio">Sem vendas no período.</div>';
  return cats.map((c) => `<div class="cat" data-tip="${esc(`${c.nome}\nVendas ${brl(c.vendas)}\nCusto ${brl(c.custo)}\nLucro ${brl(c.lucro)} · margem ${pct(c.margem)}\n${num(c.qtd)} itens`)}">
      <div class="cat-topo"><b>${esc(c.nome)}</b><span>${pct((c.vendas / total) * 100)} · ${inteiro(c.vendas)}</span></div>
      <div class="cat-trilha"><div class="cat-barra" style="width:${(c.vendas / max) * 100}%">
        <div class="pc-lucro" style="flex:${Math.max(0, c.lucro)}"></div><div class="pc-custo" style="flex:${c.custo}"></div></div></div>
      <div class="cat-pe"><span>lucro ${inteiro(c.lucro)}</span><span class="${c.margem < MARGEM_BAIXA ? 'ruim' : ''}">margem ${pct(c.margem)}</span></div>
    </div>`).join('') + '<p class="nota">Participação nas vendas do período. Dourado = lucro, azul = custo.</p>';
}

let ordemProd = 'lucro';
function blocoProdutos(prods) {
  const lista = [...prods].sort((a, b) => b[ordemProd] - a[ordemProd]).slice(0, 8);
  const max = Math.max(...lista.map((p) => p.vendas), 1);
  if (!lista.length) return '<div class="pc-vazio">Sem vendas no período.</div>';
  return `<div class="tabs mini" id="ordem-prod">
      ${[['lucro', 'Mais lucro'], ['vendas', 'Mais vendas'], ['qtd', 'Mais pedidos']].map(([k, t]) => `<button data-ordem="${k}" class="${k === ordemProd ? 'ativo' : ''}">${t}</button>`).join('')}</div>
    <div class="prods">${lista.map((p, i) => `<div class="prod" data-tip="${esc(`${p.nome}\n${num(p.qtd)} vendidos\nVendas ${brl(p.vendas)}\nCusto ${brl(p.custo)}\nLucro ${brl(p.lucro)} · margem ${pct(p.margem)}`)}">
      <span class="prod-pos">${i + 1}</span>
      <div class="prod-meio"><div class="prod-nome"><b>${esc(p.nome)}</b><span>${num(p.qtd)} un</span></div>
        <div class="cat-trilha"><div class="cat-barra" style="width:${(p.vendas / max) * 100}%">
          <div class="pc-lucro" style="flex:${Math.max(0, p.lucro)}"></div><div class="pc-custo" style="flex:${p.custo}"></div></div></div></div>
      <div class="prod-num"><b>${inteiro(p[ordemProd === 'qtd' ? 'lucro' : ordemProd])}</b>
        <span class="${p.margem < MARGEM_BAIXA ? 'ruim' : ''}">${ordemProd === 'vendas' ? 'lucro ' + inteiro(p.lucro) : 'margem ' + pct(p.margem)}</span></div>
    </div>`).join('')}</div>`;
}

function blocoEquipe(eq) {
  if (!eq.length) return '<div class="pc-vazio">Sem contas no período.</div>';
  const max = Math.max(...eq.map((g) => g.fat), 1);
  return eq.slice(0, 6).map((g) => `<div class="eq">
      <div class="cat-topo"><b>${esc(g.nome)}</b><span>${inteiro(g.fat)}</span></div>
      <div class="cat-trilha"><div class="eq-barra" style="width:${(g.fat / max) * 100}%"></div></div>
      <div class="cat-pe"><span>${g.n} ${g.n === 1 ? 'conta' : 'contas'}</span><span>tíquete ${brl(g.fat / g.n)}</span></div>
    </div>`).join('') + '<p class="nota">Contas fechadas por garçom, no período.</p>';
}

// ---------- estoque: urgente, repor, de olho ----------
function classificarEstoque() {
  if (!dados) return [];
  const gasto = new Map();
  for (const m of dados.movs) gasto.set(m.insumo_id, (gasto.get(m.insumo_id) || 0) - Number(m.quantidade));
  return dados.insumos.map((i) => {
    const saldo = Number(i.quantidade), min = Number(i.estoque_minimo || 0);
    const porDia = Math.max(0, (gasto.get(i.id) || 0) / DIAS_RITMO);
    const dura = porDia > 0 ? Math.max(0, saldo) / porDia : Infinity;
    let nivel = null, motivo = '';
    if (saldo <= 0) { nivel = 'urgente'; motivo = 'Acabou'; }
    else if (min && saldo < min * 0.5) { nivel = 'urgente'; motivo = 'Menos da metade do mínimo'; }
    else if (dura <= 2) { nivel = 'urgente'; motivo = 'Acaba em até 2 dias'; }
    else if (min && saldo < min) { nivel = 'repor'; motivo = 'Abaixo do mínimo'; }
    else if (dura <= 5) { nivel = 'repor'; motivo = 'Acaba nesta semana'; }
    else if ((min && saldo < min * 1.5) || dura <= 10) { nivel = 'olho'; motivo = 'Perto do mínimo'; }
    // sugestão: cobrir 2× o mínimo ou 10 dias de consumo, o que for maior
    const alvo = Math.max(min * 2, porDia * 10);
    const comprar = Math.max(0, alvo - Math.max(0, saldo));
    return { ...i, saldo, min, porDia, dura, nivel, motivo, comprar };
  }).filter((x) => x.nivel);
}

function renderEstoque() {
  const lista = classificarEstoque();
  const ordem = { urgente: 0, repor: 1, olho: 2 };
  lista.sort((a, b) => ordem[a.nivel] - ordem[b.nivel] || a.dura - b.dura || a.saldo / (a.min || 1) - b.saldo / (b.min || 1));
  const grupos = [
    ['urgente', 'Urgente', 'Repor hoje: acabou, está muito abaixo do mínimo ou acaba em até 2 dias.'],
    ['repor', 'Repor em breve', 'Abaixo do mínimo ou acaba nesta semana.'],
    ['olho', 'Fica de olho', 'Ainda dá, mas está chegando perto.'],
  ];
  const conta = (n) => lista.filter((x) => x.nivel === n).length;
  $('#estoque-resumo').innerHTML = grupos.map(([n, t]) => `<span class="est-chip ${n}"><b>${conta(n)}</b> ${t.toLowerCase()}</span>`).join('');
  if (!lista.length) {
    $('#estoque').innerHTML = `<div class="pc-vazio ok">${ico('check')} Estoque em dia. Nada abaixo do mínimo.</div>`;
    return;
  }
  const dura = (x) => (x.dura === Infinity ? '<span class="subtle">sem saída</span>'
    : x.dura < 1 ? '<b class="ruim">hoje</b>' : `~${num(x.dura, 0)} ${Math.round(x.dura) === 1 ? 'dia' : 'dias'}`);
  $('#estoque').innerHTML = `<div class="est-tabela" role="table">
    <div class="est-linha est-cab" role="row"><span>Item</span><span>Saldo</span><span>Mínimo</span><span>Gasto/dia</span><span>Dura</span><span>Comprar</span><span>Situação</span></div>
    ${grupos.filter(([n]) => conta(n)).map(([n, t, sub]) => `
      <div class="est-grupo ${n}"><b>${t}</b><span>${sub}</span></div>
      ${lista.filter((x) => x.nivel === n).map((x) => `<div class="est-linha" role="row">
        <span class="est-nome"><b>${esc(x.nome)}</b><small>${esc(x.motivo)}</small></span>
        <span data-r="Saldo"><b class="${x.saldo <= 0 ? 'ruim' : ''}">${qtd(Math.max(0, x.saldo), x.unidade)}</b></span>
        <span data-r="Mínimo">${qtd(x.min, x.unidade)}</span>
        <span data-r="Gasto/dia">${x.porDia ? qtd(x.porDia, x.unidade) : '–'}</span>
        <span data-r="Dura">${dura(x)}</span>
        <span data-r="Comprar">${x.comprar ? '~' + qtd(Math.ceil(x.comprar), x.unidade) : '–'}</span>
        <span><span class="sit ${n}">${n === 'urgente' ? 'Crítico' : n === 'repor' ? 'Reposição' : 'Atenção'}</span></span>
      </div>`).join('')}`).join('')}
  </div>`;
}

// ---------- avisos ----------
function renderAvisos() {
  if (!dados?.A) return;
  const av = [];
  const est = classificarEstoque();
  const urg = est.filter((x) => x.nivel === 'urgente'), rep = est.filter((x) => x.nivel === 'repor');
  const nomes = (l) => l.slice(0, 3).map((x) => x.nome).join(', ') + (l.length > 3 ? ` e mais ${l.length - 3}` : '');
  if (urg.length) av.push(['urgente', 'box', `${urg.length} ${urg.length === 1 ? 'item acabando' : 'itens acabando'}`, nomes(urg), '#reposicao']);
  if (vivo?.atrasados) av.push(['urgente', 'clock', `${vivo.atrasados} ${vivo.atrasados === 1 ? 'pedido atrasado' : 'pedidos atrasados'} no bar`, `O mais antigo espera há ${vivo.maisAntigo} min.`, 'bar.html']);
  if (rep.length) av.push(['atencao', 'cart', `${rep.length} ${rep.length === 1 ? 'item' : 'itens'} para repor em breve`, nomes(rep), '#reposicao']);
  if (vivo?.longas.length) av.push(['atencao', 'receipt', `${vivo.longas.length} ${vivo.longas.length === 1 ? 'conta aberta' : 'contas abertas'} há ${HORAS_COMANDA}h ou mais`,
    vivo.longas.slice(0, 3).map((c) => (c.mesa_numero ? `Mesa ${c.mesa_numero}` : c.cliente_nome || 'Balcão')).join(', ') + '. Confira se não ficou esquecida.', 'garcom.html']);
  const ativos = dados.produtos.filter((p) => p.ativo);
  const semCusto = ativos.filter((p) => p.custo === null || p.custo === undefined);
  if (semCusto.length) av.push(['atencao', 'money', `${semCusto.length} ${semCusto.length === 1 ? 'produto sem custo' : 'produtos sem custo'}`, 'Sem custo, o lucro fica maior do que é de verdade.', 'admin.html#aba=cardapio']);
  const fracos = (dados.prods || []).filter((p) => p.vendas > 0 && p.margem < MARGEM_BAIXA).sort((a, b) => a.margem - b.margem);
  if (fracos.length) av.push(['atencao', 'percent', `Margem baixa: ${fracos.slice(0, 2).map((p) => p.nome).join(', ')}`,
    `Abaixo de ${MARGEM_BAIXA}% de margem. Reveja o preço ou o custo.`, 'admin.html#aba=cardapio']);
  const A = dados.A;
  if (A.vendas && A.cancel / (A.vendas + A.cancel) > 0.03) av.push(['info', 'x', `Cancelamentos em ${pct((A.cancel / (A.vendas + A.cancel)) * 100, 1)} das vendas`, `${brl(A.cancel)} cancelados no período.`, 'historico.html']);
  if (A.desc && A.desc / (A.sub || 1) > 0.05) av.push(['info', 'percent', `Descontos em ${pct((A.desc / A.sub) * 100, 1)} das vendas`, `${brl(A.desc)} dados de desconto no período.`, 'historico.html']);

  const n = { urgente: 0, atencao: 0, info: 0 };
  av.forEach(([nv]) => { n[nv] += 1; });
  $('#avisos-cont').innerHTML = n.urgente ? `<span class="sit urgente">${n.urgente} urgente${n.urgente > 1 ? 's' : ''}</span>`
    : n.atencao ? `<span class="sit repor">${n.atencao} para ver</span>` : '<span class="sit ok">tudo certo</span>';
  $('#avisos').innerHTML = av.length ? av.map(([nv, icone, titulo, txt, link]) => `<a class="aviso ${nv}" href="${link}">
      <span class="aviso-ico">${ico(icone, 'sm')}</span>
      <span class="aviso-txt"><b>${esc(titulo)}</b><span>${esc(txt)}</span></span>
      <svg class="i sm aviso-seta" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></a>`).join('')
    : `<div class="pc-vazio ok">${ico('check')} Nenhum aviso agora. Tudo certo.</div>`;
}

// ---------- dicas (passar o mouse / tocar) ----------
const tip = $('#tip');
function ligarDicas() {
  $$('[data-tip]').forEach((el) => {
    if (el.dataset.ligado) return;
    el.dataset.ligado = 1;
    const mostrar = (x, y) => {
      tip.textContent = el.dataset.tip;
      tip.classList.remove('hidden');
      tip.style.left = Math.max(8, Math.min(x + 12, innerWidth - tip.offsetWidth - 8)) + 'px';
      tip.style.top = Math.max(8, y - tip.offsetHeight - 10) + 'px';
    };
    el.addEventListener('mousemove', (e) => mostrar(e.clientX, e.clientY));
    el.addEventListener('mouseleave', () => tip.classList.add('hidden'));
    el.addEventListener('touchstart', (e) => { const t = e.touches[0]; mostrar(t.clientX, t.clientY); setTimeout(() => tip.classList.add('hidden'), 2500); }, { passive: true });
  });
}

caixa.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ordem]');
  if (!b || !dados?.prods) return;
  ordemProd = b.dataset.ordem;
  $('#produtos').innerHTML = blocoProdutos(dados.prods);
  ligarDicas();
});

// ---------- tempo real: o "ao vivo" se atualiza sozinho ----------
let timer;
const recarregarVivo = () => { clearTimeout(timer); timer = setTimeout(carregarVivo, 500); };
sb.channel('painel-' + perfil.bar_id)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `bar_id=eq.${perfil.bar_id}` }, recarregarVivo)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'comandas', filter: `bar_id=eq.${perfil.bar_id}` }, recarregarVivo)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'itens_pedido', filter: `bar_id=eq.${perfil.bar_id}` }, recarregarVivo)
  .subscribe();
setInterval(carregarVivo, 30000);         // rede de segurança
setInterval(carregarPeriodo, 10 * 60000); // números do mês: a cada 10 min

await Promise.all([carregarVivo(), carregarPeriodo()]);
