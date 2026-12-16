// Gera os dados de demonstração: mesma receita do supabase/seed_demo.sql.
// Bar "Boteco da Esquina", equipe, cardápio com fotos, estoque, 62 dias de vendas (dá para comparar com o mês anterior)
// e, agora, mesas ocupadas com pedidos esperando na tela do bar.
import { MIN, H, D, diaBR, meiaNoiteBR, r2, r4, aplicarMovimento } from './util.js';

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

const CATEGORIAS = ['Cervejas', 'Drinks', 'Doses', 'Sem álcool', 'Petiscos'];

const INSUMOS = [
  // nome, unidade, mínimo, custo, compra inicial
  ['Heineken long neck 330ml', 'un', 48, 5.20, 1400],
  ['Stella Artois long neck', 'un', 36, 5.50, 700],
  ['Original 600ml', 'un', 24, 7.80, 500],
  ['Chopp Brahma (barril)', 'l', 30, 14.00, 400],
  ['Cachaça Salinas', 'ml', 2000, 0.060, 40000],
  ['Vodka Absolut', 'ml', 2000, 0.110, 30000],
  ['Gin Tanqueray', 'ml', 1500, 0.160, 25000],
  ['Rum Bacardi', 'ml', 1000, 0.080, 12000],
  ['Aperol', 'ml', 1000, 0.130, 14000],
  ['Espumante Brut', 'ml', 1500, 0.050, 18000],
  ["Whisky Jack Daniel's", 'ml', 1000, 0.220, 10000],
  ['Tequila José Cuervo', 'ml', 1000, 0.140, 9000],
  ['Água tônica Schweppes', 'un', 24, 3.20, 400],
  ['Limão tahiti', 'un', 100, 0.35, 3000],
  ['Morango', 'g', 2000, 0.018, 40000],
  ['Maracujá', 'un', 30, 1.20, 400],
  ['Hortelã', 'g', 300, 0.080, 4000],
  ['Açúcar', 'g', 3000, 0.005, 40000],
  ['Refrigerante lata', 'un', 48, 2.60, 900],
  ['Água mineral 500ml', 'un', 48, 1.10, 600],
  ['Água com gás 500ml', 'un', 24, 1.40, 300],
  ['Red Bull 250ml', 'un', 24, 6.50, 250],
  ['Batata congelada', 'g', 5000, 0.018, 90000],
  ['Calabresa', 'g', 3000, 0.035, 50000],
  ['Frango (passarinho)', 'g', 4000, 0.022, 60000],
  ['Cebola', 'un', 20, 0.60, 300],
  ['Óleo de soja', 'ml', 3000, 0.009, 60000],
  ['Queijo coalho (espeto)', 'un', 30, 2.80, 500],
];

const PRODUTOS = [
  // categoria, nome, descrição, preço, custo, peso nas vendas, foto, ficha técnica
  ['Cervejas', 'Heineken long neck', '330 ml, bem gelada', 14.90, 5.20, 120, 'heineken', { 'Heineken long neck 330ml': 1 }],
  ['Cervejas', 'Stella Artois long neck', '330 ml', 13.90, 5.50, 55, 'stella', { 'Stella Artois long neck': 1 }],
  ['Cervejas', 'Original 600ml', 'Garrafa para dividir', 18.90, 7.80, 45, 'original-600', { 'Original 600ml': 1 }],
  ['Cervejas', 'Chopp Brahma 300ml', 'Tirado na hora', 11.90, 4.20, 110, 'chopp', { 'Chopp Brahma (barril)': 0.3 }],
  ['Cervejas', 'Balde 5 Heineken', '5 long necks no gelo', 65.00, 26.00, 18, 'balde-heineken', { 'Heineken long neck 330ml': 5 }],
  ['Drinks', 'Caipirinha de limão', 'Cachaça, limão e açúcar', 22.00, 4.50, 70, 'caipirinha-limao', { 'Cachaça Salinas': 60, 'Limão tahiti': 2, 'Açúcar': 20 }],
  ['Drinks', 'Caipirinha de maracujá', 'Cachaça e maracujá fresco', 24.00, 5.00, 30, 'caipirinha-maracuja', { 'Cachaça Salinas': 60, 'Maracujá': 1, 'Açúcar': 20 }],
  ['Drinks', 'Caipiroska de morango', 'Vodka e morango', 28.00, 8.50, 45, 'caipiroska-morango', { 'Vodka Absolut': 60, 'Morango': 100, 'Açúcar': 20 }],
  ['Drinks', 'Gin tônica', 'Tanqueray, tônica e limão', 34.00, 11.50, 50, 'gin-tonica', { 'Gin Tanqueray': 50, 'Água tônica Schweppes': 1, 'Limão tahiti': 0.5 }],
  ['Drinks', 'Mojito', 'Rum, hortelã e limão', 30.00, 5.50, 25, 'mojito', { 'Rum Bacardi': 50, 'Limão tahiti': 1, 'Hortelã': 10, 'Açúcar': 20 }],
  ['Drinks', 'Aperol Spritz', 'Aperol, espumante e laranja', 36.00, 12.50, 35, 'aperol', { 'Aperol': 60, 'Espumante Brut': 90 }],
  ['Doses', "Dose Jack Daniel's", '50 ml', 28.00, 11.00, 15, 'jack', { "Whisky Jack Daniel's": 50 }],
  ['Doses', 'Dose de tequila', '50 ml com limão e sal', 22.00, 7.50, 20, 'tequila', { 'Tequila José Cuervo': 50, 'Limão tahiti': 0.5 }],
  ['Doses', 'Dose de cachaça', '50 ml', 9.00, 3.00, 18, 'cachaca', { 'Cachaça Salinas': 50 }],
  ['Sem álcool', 'Refrigerante lata', 'Coca, Guaraná ou Sprite', 7.00, 2.60, 45, 'refri-lata', { 'Refrigerante lata': 1 }],
  ['Sem álcool', 'Água mineral', '500 ml', 5.00, 1.10, 30, 'agua', { 'Água mineral 500ml': 1 }],
  ['Sem álcool', 'Água com gás', '500 ml', 6.00, 1.40, 12, 'agua-gas', { 'Água com gás 500ml': 1 }],
  ['Sem álcool', 'Red Bull', '250 ml', 16.00, 6.50, 12, 'redbull', { 'Red Bull 250ml': 1 }],
  ['Petiscos', 'Batata frita', 'Porção 400 g', 32.00, 8.00, 40, 'batata', { 'Batata congelada': 400, 'Óleo de soja': 50 }],
  ['Petiscos', 'Calabresa acebolada', 'Porção 400 g com pão', 38.00, 15.00, 28, 'calabresa', { 'Calabresa': 400, 'Cebola': 1, 'Óleo de soja': 20 }],
  ['Petiscos', 'Frango a passarinho', 'Porção 500 g com alho', 42.00, 12.00, 22, 'frango-passarinho', { 'Frango (passarinho)': 500, 'Óleo de soja': 50 }],
  ['Petiscos', 'Espeto de queijo coalho', 'Com melaço', 14.00, 2.80, 25, 'queijo-coalho', { 'Queijo coalho (espeto)': 1 }],
];

// Geladeira: bebida pronta, o garçom pega. Não vai pra tela do bar.
const GELADEIRA = ['Heineken long neck', 'Stella Artois long neck', 'Original 600ml', 'Balde 5 Heineken',
  'Refrigerante lata', 'Água mineral', 'Água com gás', 'Red Bull'];

export const foto = (arq) => `../img/produtos/${arq}.jpg`;

// Observação que combina com o produto (nada de "pouco açúcar" na cerveja)
export function obsPara(categoria, produto, sortear) {
  const opcoes = {
    Cervejas: ['bem gelada', 'trazer 2 copos'],
    Drinks: /caipi|mojito/i.test(produto) ? ['pouco açúcar', 'pouco gelo', 'capricha no limão'] : ['pouco gelo', 'sem canudo'],
    Doses: ['com gelo', 'dose caprichada'],
    'Sem álcool': ['com gelo e limão', 'sem gelo'],
    Petiscos: ['capricha', 'molho à parte'],
  }[categoria] || ['capricha'];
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

  T.bares.push({ id: BAR, nome: 'Boteco da Esquina', codigo_convite: 'BTQ4K9', taxa_servico: 10, criado_em: iso(agora - 85 * D) });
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
  for (const [nome, unidade, minimo, custo, compra] of INSUMOS) {
    const ins = { id: id('in'), bar_id: BAR, nome, unidade, quantidade: 0, estoque_minimo: minimo,
      custo_unitario: 0, ativo: true, criado_em: iso(agora - 80 * D) };
    T.insumos.push(ins);
    insumo[nome] = ins;
    mover(ins, 'entrada', compra, { custo_unitario: custo, observacao: 'Compra inicial · Atacadão',
      usuario_id: ADMIN, criado_em: iso(agora - 72 * D) });
    mover(ins, 'entrada', compra, { custo_unitario: custo, observacao: 'Compra do mês · Atacadão',
      usuario_id: ADMIN, criado_em: iso(agora - 36 * D) });
  }

  // ---------- cardápio + ficha técnica ----------
  const fichaDe = {}, catDe = {};
  for (const [cat, nome, descricao, preco, custo, , arq, ficha] of PRODUTOS) {
    const p = { id: id('pr'), bar_id: BAR, categoria_id: catId(cat), nome, descricao, preco, custo,
      foto_url: foto(arq), ativo: true, vai_pro_bar: !GELADEIRA.includes(nome), criado_em: iso(agora - 80 * D) };
    T.produtos.push(p);
    catDe[p.id] = cat;
    fichaDe[p.id] = Object.entries(ficha).map(([ins, q]) => ({ insumo: insumo[ins], q }));
    for (const f of fichaDe[p.id]) T.ficha_tecnica.push({ bar_id: BAR, produto_id: p.id, insumo_id: f.insumo.id, quantidade: f.q });
  }
  // produto fora de linha (sai do cardápio, aparece na gestão)
  T.produtos.push({ id: id('pr'), bar_id: BAR, categoria_id: catId('Drinks'), nome: 'Negroni', descricao: 'Fora de linha',
    preco: 38, custo: null, foto_url: foto('negroni'), ativo: false, vai_pro_bar: true, criado_em: iso(agora - 80 * D) });

  // sorteio ponderado: mais vendido sai mais
  const pesos = PRODUTOS.map(([, nome, , , , peso]) => ({ p: T.produtos.find((x) => x.nome === nome), peso }))
    .sort((a, b) => b.peso - a.peso || a.p.nome.localeCompare(b.p.nome));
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
        const dia = diaBR(item.criado_em);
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
    if (k === 0) { // hoje: só o que cabe entre meia-noite (ou 9h atrás) e 1h30 atrás
      ini = Math.max(meiaNoiteBR(hoje), agora - 9 * H);
      janela = agora - 90 * MIN - ini;
      nComandas = janela > 30 * MIN ? 12 : 0;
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
      const fecha = t + r() * 25 * MIN;
      const aberta = fecha > agora - 5 * MIN; // conta que ainda não fechou (inclusive de ontem, virando a noite)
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

  // ---------- agora: mesas ocupadas com pedidos na tela do bar ----------
  const STATUS_AGORA = ['novo', 'novo', 'novo', 'novo', 'novo', 'novo', 'pronto', 'pronto', 'entregue'];
  STATUS_AGORA.forEach((status, i) => {
    const ocupadas = new Set(T.comandas.filter((c) => c.status === 'aberta').map((c) => c.mesa_id));
    const mesa = pega(mesasAtivas.filter((m) => !ocupadas.has(m.id)));
    if (!mesa) return; // salão lotado
    const garcom = GARCONS[(i + 1) % 3];
    const abre = agora - (15 * MIN + r() * 100 * MIN);
    const com = novaComanda({ mesa_id: mesa.id, cliente_nome: null, garcom_id: garcom, aberta_em: iso(abre) });
    for (let j = 0; j < 2; j++) {
      // pedido antigo já entregue + pedido atual no status da vez (o 1º está atrasado)
      const t = j === 0 ? abre + 2 * MIN : i === 0 ? agora - 14 * MIN : agora - r() * 9 * MIN;
      const extra = j === 1 && (i === 1 || i === 4) ? { observacao: i === 1 ? 'Levar tudo junto' : 'Cliente com pressa' } : {};
      const ped = novoPedido(com, garcom, j === 0 ? 'entregue' : status, t, extra);
      const n = 1 + Math.floor(r() * 3);
      const ja = new Set();
      for (let x = 0; x < n; x++) {
        let prod = sortearProduto();
        while (j === 1 && x === 0 && !prod.vai_pro_bar) prod = sortearProduto(); // 1º item sempre é do bar
        if (ja.has(prod.id)) continue; // mesmo produto duas vezes no pedido: fica uma linha só
        ja.add(prod.id);
        const extraIt = r() < 0.2 ? { observacao: obsPara(catDe[prod.id], prod.nome, r) } : {};
        baixarItem(novoItem(ped, prod, 1 + Math.floor(r() * 2), t, extraIt), true, garcom);
      }
    }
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

  // ---------- estoque: perdas, reposição e alguns itens em falta ----------
  for (const [nome, q, obs, dias] of [
    ['Heineken long neck 330ml', 6, 'Garrafas quebradas', 12],
    ['Morango', 1500, 'Fruta passou do ponto', 9],
    ['Limão tahiti', 40, 'Estragou', 5],
  ]) mover(insumo[nome], 'perda', -q, { observacao: obs, usuario_id: ADMIN, criado_em: iso(agora - dias * D) });

  const EM_FALTA = ['Água tônica Schweppes', 'Hortelã', 'Red Bull 250ml'];
  for (const [nome, , , custo] of INSUMOS) {
    const ins = insumo[nome];
    if (ins.quantidade < ins.estoque_minimo * 2 && !EM_FALTA.includes(nome)) {
      mover(ins, 'entrada', Math.ceil(Math.max(ins.estoque_minimo * 4 - ins.quantidade, ins.estoque_minimo * 2)),
        { custo_unitario: r4(custo * 1.04), observacao: 'Reposição · NF 48213', usuario_id: ADMIN, criado_em: iso(agora - 3 * D) });
    }
  }
  for (const nome of EM_FALTA) {
    const ins = insumo[nome];
    // água tônica bem no fim (aviso urgente); as outras na metade do mínimo
    mover(ins, 'ajuste', Math.round(ins.estoque_minimo * (nome === 'Água tônica Schweppes' ? 0.25 : 0.5)) - ins.quantidade,
      { observacao: 'Contagem semanal', usuario_id: ADMIN, criado_em: iso(agora - 1 * D) });
  }

  return T;
}
