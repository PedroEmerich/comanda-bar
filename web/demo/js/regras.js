// Regras de negócio da demonstração: as funções do supabase/schema.sql
// (abrir comanda, pedido, conta, estoque, relatórios) escritas em JavaScript.
import { tabelas, inserir, mudar, usuarioAtual } from './banco.js';
import { GARCONS, CLIENTES, obsPara } from './dados.js';
import { D, diaBR, horaBR, r2, r4, soma, aplicarMovimento } from './util.js';

const agora = () => new Date().toISOString();
const falha = (msg) => { throw new Error(msg); };
const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
const FORMAS = ['dinheiro', 'pix', 'debito', 'credito', 'outro'];
const PAPEIS = ['admin', 'garcom', 'bar', 'caixa', 'pendente'];

function exigirPapel(papeis) {
  const eu = tabelas().perfis.find((p) => p.id === usuarioAtual() && p.ativo);
  if (!eu || !eu.bar_id || eu.papel === 'pendente') falha('Usuário sem acesso a um bar');
  if (!papeis.includes(eu.papel)) falha(`Sem permissão (${eu.papel})`);
  return eu;
}

// movimento de estoque (no banco, o trigger aplica no saldo)
function movimentar(dados) {
  const [m] = inserir('movimentos_estoque', dados);
  aplicarMovimento(tabelas().insumos.find((i) => i.id === m.insumo_id), m);
  return m;
}

function criarPedido(uid, comandaId, itens, observacao) {
  const T = tabelas();
  const com = T.comandas.find((c) => c.id === comandaId);
  if (!com) falha('Comanda não encontrada');
  if (com.status !== 'aberta') falha('Comanda não está aberta');
  if (!Array.isArray(itens) || !itens.length) falha('Pedido sem itens');
  const linhas = itens.map((x) => {
    const q = x.quantidade == null ? 1 : Number(x.quantidade);
    if (!Number.isInteger(q) || q <= 0 || q > 99) falha('Quantidade inválida');
    const prod = T.produtos.find((p) => p.id === x.produto_id && p.ativo);
    if (!prod) falha('Produto inválido ou inativo');
    return { prod, q, obs: String(x.observacao || '').trim() || null };
  });

  const hoje = diaBR(Date.now()); // nº do pedido reinicia todo dia
  const numero = T.pedidos.reduce((n, p) => (diaBR(p.criado_em) === hoje ? Math.max(n, p.numero) : n), 0) + 1;
  const [ped] = inserir('pedidos', { bar_id: com.bar_id, comanda_id: com.id, garcom_id: uid, numero,
    observacao: String(observacao || '').trim() || null });
  for (const l of linhas) {
    const [it] = inserir('itens_pedido', { bar_id: com.bar_id, pedido_id: ped.id, comanda_id: com.id, produto_id: l.prod.id,
      produto_nome: l.prod.nome, quantidade: l.q, preco_unitario: l.prod.preco, custo_unitario: Number(l.prod.custo || 0),
      observacao: l.obs });
    for (const f of T.ficha_tecnica.filter((x) => x.produto_id === l.prod.id)) { // baixa de estoque pela ficha
      movimentar({ bar_id: com.bar_id, insumo_id: f.insumo_id, tipo: 'saida_venda', quantidade: -(f.quantidade * l.q),
        item_pedido_id: it.id, usuario_id: uid, observacao: `Pedido #${numero}` });
    }
  }
  // só geladeira: o garçom mesmo pega, o pedido nem passa pelo bar
  if (!linhas.some((l) => l.prod.vai_pro_bar !== false)) mudar('pedidos', ped, { status: 'entregue' });
  return ped.id;
}

// cancela item e devolve ao estoque exatamente o que saiu
function estornarItem(uid, it, motivo) {
  if (it.cancelado) return;
  const T = tabelas();
  mudar('itens_pedido', it, { cancelado: true, cancelado_em: agora(), cancelado_por: uid, motivo_cancel: motivo });
  for (const m of T.movimentos_estoque.filter((x) => x.item_pedido_id === it.id && x.tipo === 'saida_venda')) {
    movimentar({ bar_id: m.bar_id, insumo_id: m.insumo_id, tipo: 'estorno', quantidade: -m.quantidade, item_pedido_id: it.id,
      usuario_id: uid, observacao: `Cancelamento: ${motivo || ''}` });
  }
  if (!T.itens_pedido.some((i) => i.pedido_id === it.pedido_id && !i.cancelado)) {
    mudar('pedidos', T.pedidos.find((p) => p.id === it.pedido_id), { status: 'cancelado', atualizado_em: agora() });
  }
}

// ---------------------------------------------------------------------
// VIEWS
// ---------------------------------------------------------------------
function totaisPorComanda(T) { // comanda -> { valor, itens } sem cancelados
  const m = new Map();
  for (const i of T.itens_pedido) {
    let s = m.get(i.comanda_id);
    if (!s) m.set(i.comanda_id, (s = { valor: 0, itens: 0 }));
    if (!i.cancelado) { s.valor += i.quantidade * i.preco_unitario; s.itens += i.quantidade; }
  }
  return m;
}
const mapa = (lista) => new Map(lista.map((x) => [x.id, x]));

export const VIEWS = {
  v_comandas_abertas(T) {
    const mesas = mapa(T.mesas), perfis = mapa(T.perfis), tot = totaisPorComanda(T);
    return T.comandas.filter((c) => c.status === 'aberta').map((c) => ({
      id: c.id, bar_id: c.bar_id, mesa_id: c.mesa_id ?? null, mesa_numero: mesas.get(c.mesa_id)?.numero ?? null,
      cliente_nome: c.cliente_nome ?? null, garcom_id: c.garcom_id, garcom_nome: perfis.get(c.garcom_id)?.nome ?? null,
      aberta_em: c.aberta_em, subtotal: r2(tot.get(c.id)?.valor || 0),
    }));
  },
  v_historico_comandas(T) {
    const mesas = mapa(T.mesas), perfis = mapa(T.perfis), tot = totaisPorComanda(T);
    const formas = new Map();
    for (const p of T.pagamentos) (formas.get(p.comanda_id) || formas.set(p.comanda_id, new Set()).get(p.comanda_id)).add(p.forma);
    return T.comandas.map((c) => {
      const s = tot.get(c.id) || { valor: 0, itens: 0 };
      const aberta = c.status === 'aberta';
      const m = mesas.get(c.mesa_id);
      return {
        id: c.id, bar_id: c.bar_id, status: c.status, mesa_id: c.mesa_id ?? null, mesa_numero: m?.numero ?? null,
        mesa_nome: m?.nome ?? null, cliente_nome: c.cliente_nome ?? null, garcom_id: c.garcom_id,
        garcom_nome: perfis.get(c.garcom_id)?.nome ?? null, fechada_por_nome: perfis.get(c.fechada_por)?.nome ?? null,
        aberta_em: c.aberta_em, fechada_em: c.fechada_em ?? null, taxa_servico: c.taxa_servico || 0, desconto: c.desconto || 0,
        subtotal: aberta ? r2(s.valor) : c.subtotal, total: aberta ? r2(s.valor) : c.total, itens: s.itens,
        formas: formas.has(c.id) ? [...formas.get(c.id)].sort().join(',') : null,
      };
    });
  },
};

// ---------------------------------------------------------------------
// RELATÓRIOS (dia no fuso de São Paulo)
// ---------------------------------------------------------------------
function periodo(T, ini, fim) {
  const cs = T.comandas.filter((c) => c.status === 'fechada' && c.fechada_em && diaBR(c.fechada_em) >= ini && diaBR(c.fechada_em) <= fim);
  const ids = new Set(cs.map((c) => c.id));
  const itens = T.itens_pedido.filter((i) => ids.has(i.comanda_id));
  return { cs, ids, itens, vendidos: itens.filter((i) => !i.cancelado) };
}
const agrupar = (lista, chave) => lista.reduce((m, x) => {
  const k = chave(x);
  (m.get(k) || m.set(k, []).get(k)).push(x);
  return m;
}, new Map());
const proximoDia = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + D).toISOString().slice(0, 10);
const sem0 = (v) => v || 0; // tira o -0

const relatorios = {
  relatorio_resumo({ p_inicio, p_fim }) {
    exigirPapel(['admin']);
    const { cs, itens, vendidos } = periodo(tabelas(), p_inicio, p_fim);
    const fat = soma(cs, (c) => c.total), sub = soma(cs, (c) => c.subtotal), desc = soma(cs, (c) => c.desconto);
    const cmv = soma(vendidos, (i) => i.quantidade * i.custo_unitario);
    const base = sub - desc;
    return [{
      faturamento: r2(fat), vendas_itens: r2(sub), taxa_servico: r2(soma(cs, (c) => c.taxa_servico)), descontos: r2(desc),
      comandas: cs.length, ticket_medio: cs.length ? r2(fat / cs.length) : 0, itens_vendidos: soma(vendidos, (i) => i.quantidade),
      custo_mercadoria: r2(cmv), lucro_bruto: r2(base - r2(cmv)), margem_pct: base > 0 ? Math.round((1000 * (base - cmv)) / base) / 10 : 0,
      cancelamentos: r2(soma(itens.filter((i) => i.cancelado), (i) => i.quantidade * i.preco_unitario)),
    }];
  },

  relatorio_por_dia({ p_inicio, p_fim }) {
    exigirPapel(['admin']);
    const porDia = agrupar(periodo(tabelas(), p_inicio, p_fim).cs, (c) => diaBR(c.fechada_em));
    const out = [];
    for (let d = p_inicio; d <= p_fim && out.length < 400; d = proximoDia(d)) {
      const l = porDia.get(d) || [];
      const fat = soma(l, (c) => c.total);
      out.push({ dia: d, faturamento: r2(fat), comandas: l.length, ticket_medio: l.length ? r2(fat / l.length) : 0 });
    }
    return out;
  },

  relatorio_top_produtos({ p_inicio, p_fim, p_limite = 20 }) {
    exigirPapel(['admin']);
    return [...agrupar(periodo(tabelas(), p_inicio, p_fim).vendidos, (i) => i.produto_nome)].map(([produto, l]) => ({
      produto, quantidade: soma(l, (i) => i.quantidade), faturamento: r2(soma(l, (i) => i.quantidade * i.preco_unitario)),
      custo: r2(soma(l, (i) => i.quantidade * i.custo_unitario)),
      lucro: r2(soma(l, (i) => i.quantidade * (i.preco_unitario - i.custo_unitario))),
    })).sort((a, b) => b.faturamento - a.faturamento).slice(0, p_limite);
  },

  relatorio_por_pagamento({ p_inicio, p_fim }) {
    exigirPapel(['admin']);
    const T = tabelas();
    const { ids } = periodo(T, p_inicio, p_fim);
    return [...agrupar(T.pagamentos.filter((p) => ids.has(p.comanda_id)), (p) => p.forma)]
      .map(([forma, l]) => ({ forma, valor: r2(soma(l, (p) => p.valor)), qtd: l.length }))
      .sort((a, b) => b.valor - a.valor);
  },

  relatorio_por_garcom({ p_inicio, p_fim }) {
    exigirPapel(['admin']);
    const T = tabelas();
    const pedidos = mapa(T.pedidos), perfis = mapa(T.perfis);
    const nome = (i) => perfis.get(pedidos.get(i.pedido_id)?.garcom_id)?.nome || '(removido)';
    return [...agrupar(periodo(T, p_inicio, p_fim).vendidos, nome)].map(([garcom, l]) => ({
      garcom, pedidos: new Set(l.map((i) => i.pedido_id)).size, itens: soma(l, (i) => i.quantidade),
      vendas: r2(soma(l, (i) => i.quantidade * i.preco_unitario)),
    })).sort((a, b) => b.vendas - a.vendas);
  },

  relatorio_por_hora({ p_inicio, p_fim }) {
    exigirPapel(['admin']);
    const horas = Array.from({ length: 24 }, (_, hora) => ({ hora, itens: 0, vendas: 0 }));
    for (const i of periodo(tabelas(), p_inicio, p_fim).vendidos) {
      const h = horas[horaBR(i.criado_em)];
      h.itens += i.quantidade;
      h.vendas = r2(h.vendas + i.quantidade * i.preco_unitario);
    }
    return horas;
  },

  relatorio_consumo_insumos({ p_inicio, p_fim }) {
    exigirPapel(['admin']);
    const T = tabelas();
    const movs = agrupar(T.movimentos_estoque.filter((m) => diaBR(m.criado_em) >= p_inicio && diaBR(m.criado_em) <= p_fim), (m) => m.insumo_id);
    const total = (l, tipos) => soma(l.filter((m) => tipos.includes(m.tipo)), (m) => m.quantidade);
    return T.insumos.map((ins) => {
      const l = movs.get(ins.id) || [];
      const vendido = sem0(-total(l, ['saida_venda', 'estorno']));
      return {
        insumo: ins.nome, unidade: ins.unidade, entradas: sem0(total(l, ['entrada'])), vendido,
        perdas: sem0(-total(l, ['perda'])), ajustes: sem0(total(l, ['ajuste'])), saldo_atual: ins.quantidade,
        custo_vendido: r2(vendido * ins.custo_unitario),
      };
    }).sort((a, b) => b.custo_vendido - a.custo_vendido || a.insumo.localeCompare(b.insumo));
  },
};

// ---------------------------------------------------------------------
// FUNÇÕES (rpc)
// ---------------------------------------------------------------------
export const RPC = {
  ...relatorios,

  abrir_comanda({ p_mesa_id = null, p_cliente_nome = null }) {
    const eu = exigirPapel(['admin', 'garcom', 'caixa']);
    if (p_mesa_id && !tabelas().mesas.some((m) => m.id === p_mesa_id && m.ativa)) falha('Mesa inválida');
    const cliente = String(p_cliente_nome || '').trim();
    if (!p_mesa_id && !cliente) falha('Informe a mesa ou o nome do cliente');
    return inserir('comandas', { bar_id: eu.bar_id, mesa_id: p_mesa_id, cliente_nome: cliente || null, garcom_id: eu.id })[0].id;
  },

  criar_pedido({ p_comanda_id, p_itens, p_observacao = null }) {
    const eu = exigirPapel(['admin', 'garcom', 'caixa']);
    return criarPedido(eu.id, p_comanda_id, p_itens, p_observacao);
  },

  mudar_status_pedido({ p_pedido_id, p_status }) {
    exigirPapel(['admin', 'garcom', 'bar', 'caixa']);
    if (!['novo', 'preparando', 'pronto', 'entregue'].includes(p_status)) falha('Status inválido (para cancelar use cancelar_pedido)');
    const p = tabelas().pedidos.find((x) => x.id === p_pedido_id && x.status !== 'cancelado');
    if (!p) falha('Pedido não encontrado');
    mudar('pedidos', p, { status: p_status, atualizado_em: agora() });
    return null;
  },

  cancelar_item({ p_item_id, p_motivo = null }) {
    const eu = exigirPapel(['admin', 'garcom', 'caixa']);
    const T = tabelas();
    const it = T.itens_pedido.find((i) => i.id === p_item_id);
    if (!it) falha('Item não encontrado');
    if (T.comandas.find((c) => c.id === it.comanda_id)?.status !== 'aberta') falha('Comanda já fechada');
    const st = T.pedidos.find((p) => p.id === it.pedido_id)?.status;
    if (eu.papel !== 'admin' && ['pronto', 'entregue'].includes(st)) falha('Pedido já saiu do bar. Não dá mais para cancelar.');
    if (eu.papel === 'garcom' && st !== 'novo') {
      falha('Pedido já em preparo. Peça ao caixa/admin para cancelar.');
    }
    estornarItem(eu.id, it, p_motivo);
    return null;
  },

  cancelar_pedido({ p_pedido_id, p_motivo = null }) {
    const eu = exigirPapel(['admin', 'garcom', 'caixa']);
    const T = tabelas();
    const p = T.pedidos.find((x) => x.id === p_pedido_id);
    if (!p) falha('Pedido não encontrado');
    if (eu.papel !== 'admin' && ['pronto', 'entregue'].includes(p.status)) falha('Pedido já saiu do bar. Não dá mais para cancelar.');
    if (eu.papel === 'garcom' && p.status !== 'novo') falha('Pedido já em preparo. Peça ao caixa/admin para cancelar.');
    T.itens_pedido.filter((i) => i.pedido_id === p.id && !i.cancelado).forEach((i) => estornarItem(eu.id, i, p_motivo));
    mudar('pedidos', p, { status: 'cancelado', atualizado_em: agora() });
    return null;
  },

  fechar_comanda({ p_comanda_id, p_cobrar_taxa = true, p_desconto = 0, p_pagamentos = [] }) {
    const eu = exigirPapel(['admin', 'garcom', 'caixa']);
    const T = tabelas();
    const com = T.comandas.find((c) => c.id === p_comanda_id);
    if (!com) falha('Comanda não encontrada');
    if (com.status !== 'aberta') falha('Comanda não está aberta');
    const pct = Number(T.bares.find((b) => b.id === com.bar_id)?.taxa_servico || 0);
    const sub = r2(soma(T.itens_pedido.filter((i) => i.comanda_id === com.id && !i.cancelado), (i) => i.quantidade * i.preco_unitario));
    const taxa = p_cobrar_taxa ? r2((sub * pct) / 100) : 0;
    const desconto = r2(Number(p_desconto || 0));
    if (desconto < 0 || desconto > sub + taxa) falha('Desconto inválido');
    const total = r2(sub + taxa - desconto);
    if (!Array.isArray(p_pagamentos)) falha('Pagamentos inválidos');
    const pags = p_pagamentos.filter((p) => Number(p.valor) > 0).map((p) => {
      if (!FORMAS.includes(p.forma)) falha(`Forma de pagamento inválida: ${p.forma}`);
      return { forma: p.forma, valor: r2(Number(p.valor)) };
    });
    const pago = r2(soma(pags, (p) => p.valor));
    if (Math.abs(pago - total) > 0.009) falha(`Pago R$ ${pago.toFixed(2)} é diferente do total R$ ${total.toFixed(2)}`);

    pags.forEach((p) => inserir('pagamentos', { bar_id: com.bar_id, comanda_id: com.id, ...p, usuario_id: eu.id }));
    mudar('comandas', com, { status: 'fechada', subtotal: sub, taxa_servico: taxa, desconto, total, fechada_em: agora(), fechada_por: eu.id });
    T.pedidos.filter((p) => p.comanda_id === com.id && ['novo', 'preparando', 'pronto'].includes(p.status))
      .forEach((p) => mudar('pedidos', p, { status: 'entregue', atualizado_em: agora() }));
    return { subtotal: sub, taxa_servico: taxa, desconto, total };
  },

  cancelar_comanda({ p_comanda_id, p_motivo = null }) {
    const eu = exigirPapel(['admin']);
    const T = tabelas();
    const com = T.comandas.find((c) => c.id === p_comanda_id);
    if (!com) falha('Comanda não encontrada');
    if (com.status !== 'aberta') falha('Só dá para cancelar comanda aberta');
    T.itens_pedido.filter((i) => i.comanda_id === com.id && !i.cancelado).forEach((i) => estornarItem(eu.id, i, p_motivo || 'Comanda cancelada'));
    T.pedidos.filter((p) => p.comanda_id === com.id && p.status !== 'cancelado')
      .forEach((p) => mudar('pedidos', p, { status: 'cancelado', atualizado_em: agora() }));
    mudar('comandas', com, { status: 'cancelada', fechada_em: agora(), fechada_por: eu.id });
    return null;
  },

  movimentar_estoque({ p_insumo_id, p_tipo, p_quantidade, p_custo_unitario = null, p_observacao = null }) {
    const eu = exigirPapel(['admin']);
    const ins = tabelas().insumos.find((i) => i.id === p_insumo_id);
    if (!ins) falha('Insumo não encontrado');
    const q = Number(p_quantidade);
    if (p_quantidade == null || Number.isNaN(q) || q < 0) falha('Quantidade inválida');
    let delta;
    if (p_tipo === 'entrada' || p_tipo === 'perda') {
      if (q === 0) falha('Quantidade deve ser maior que zero');
      delta = p_tipo === 'entrada' ? q : -q;
    } else if (p_tipo === 'ajuste') {
      delta = Math.round((q - ins.quantidade) * 1000) / 1000;
      if (delta === 0) return ins.quantidade;
    } else {
      falha('Tipo inválido: use entrada, perda ou ajuste');
    }
    movimentar({ bar_id: ins.bar_id, insumo_id: ins.id, tipo: p_tipo, quantidade: delta,
      custo_unitario: p_tipo === 'entrada' && p_custo_unitario != null ? r4(Number(p_custo_unitario)) : null,
      observacao: p_observacao, usuario_id: eu.id });
    return ins.quantidade;
  },

  alterar_funcionario({ p_id, p_papel, p_ativo }) {
    const eu = exigirPapel(['admin']);
    if (p_id === eu.id && (p_papel !== 'admin' || !p_ativo)) falha('Você não pode tirar seu próprio acesso de admin');
    if (!PAPEIS.includes(p_papel)) falha('Papel inválido');
    const p = tabelas().perfis.find((x) => x.id === p_id && x.bar_id === eu.bar_id);
    if (!p) falha('Funcionário não encontrado');
    mudar('perfis', p, { papel: p_papel, ativo: !!p_ativo });
    return null;
  },

  novo_codigo_convite() {
    const eu = exigirPapel(['admin']);
    const cod = Array.from({ length: 6 }, () => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join('');
    mudar('bares', tabelas().bares.find((b) => b.id === eu.bar_id), { codigo_convite: cod });
    return cod;
  },

  criar_bar() { falha('Na demonstração o bar já existe. Escolha um perfil na tela inicial.'); },
  entrar_no_bar() { falha('Na demonstração a equipe já existe. Escolha um perfil na tela inicial.'); },
};

// Só da demonstração: um garçom "manda" um pedido para a tela do bar
export function simularPedido() {
  const T = tabelas();
  const garcom = sorteia(GARCONS);
  const abertas = T.comandas.filter((c) => c.status === 'aberta');
  let com = Math.random() < 0.6 ? sorteia(abertas) : null;
  if (!com) {
    const ocupadas = new Set(abertas.map((c) => c.mesa_id));
    const livre = sorteia(T.mesas.filter((m) => m.ativa && !ocupadas.has(m.id)));
    [com] = inserir('comandas', { bar_id: T.bares[0].id, mesa_id: livre?.id || null,
      cliente_nome: livre ? null : sorteia(CLIENTES), garcom_id: garcom });
  }
  const produtos = T.produtos.filter((p) => p.ativo);
  const itens = new Map();
  for (let n = 1 + Math.floor(Math.random() * 3); n > 0; n--) {
    const p = sorteia(itens.size ? produtos : produtos.filter((x) => x.vai_pro_bar !== false)); // 1º item sempre é do bar
    const cat = T.categorias.find((c) => c.id === p.categoria_id)?.nome;
    itens.set(p.id, { produto_id: p.id, quantidade: (itens.get(p.id)?.quantidade || 0) + (Math.random() < 0.3 ? 2 : 1),
      observacao: Math.random() < 0.2 ? obsPara(cat, p.nome, Math.random) : null });
  }
  const id = criarPedido(com.garcom_id || garcom, com.id, [...itens.values()],
    Math.random() < 0.15 ? sorteia(['Levar tudo junto', 'Cliente com pressa']) : null);
  return T.pedidos.find((p) => p.id === id);
}
