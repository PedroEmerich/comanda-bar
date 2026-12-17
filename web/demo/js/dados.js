// Gera os dados de demonstração (o supabase/seed_demo.sql é a versão antiga, com cardápio genérico).
// Bar "Marujo Bar e Adega", equipe, cardápio do Marujo com fotos, estoque, 62 dias de vendas (dá para comparar com o mês anterior)
// e, agora, mesas ocupadas com pedidos esperando na tela do bar.
import { MIN, H, D, diaBR, meiaNoiteBR, r2, r4, aplicarMovimento } from './util.js';
import { CATEGORIAS, INSUMOS, PRODUTOS, OBS } from './catalogo.js';

export const EQUIPE = [
  // id, nome, papel
  ['rafael', 'Rafael Souza', 'admin'],
  ['ana', 'Ana Lima', 'garcom'],
  ['bruno', 'Bruno Costa', 'garcom'],
  ['carla', 'Carla Mendes', 'garcom'],
  ['diego', 'Diego Alves', 'bar'],
  ['elisa', 'Elisa Rocha', 'caixa'],
  ['felipe', 'Felipe Nunes', 'pendente'],
];
export const GARCONS = ['ana', 'bruno', 'carla'];

// cardápio, insumos e ficha técnica: catálogo do Marujo (catalogo.js)
export const foto = (arq) => (arq ? `../${arq}` : null);

// Observação que combina com o produto (nada de "pouco açúcar" na cerveja)
export function obsPara(categoria, produto, sortear) {
  const opcoes = OBS[categoria] || ['capricha'];
  return opcoes[Math.floor(sortear() * opcoes.length)];
}

export const CLIENTES = ['João', 'Marina', 'Pedro', 'Luiza', 'Gustavo', 'Bia', 'Thiago', 'Camila', 'Rodrigo', 'Fernanda'];
const COMANDAS_POR_DIA = [22, 9, 11, 15, 26, 42, 38]; // dom..sáb

// sorteio com semente fixa (mulberry32)
function sorteador(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gerarDados(agora = Date.now()) {
  const r = sorteador(42);
  const pega = (lista) => lista[Math.floor(r() * lista.length)];
  const iso = (ms) => new Date(ms).toISOString();
  const cont = {};
  const id = (p) => p + (cont[p] = (cont[p] || 0) + 1);
  const BAR = 'bar1';
  const ADMIN = 'rafael';
  const CAIXA = 'elisa';

  const T = {
    bares: [], perfis: [], mesas: [], categorias: [], produtos: [], insumos: [], ficha_tecnica: [],
    comandas: [], pedidos: [], itens_pedido: [], movimentos_estoque: [], pagamentos: [],
  };

  const mover = (ins, tipo, quantidade, extra = {}) => {
    const m = { id: id('mv'), insumo_id: ins.id, tipo, quantidade, ...extra };
    T.movimentos_estoque.push(m);
    aplicarMovimento(ins, m);
  };

  T.bares.push({ id: BAR, nome: 'Marujo Bar e Adega', codigo_convite: 'MRJ4K9', taxa_servico: 10, criado_em: iso(agora - 85 * D) });
  for (const [pid, nome, papel] of EQUIPE) {
    T.perfis.push({ id: pid, bar_id: BAR, nome, papel, ativo: true, criado_em: iso(agora - 80 * D) });
  }

  for (let n = 1; n <= 18; n++) {
    T.mesas.push({ id: 'm' + n, bar_id: BAR, numero: n, nome: n >= 17 ? 'Mezanino' : n >= 13 ? 'Varanda' : null, ativa: n !== 18 });
  }
  const mesasAtivas = T.mesas.filter((m) => m.ativa);

  CATEGORIAS.forEach((nome, i) => T.categorias.push({ id: 'cat' + (i + 1), bar_id: BAR, nome, ordem: i + 1 }));
  const catId = (nome) => T.categorias.find((c) => c.nome === nome).id;

  // ---------- estoque: insumos + compra inicial ----------
  const insumo = {};
  for (const [nome, unidade, minimo] of INSUMOS) {
    const ins = { id: id('in'), bar_id: BAR, nome, unidade, quantidade: 0, estoque_minimo: minimo,
      custo_unitario: 0, ativo: true, criado_em: iso(agora - 80 * D) };
    T.insumos.push(ins);
    insumo[nome] = ins;
  }

  // ---------- cardápio + ficha técnica ----------
  const fichaDe = {}, catDe = {};
  const pesos = [];
  for (const x of PRODUTOS) {
    const p = { id: id('pr'), bar_id: BAR, categoria_id: catId(x.categoria), nome: x.nome, descricao: x.descricao, preco: x.preco,
      custo: x.custo, foto_url: foto(x.foto), ativo: true, vai_pro_bar: x.vaiProBar, criado_em: iso(agora - 80 * D) };
    T.produtos.push(p);
    catDe[p.id] = x.categoria;
    pesos.push({ p, peso: x.peso });
    fichaDe[p.id] = Object.entries(x.ficha).map(([ins, q]) => {
      if (!insumo[ins]) throw new Error('Insumo sem cadastro: ' + ins);
      return { insumo: insumo[ins], q };
    });
    for (const f of fichaDe[p.id]) T.ficha_tecnica.push({ bar_id: BAR, produto_id: p.id, insumo_id: f.insumo.id, quantidade: f.q });
  }
  // produto fora de linha (sai do cardápio, aparece na gestão)
  T.produtos.push({ id: id('pr'), bar_id: BAR, categoria_id: catId('Drinks'), nome: 'Caipiroska de morango', descricao: 'Fora de linha',
    preco: 32, custo: null, foto_url: '../img/produtos/caipiroska-morango.jpg', ativo: false, vai_pro_bar: true, criado_em: iso(agora - 80 * D) });

  // sorteio ponderado: mais vendido sai mais
  pesos.sort((a, b) => b.peso - a.peso || a.p.nome.localeCompare(b.p.nome));
  const pesoTotal = pesos.reduce((s, x) => s + x.peso, 0);
  const sortearProduto = () => {
    let alvo = r() * pesoTotal;
    for (const x of pesos) { alvo -= x.peso; if (alvo <= 0) return x.p; }
    return pesos[pesos.length - 1].p;
  };

  // ---------- vendas ----------
  const consumoDia = {}; // dia -> insumo_id -> { q, ultimo }: baixa de estoque das contas fechadas, somada por dia
  const baixarItem = (item, aberta, garcom) => {
    for (const f of fichaDe[item.produto_id] || []) {
      const q = f.q * item.quantidade;
      if (aberta) {
        // conta aberta: um movimento por item (permite estornar ao cancelar)
        mover(f.insumo, 'saida_venda', -q, { item_pedido_id: item.id, usuario_id: garcom, observacao: 'Venda', criado_em: item.criado_em });
      } else if (!item.cancelado) {
        // últimos 15 dias: uma baixa por dia (o painel usa); antes disso, uma por semana (cabe no navegador)
        const idade = agora - Date.parse(item.criado_em);
        const dia = idade > 15 * D ? 'sem' + Math.floor(idade / (7 * D)) : diaBR(item.criado_em);
        const c = ((consumoDia[dia] ||= {})[f.insumo.id] ||= { ins: f.insumo, q: 0, ultimo: item.criado_em });
        c.q += q;
        if (item.criado_em > c.ultimo) c.ultimo = item.criado_em;
      }
    }
  };

  const novaComanda = (dados) => {
    const c = { id: id('c'), bar_id: BAR, status: 'aberta', subtotal: 0, taxa_servico: 0, desconto: 0, total: 0, ...dados };
    T.comandas.push(c);
    return c;
  };
  const novoPedido = (comanda, garcom, status, t, extra = {}) => {
    const p = { id: id('pd'), bar_id: BAR, comanda_id: comanda.id, garcom_id: garcom, numero: 0, status,
      criado_em: iso(t), atualizado_em: iso(t), ...extra };
    T.pedidos.push(p);
    return p;
  };
  const novoItem = (pedido, prod, quantidade, t, extra = {}) => {
    const it = { id: id('it'), pedido_id: pedido.id, comanda_id: pedido.comanda_id, produto_id: prod.id, produto_nome: prod.nome,
      quantidade, preco_unitario: prod.preco, custo_unitario: r4(prod.custo || 0), criado_em: iso(t), ...extra };
    T.itens_pedido.push(it);
    return it;
  };

  const hoje = diaBR(agora);
  for (let k = 62; k >= 0; k--) {
    const dia = diaBR(meiaNoiteBR(hoje) - k * D + 12 * H);
    const dow = new Date(`${dia}T12:00:00Z`).getUTCDay();
    let nComandas = Math.round(COMANDAS_POR_DIA[dow] * (0.8 + r() * 0.4));
    let ini = 0, janela = 0;
    if (k === 0) { // hoje: o que já fechou desde que a casa abriu (17h); antes disso, as últimas horas
      const abriu = meiaNoiteBR(hoje) + 17 * H;
      ini = agora - abriu > 80 * MIN ? abriu : Math.max(meiaNoiteBR(hoje), agora - 9 * H);
      janela = agora - 60 * MIN - ini;
      nComandas = janela > 30 * MIN ? Math.max(10, Math.round(nComandas * Math.min(1, janela / (6 * H)))) : 0;
    }

    for (let i = 0; i < nComandas; i++) {
      // abre entre 17h e 0h30 (mais gente entre 20h e 23h)
      const abre = k === 0 ? ini + r() * 0.6 * janela
        : meiaNoiteBR(dia) + 17 * H + (r() ** 0.8 * 0.5 + r() * 0.5) * 7.5 * H;
      if (abre > agora - 20 * MIN) continue; // logo depois da meia-noite: essa ainda não abriu
      const garcom = GARCONS[Math.floor(r() ** 1.3 * 3)];
      const mesa = r() < 0.18 ? null : pega(mesasAtivas);
      const com = novaComanda({ mesa_id: mesa?.id || null, cliente_nome: mesa ? null : pega(CLIENTES), garcom_id: garcom, aberta_em: iso(abre) });

      const itensCom = [];
      let t = abre + 3 * MIN;
      const nPed = 1 + Math.floor(r() ** 1.4 * 4);
      for (let j = 0; j < nPed; j++) {
        if (j > 0 && t > agora - 10 * MIN) break; // pedido que seria no futuro
        const ped = novoPedido(com, garcom, 'entregue', t, { atualizado_em: iso(Math.min(t + 8 * MIN, agora)) });
        const nIt = 1 + Math.floor(r() ** 1.6 * 4);
        for (let x = 0; x < nIt; x++) {
          const prod = sortearProduto();
          const cancelado = r() < 0.02;
          const qtd = r() < 0.25 ? 2 : r() < 0.05 ? 3 : 1;
          const extra = {};
          if (r() < 0.08) extra.observacao = obsPara(catDe[prod.id], prod.nome, r);
          if (cancelado) Object.assign(extra, { cancelado: true, cancelado_em: iso(t + 2 * MIN), cancelado_por: CAIXA, motivo_cancel: 'Cliente desistiu' });
          itensCom.push(novoItem(ped, prod, qtd, t, extra));
        }
        t += 12 * MIN + r() * 35 * MIN;
      }

      // fecha a conta
      const fecha = Math.min(t + r() * 25 * MIN, agora - 6 * MIN);
      const aberta = false; // histórico fecha todo; as contas abertas de agora são montadas abaixo
      itensCom.forEach((it) => baixarItem(it, aberta, garcom));
      if (aberta) {
        for (const it of itensCom.filter((x) => x.cancelado)) { // devolve o estoque do item cancelado
          for (const m of T.movimentos_estoque.filter((x) => x.item_pedido_id === it.id && x.tipo === 'saida_venda')) {
            mover(T.insumos.find((x) => x.id === m.insumo_id), 'estorno', -m.quantidade,
              { item_pedido_id: it.id, usuario_id: CAIXA, observacao: 'Cancelamento: Cliente desistiu', criado_em: it.cancelado_em });
          }
        }
        continue; // ainda aberta
      }
      const sub = r2(itensCom.filter((x) => !x.cancelado).reduce((s, x) => s + x.quantidade * x.preco_unitario, 0));
      if (sub === 0) {
        Object.assign(com, { status: 'cancelada', fechada_em: iso(fecha), fechada_por: CAIXA });
        T.pedidos.filter((p) => p.comanda_id === com.id).forEach((p) => { p.status = 'cancelado'; });
        continue;
      }
      const taxa = r() < 0.85 ? r2(sub * 0.10) : 0;
      const desconto = r() < 0.06 ? Math.round(sub * 0.10) : 0;
      const total = r2(sub + taxa - desconto);
      const forma = r() < 0.45 ? 'pix' : r() < 0.45 ? 'credito' : r() < 0.65 ? 'debito' : 'dinheiro';
      const pagar = (f, valor) => T.pagamentos.push({ id: id('pg'), comanda_id: com.id, forma: f, valor, usuario_id: garcom, criado_em: iso(fecha) });
      if (r() < 0.2 && total > 40) {
        const parte = r2(total * (0.3 + r() * 0.4));
        pagar(forma, parte);
        pagar(forma === 'pix' ? 'credito' : 'pix', r2(total - parte));
      } else {
        pagar(forma, total);
      }
      Object.assign(com, { status: 'fechada', subtotal: sub, taxa_servico: taxa, desconto, total,
        fechada_em: iso(fecha), fechada_por: r() < 0.3 ? CAIXA : garcom });
    }
  }

  // ---------- agora: salão com metade das mesas ocupadas, 3 comandas de balcão e a tela do bar cheia ----------
  // Tela do bar: só drinks e doses. Comida e geladeira já foram entregues nos pedidos anteriores.
  const doGrupo = (cats) => pesos.filter((x) => cats.includes(catDe[x.p.id]));
  const sortearDe = (cats) => {
    const lista = doGrupo(cats), tot = lista.reduce((s, x) => s + x.peso, 0);
    let alvo = r() * tot;
    for (const x of lista) { alvo -= x.peso; if (alvo <= 0) return x.p; }
    return lista[lista.length - 1].p;
  };
  const BAR_CATS = ['Drinks', 'Doses'];
  const CONSUMO = ['Porções de Buteco', 'Porções do Mar', 'Cervejas 600ml', 'Long neck e prontos', 'Drinks', 'Doses',
    'Sucos e refrigerantes', 'Porções de Buteco', 'Cervejas 600ml'];
  const lancar = (com, garcom, status, t, cats, n, extra = {}) => {
    const ped = novoPedido(com, garcom, status, t, { atualizado_em: iso(status === 'novo' ? t : Math.min(t + 7 * MIN, agora - MIN)), ...extra });
    const ja = new Set();
    for (let x = 0; x < n; x++) {
      const prod = sortearDe(cats);
      if (ja.has(prod.id)) continue; // mesmo produto duas vezes no pedido: fica uma linha só
      ja.add(prod.id);
      const extraIt = r() < 0.2 ? { observacao: obsPara(catDe[prod.id], prod.nome, r) } : {};
      baixarItem(novoItem(ped, prod, r() < 0.3 ? 2 : 1, t, extraIt), true, garcom);
    }
  };
  // estado do pedido atual de cada conta aberta: 'novo' = card na tela do bar
  const MESAS_AGORA = ['novo', 'novo', 'novo', 'novo', 'novo', 'novo', 'pronto', 'pronto', null];
  const livres = [...mesasAtivas];
  MESAS_AGORA.forEach((status, i) => {
    const mesa = livres.splice(Math.floor(r() * livres.length), 1)[0];
    const garcom = GARCONS[i % 3];
    const abre = agora - (35 * MIN + r() * 110 * MIN);
    const com = novaComanda({ mesa_id: mesa.id, cliente_nome: null, garcom_id: garcom, aberta_em: iso(abre) });
    // o que a mesa já consumiu (entregue): petisco, cerveja, drink...
    let t = abre + 3 * MIN;
    for (let j = 0, nAnt = 1 + Math.floor(r() * 3); j < nAnt && t < agora - 25 * MIN; j++) {
      lancar(com, garcom, 'entregue', t, CONSUMO, 2 + Math.floor(r() * 3));
      t += 15 * MIN + r() * 20 * MIN;
    }
    if (!status) return; // mesa só consumindo, nada no bar agora
    // pedido atual do bar (o 1º está atrasado: mais de 12 min)
    const quando = status === 'pronto' ? agora - (4 + r() * 6) * MIN : i === 0 ? agora - 14 * MIN : agora - (1 + r() * 8) * MIN;
    const obs = i === 1 ? { observacao: 'Levar tudo junto' } : i === 4 ? { observacao: 'Cliente com pressa' } : {};
    lancar(com, garcom, status, quando, BAR_CATS, 1 + Math.floor(r() * 3), obs);
  });
  // balcão: comandas no nome do cliente
  [['Lucas Andrade', 'novo'], ['Fernanda Ribeiro', null], ['Rodrigo Matos', 'novo']].forEach(([cliente, status], i) => {
    const garcom = GARCONS[(i + 1) % 3];
    const abre = agora - (25 * MIN + r() * 70 * MIN);
    const com = novaComanda({ mesa_id: null, cliente_nome: cliente, garcom_id: garcom, aberta_em: iso(abre) });
    lancar(com, garcom, 'entregue', abre + 2 * MIN, ['Cervejas 600ml', 'Long neck e prontos', 'Doses', 'Porções de Buteco'], 2);
    if (status) lancar(com, garcom, status, agora - (2 + r() * 7) * MIN, BAR_CATS, 1 + Math.floor(r() * 2));
  });

  // número do pedido reinicia todo dia (#1, #2...)
  const porDia = {};
  [...T.pedidos].sort((a, b) => (a.criado_em < b.criado_em ? -1 : 1))
    .forEach((p) => { const d = diaBR(p.criado_em); p.numero = porDia[d] = (porDia[d] || 0) + 1; });

  // baixa de estoque das contas fechadas (um movimento por insumo por dia)
  for (const dia of Object.keys(consumoDia).sort()) {
    for (const c of Object.values(consumoDia[dia])) {
      mover(c.ins, 'saida_venda', -Math.round(c.q * 1000) / 1000, { observacao: 'Vendas do dia', criado_em: c.ultimo });
    }
  }

  // ---------- estoque: duas compras do mês, do tamanho do consumo ----------
  const gasto = {};
  for (const m of T.movimentos_estoque) if (m.tipo === 'saida_venda') gasto[m.insumo_id] = (gasto[m.insumo_id] || 0) - m.quantidade;
  const inteiro = (u) => u === 'un';
  for (const [nome, unidade, minimo, custo] of INSUMOS) {
    const ins = insumo[nome];
    const usado = gasto[ins.id] || 0;
    const compra = (frac) => { const q = usado * frac + minimo * 2; return inteiro(unidade) ? Math.ceil(q) : Math.ceil(q / 100) * 100 || Math.ceil(q); };
    mover(ins, 'entrada', compra(0.55), { custo_unitario: custo, observacao: 'Compra inicial · Atacadão',
      usuario_id: ADMIN, criado_em: iso(agora - 72 * D) });
    mover(ins, 'entrada', compra(0.55), { custo_unitario: custo, observacao: 'Compra do mês · Atacadão',
      usuario_id: ADMIN, criado_em: iso(agora - 36 * D) });
  }

  // ---------- estoque: perdas, reposição e alguns itens em falta ----------
  for (const [nome, q, obs, dias] of [
    ['Heineken 600 ml', 6, 'Garrafas quebradas', 12],
    ['Frutas vermelhas', 500, 'Fruta passou do ponto', 9],
    ['Limão tahiti', 40, 'Estragou', 5],
  ]) mover(insumo[nome], 'perda', -q, { observacao: obs, usuario_id: ADMIN, criado_em: iso(agora - dias * D) });

  const EM_FALTA = ['Soda limonada lata', 'Manjericão', 'Monster lata 269ml'];
  for (const [nome, , , custo] of INSUMOS) {
    const ins = insumo[nome];
    if (ins.quantidade < ins.estoque_minimo * 2 && !EM_FALTA.includes(nome)) {
      mover(ins, 'entrada', Math.ceil(Math.max(ins.estoque_minimo * 4 - ins.quantidade, ins.estoque_minimo * 2)),
        { custo_unitario: r4(custo * 1.04), observacao: 'Reposição · NF 48213', usuario_id: ADMIN, criado_em: iso(agora - 3 * D) });
    }
  }
  for (const nome of EM_FALTA) {
    const ins = insumo[nome];
    // soda bem no fim (aviso urgente); os outros na metade do mínimo
    mover(ins, 'ajuste', Math.round(ins.estoque_minimo * (nome === 'Soda limonada lata' ? 0.25 : 0.5)) - ins.quantidade,
      { observacao: 'Contagem semanal', usuario_id: ADMIN, criado_em: iso(agora - 1 * D) });
  }

  return T;
}
