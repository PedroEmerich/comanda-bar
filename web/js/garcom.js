import { ordemProduto,
  sb, $, $$, esc, brl, toast, rpc, q, modal, dlg, confirmar, exigirLogin, ativarSom, bip, minutosDesde,
  ico, vazio, NOMES_STATUS, foto,
} from './core.js';

const { perfil, bar } = await exigirLogin(['admin', 'garcom', 'caixa']);
const app = $('#app');

const st = {
  tela: 'mesas',        // mesas | comanda | cardapio
  mesas: [],
  abertas: [],
  produtos: [],
  comanda: null,        // linha de v_comandas_abertas
  itens: [],
  carrinho: new Map(),  // produto_id -> { qtd, obs }
  busca: '',
  cat: '',              // filtro de categoria no cardápio
};

document.addEventListener('click', ativarSom, { once: true });

const tempo = (iso) => {
  const m = minutosDesde(iso);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
};

// item de geladeira: o garçom mesmo pega (não vai pra tela do bar)
const geladeira = (i) => st.produtos.find((p) => p.id === i.produto_id)?.vai_pro_bar === false;
// etiqueta do item que não passa pelo bar: comida vai pra cozinha, o resto o garçom pega
const ehComida = (i) => /porç|petisc|sobremesa|comida|lanche|prato|cozinha/i
  .test(st.produtos.find((p) => p.id === i.produto_id)?.categorias?.nome || '');
const tagFora = (i) => (geladeira(i) ? ` <span class="tag-gel">${ehComida(i) ? 'Cozinha' : 'Geladeira'}</span>` : '');

// ---------------- dados ----------------
async function carregarBase() {
  const [mesas, produtos] = await Promise.all([
    q(sb.from('mesas').select('*').eq('ativa', true).order('numero')),
    q(sb.from('produtos').select('*,categorias(nome,ordem)').eq('ativo', true).order('nome')), // '*': pega vai_pro_bar se existir
  ]);
  st.mesas = mesas;
  st.produtos = produtos.sort(ordemProduto);
}

async function carregarAbertas() {
  st.abertas = await q(sb.from('v_comandas_abertas').select('*').order('aberta_em'));
}

async function carregarItens() {
  st.itens = await q(sb.from('itens_pedido')
    .select('*, pedidos(numero,status,criado_em)')
    .eq('comanda_id', st.comanda.id)
    .order('criado_em'));
  const sub = st.itens.filter((i) => !i.cancelado).reduce((s, i) => s + i.quantidade * i.preco_unitario, 0);
  st.comanda.subtotal = sub;
}

// ---------------- telas ----------------
function render() {
  if (st.tela === 'mesas') return telaMesas();
  if (st.tela === 'comanda') return telaComanda();
  if (st.tela === 'cardapio') return telaCardapio();
}

function telaMesas() {
  const porMesa = {};
  st.abertas.forEach((c) => { if (c.mesa_id) (porMesa[c.mesa_id] ||= []).push(c); });
  const avulsas = st.abertas.filter((c) => !c.mesa_id);
  const ocupadas = Object.keys(porMesa).length;
  const emAberto = st.abertas.reduce((s, c) => s + Number(c.subtotal), 0);

  app.innerHTML = `
    <div class="page-head">
      <div class="titles"><div class="eyebrow">Salão</div><h1>Mesas e comandas</h1>
        <p>Toque numa mesa para abrir ou ver a comanda.</p></div>
      <div class="actions"><button class="primary" id="btn-avulsa">${ico('plus')} Comanda balcão</button></div>
    </div>

    <div class="stats-strip">
      <div class="stat-pill"><span class="sw" style="background:var(--accent)"></span><b>${ocupadas}</b><span>ocupadas</span></div>
      <div class="stat-pill"><span class="sw" style="background:var(--border-strong)"></span><b>${st.mesas.length - ocupadas}</b><span>livres</span></div>
      <div class="stat-pill"><span class="sw" style="background:var(--good)"></span><b>${st.abertas.length}</b><span>comandas abertas</span></div>
      <div class="stat-pill">${ico('money', 'sm')}<b>${brl(emAberto)}</b><span>em aberto</span></div>
    </div>

    ${st.mesas.length ? `<div class="grid-mesas">
      ${st.mesas.map((m) => {
        const cs = porMesa[m.id] || [];
        const total = cs.reduce((s, c) => s + Number(c.subtotal), 0);
        const desde = cs.length ? cs[0].aberta_em : null;
        const longa = desde && minutosDesde(desde) > 180;
        return `<div class="mesa ${cs.length ? 'ocupada' : ''} ${longa ? 'alerta' : ''}" data-mesa="${m.id}" tabindex="0">
          <div class="topo">
            <div class="num"><small>Mesa</small>${m.numero}</div>
            ${cs.length > 1 ? `<span class="badge accent">${cs.length}</span>` : ''}
          </div>
          ${m.nome ? `<div class="nome">${esc(m.nome)}</div>` : ''}
          <div class="rodape">${cs.length
            ? `<div class="valor">${brl(total)}</div><div class="meta">${ico('clock', 'sm')} ${tempo(desde)}</div>`
            : '<span class="livre">Livre</span>'}</div>
        </div>`;
      }).join('')}
    </div>` : vazio('Nenhuma mesa ativa', 'Cadastre mesas em Gestão → Mesas.', 'comandas')}

    ${avulsas.length ? `<div class="section-head"><h2>Balcão · sem mesa</h2><span class="badge">${avulsas.length}</span></div>
      <div class="list-cards">${avulsas.map((c) => `
        <div class="comanda-card" data-comanda="${c.id}" tabindex="0">
          <div class="avatar">${ico('user', 'sm')}</div>
          <div class="grow"><b>${esc(c.cliente_nome)}</b>
            <div class="subtle">${tempo(c.aberta_em)} · ${esc(c.garcom_nome || '')}</div></div>
          <b class="tnum">${brl(c.subtotal)}</b>
        </div>`).join('')}</div>` : ''}
  `;

  const ligar = (el, fn) => { el.addEventListener('click', fn); el.addEventListener('keydown', (e) => e.key === 'Enter' && fn()); };
  $$('[data-mesa]').forEach((el) => ligar(el, () => clicarMesa(el.dataset.mesa)));
  $$('[data-comanda]').forEach((el) => ligar(el, () => abrirTelaComanda(el.dataset.comanda)));
  $('#btn-avulsa').addEventListener('click', novaAvulsa);
}

async function clicarMesa(mesaId) {
  const mesa = st.mesas.find((m) => m.id === mesaId);
  const cs = st.abertas.filter((c) => c.mesa_id === mesaId);
  if (cs.length === 1) return abrirTelaComanda(cs[0].id);

  if (cs.length === 0) {
    if (!(await confirmar(`Abrir uma nova comanda na mesa ${mesa.numero}?`, { sim: 'Abrir comanda' }))) return;
    const id = await rpc('abrir_comanda', { p_mesa_id: mesaId, p_cliente_nome: null });
    await carregarAbertas();
    return abrirTelaComanda(id, true);
  }

  // várias comandas na mesa
  modal(dlg({
    titulo: `Mesa ${mesa.numero}`,
    sub: `${cs.length} comandas abertas nesta mesa`,
    corpo: `<div class="stack">
      ${cs.map((c) => `<div class="comanda-card" data-c="${c.id}">
        <div class="avatar">${ico('user', 'sm')}</div>
        <div class="grow"><b>${esc(c.cliente_nome || 'Comanda principal')}</b><div class="subtle">${tempo(c.aberta_em)}</div></div>
        <b class="tnum">${brl(c.subtotal)}</b></div>`).join('')}
      <div class="divider">nova comanda separada</div>
      <div class="field"><label>Nome do cliente</label><input id="nova-nome" placeholder="Ex: João"></div>
      <button class="primary block" id="nova-ok">${ico('plus')} Abrir comanda na mesa</button>
    </div>`,
  }), {
    onOpen: (el, fechar) => {
      $$('[data-c]', el).forEach((b) => b.addEventListener('click', () => { fechar(); abrirTelaComanda(b.dataset.c); }));
      $('#nova-ok', el).addEventListener('click', async () => {
        const id = await rpc('abrir_comanda', { p_mesa_id: mesaId, p_cliente_nome: $('#nova-nome', el).value });
        fechar();
        await carregarAbertas();
        abrirTelaComanda(id, true);
      });
    },
  });
}

function novaAvulsa() {
  modal(dlg({
    titulo: 'Comanda balcão',
    sub: 'Para cliente sem mesa (balcão, em pé, delivery).',
    corpo: '<div class="field" style="margin:0"><label>Nome do cliente</label><input id="av-nome" placeholder="Ex: Maria"></div>',
    rodape: '<button data-fechar>Cancelar</button><button class="primary" id="av-ok">Abrir comanda</button>',
  }), {
    onOpen: (el, fechar) => {
      const ok = async () => {
        const nome = $('#av-nome', el).value.trim();
        if (!nome) return toast('Informe o nome', 'erro');
        const id = await rpc('abrir_comanda', { p_mesa_id: null, p_cliente_nome: nome });
        fechar();
        await carregarAbertas();
        abrirTelaComanda(id, true);
      };
      $('#av-ok', el).addEventListener('click', ok);
      $('#av-nome', el).addEventListener('keydown', (e) => e.key === 'Enter' && ok());
    },
  });
}

async function abrirTelaComanda(id, irParaCardapio = false) {
  await carregarAbertas();
  st.comanda = st.abertas.find((c) => c.id === id);
  if (!st.comanda) { toast('Comanda não está mais aberta'); st.tela = 'mesas'; return render(); }
  await carregarItens();
  st.carrinho.clear();
  st.tela = irParaCardapio ? 'cardapio' : 'comanda';
  render();
  scrollTo(0, 0);
}

function tituloComanda(c) {
  const partes = [];
  if (c.mesa_numero) partes.push(`Mesa ${c.mesa_numero}`);
  if (c.cliente_nome) partes.push(esc(c.cliente_nome));
  return partes.join(' · ') || 'Comanda';
}

function telaComanda() {
  const c = st.comanda;
  const porPedido = {};
  st.itens.forEach((i) => (porPedido[i.pedido_id] ||= { ped: i.pedidos, itens: [] }).itens.push(i));
  const pedidos = Object.values(porPedido).reverse(); // mais recente primeiro
  const qtdItens = st.itens.filter((i) => !i.cancelado).reduce((s, i) => s + i.quantidade, 0);
  const pct = Number(bar.taxa_servico);
  const taxa = Math.round(c.subtotal * pct) / 100;

  app.innerHTML = `
    <button class="back" id="voltar">${ico('back', 'sm')} Mesas</button>
    <div class="page-head">
      <div class="titles"><div class="eyebrow">Comanda</div><h1>${tituloComanda(c)}</h1>
        <p>${ico('clock', 'sm')} Aberta há ${tempo(c.aberta_em)} · ${esc(c.garcom_nome || '')}</p></div>
      <div class="actions">
        ${perfil.papel === 'admin' ? `<button class="danger" id="cancelar-com">${ico('trash', 'sm')} Cancelar</button>` : ''}
        <button class="primary" id="add">${ico('plus')} Adicionar itens</button>
      </div>
    </div>

    <div class="grid grid-side">
      <div class="stack">
        ${pedidos.length === 0 ? `<div class="card">${vazio('Nenhum item ainda', 'Toque em “Adicionar itens” para lançar o primeiro pedido.', 'cart')}</div>` : ''}
        ${pedidos.map(({ ped, itens }) => `
          <div class="card pedido-bloco">
            <div class="ph">
              <div class="row"><b>Pedido #${ped.numero}</b><span class="subtle">${new Date(ped.criado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>
              <span class="badge ${ped.status}"><span class="dot"></span>${NOMES_STATUS[ped.status] || ped.status}</span>
            </div>
            ${itens.map((i) => `
              <div class="item-linha ${i.cancelado ? 'cancelado' : ''}">
                <span class="q">${i.quantidade}×</span>
                <div class="grow"><div class="nome">${esc(i.produto_nome)}${tagFora(i)}</div>
                  ${i.observacao ? `<div class="obs">${esc(i.observacao)}</div>` : ''}
                  ${i.cancelado ? `<div class="subtle">Cancelado${i.motivo_cancel ? ': ' + esc(i.motivo_cancel) : ''}</div>` : ''}</div>
                <span class="preco">${brl(i.quantidade * i.preco_unitario)}</span>
                ${i.cancelado || ['pronto', 'entregue'].includes(ped.status) ? '<span style="width:34px"></span>'
                  : `<button class="icon small ghost" data-cancel="${i.id}" title="Cancelar item">${ico('x', 'sm')}</button>`}
              </div>`).join('')}
          </div>`).join('')}
      </div>

      <div class="card resumo-conta" style="position:sticky;top:24px">
        <div class="card-head" style="margin-bottom:8px"><h2>Resumo da conta</h2><span class="badge">${qtdItens} ${qtdItens === 1 ? 'item' : 'itens'}</span></div>
        <div class="linha"><span>Subtotal</span><b>${brl(c.subtotal)}</b></div>
        <div class="linha"><span>Serviço (${pct}%)</span><b>${brl(taxa)}</b></div>
        <div class="linha total"><span>Total previsto</span><b>${brl(c.subtotal + taxa)}</b></div>
        <button class="good block lg mt" id="fechar" ${c.subtotal > 0 ? '' : 'disabled'}>${ico('receipt')} Fechar conta</button>
      </div>
    </div>
  `;
  $('#voltar').addEventListener('click', voltarMesas);
  $('#add').addEventListener('click', () => { st.tela = 'cardapio'; render(); scrollTo(0, 0); });
  $('#fechar').addEventListener('click', modalFechar);
  $('#cancelar-com')?.addEventListener('click', async () => {
    if (!(await confirmar('Cancelar a comanda inteira? Os itens voltam para o estoque.', { sim: 'Cancelar comanda', perigo: true }))) return;
    await rpc('cancelar_comanda', { p_comanda_id: c.id, p_motivo: 'Cancelada pelo admin' });
    toast('Comanda cancelada', 'ok');
    voltarMesas();
  });
  $$('[data-cancel]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmar('Cancelar este item? O estoque volta.', { sim: 'Cancelar item', perigo: true }))) return;
    await rpc('cancelar_item', { p_item_id: b.dataset.cancel, p_motivo: null });
    await carregarItens();
    render();
  }));
}

async function voltarMesas() {
  st.tela = 'mesas';
  st.comanda = null;
  await carregarAbertas();
  render();
}

// ---------------- cardápio ----------------
function totalCarrinho() {
  let qtd = 0, valor = 0;
  st.carrinho.forEach((v, id) => {
    const p = st.produtos.find((x) => x.id === id);
    qtd += v.qtd; valor += v.qtd * Number(p?.preco || 0);
  });
  return { qtd, valor };
}

function gruposCardapio() {
  const grupos = {};
  st.produtos.forEach((p) => {
    const cat = p.categorias?.nome || 'Outros';
    (grupos[cat] ||= { ordem: p.categorias?.ordem ?? 999, itens: [] }).itens.push(p);
  });
  return Object.entries(grupos).sort((a, b) => a[1].ordem - b[1].ordem || a[0].localeCompare(b[0]));
}

function telaCardapio() {
  const todos = gruposCardapio();
  app.innerHTML = `
    <button class="back" id="voltar">${ico('back', 'sm')} ${tituloComanda(st.comanda)}</button>
    <div class="page-head" style="margin-bottom:16px">
      <div class="titles"><div class="eyebrow">Novo pedido</div><h1>Cardápio</h1></div>
    </div>
    <div class="input-icon">${ico('search')}<input id="busca" placeholder="Buscar produto..." value="${esc(st.busca)}" autocomplete="off"></div>
    <div class="cat-chips">
      <button class="chip ${st.cat ? '' : 'ativo'}" data-cat="">Todos</button>
      ${todos.map(([cat]) => `<button class="chip ${st.cat === cat ? 'ativo' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
    </div>
    <div id="lista"></div>
    <div class="carrinho" id="carrinho"></div>
  `;
  $('#voltar').addEventListener('click', () => { st.tela = 'comanda'; render(); });
  $('#busca').addEventListener('input', (e) => { st.busca = e.target.value; renderLista(); });
  $$('[data-cat]').forEach((b) => b.addEventListener('click', () => {
    st.cat = b.dataset.cat;
    $$('[data-cat]').forEach((x) => x.classList.toggle('ativo', x === b));
    renderLista();
  }));
  renderLista();
}

// Só redesenha a lista e o carrinho (mantém foco na busca)
function renderLista() {
  const termo = st.busca.toLowerCase().trim();
  const grupos = gruposCardapio()
    .filter(([cat]) => !st.cat || cat === st.cat)
    .map(([cat, g]) => [cat, g.itens.filter((p) => !termo || p.nome.toLowerCase().includes(termo))])
    .filter(([, itens]) => itens.length);

  $('#lista').innerHTML = grupos.length ? grupos.map(([cat, itens]) => `
    <div class="menu-group"><h2>${esc(cat)}</h2>
      <div class="menu-list">${itens.map((p) => {
        const n = st.carrinho.get(p.id)?.qtd || 0;
        return `<div class="produto ${n ? 'sel' : ''}">
          <div style="position:relative">${foto(p)}${n ? `<span class="qtd-badge">${n}</span>` : ''}</div>
          <div class="corpo">
            <div><div class="nome">${esc(p.nome)}</div>
              ${p.descricao ? `<div class="desc">${esc(p.descricao)}</div>` : ''}</div>
            <div class="linha"><span class="preco">${brl(p.preco)}</span>
              <div class="qtd">
                <button data-menos="${p.id}" ${n ? '' : 'disabled'} aria-label="Menos">${ico('minus', 'sm')}</button>
                <span>${n}</span>
                <button class="mais" data-mais="${p.id}" aria-label="Mais">${ico('plus', 'sm')}</button>
              </div></div>
          </div></div>`;
      }).join('')}</div></div>`).join('')
    : `<div class="card mt">${vazio('Nada encontrado', st.produtos.length ? 'Tente outro nome.' : 'Cadastre produtos em Gestão → Cardápio.', 'search')}</div>`;

  $$('[data-mais]').forEach((b) => b.addEventListener('click', () => mudarQtd(b.dataset.mais, 1)));
  $$('[data-menos]').forEach((b) => b.addEventListener('click', () => mudarQtd(b.dataset.menos, -1)));

  const { qtd, valor } = totalCarrinho();
  $('#carrinho').innerHTML = `
    <div class="grow"><div class="subtle">${qtd} ${qtd === 1 ? 'item' : 'itens'} no pedido</div><b>${brl(valor)}</b></div>
    <button class="primary lg" id="revisar" ${qtd ? '' : 'disabled'}>Revisar ${ico('send', 'sm')}</button>`;
  $('#revisar').addEventListener('click', modalRevisar);
}

function mudarQtd(id, delta) {
  const atual = st.carrinho.get(id) || { qtd: 0, obs: '' };
  atual.qtd = Math.max(0, Math.min(99, atual.qtd + delta));
  if (atual.qtd === 0) st.carrinho.delete(id); else st.carrinho.set(id, atual);
  renderLista();
}

function modalRevisar() {
  const { valor } = totalCarrinho();
  const linhas = [...st.carrinho.entries()].map(([id, v]) => {
    const p = st.produtos.find((x) => x.id === id);
    return `<div class="field">
      <div class="row between" style="margin-bottom:6px"><b>${v.qtd}× ${esc(p.nome)}</b><span class="tnum">${brl(v.qtd * p.preco)}</span></div>
      <input data-obs="${id}" placeholder="Observação (ex: sem gelo)" value="${esc(v.obs)}">
    </div>`;
  }).join('');
  modal(dlg({
    titulo: 'Revisar pedido',
    sub: tituloComanda(st.comanda),
    corpo: `${linhas}
      <div class="field"><label>Observação geral</label><input id="obs-geral" placeholder="Opcional"></div>
      <div class="row between" style="padding-top:8px;border-top:1px solid var(--border)"><span class="muted">Total do pedido</span><b style="font-size:20px" class="tnum">${brl(valor)}</b></div>`,
    rodape: `<button data-fechar>Voltar</button><button class="primary" id="enviar">${ico('send', 'sm')} Enviar pro bar</button>`,
  }), {
    onOpen: (el, fechar) => {
      $('#enviar', el).addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        $$('[data-obs]', el).forEach((i) => { st.carrinho.get(i.dataset.obs).obs = i.value; });
        const itens = [...st.carrinho.entries()].map(([produto_id, v]) => ({ produto_id, quantidade: v.qtd, observacao: v.obs }));
        try {
          await rpc('criar_pedido', { p_comanda_id: st.comanda.id, p_itens: itens, p_observacao: $('#obs-geral', el).value });
          const algoDoBar = itens.some((i) => st.produtos.find((p) => p.id === i.produto_id)?.vai_pro_bar !== false);
          toast(algoDoBar ? 'Pedido enviado para o bar' : 'Pedido lançado na comanda', 'ok');
          fechar();
          st.carrinho.clear();
          st.busca = '';
          st.cat = '';
          await carregarItens();
          st.tela = 'comanda';
          render();
        } catch { btn.disabled = false; }
      });
    },
  });
}

// ---------------- fechar conta ----------------
function modalFechar() {
  const sub = Number(st.comanda.subtotal);
  const pct = Number(bar.taxa_servico);
  const formas = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito', outro: 'Outro' };

  modal(dlg({
    titulo: 'Fechar conta',
    sub: tituloComanda(st.comanda),
    corpo: `
      <div class="resumo-conta">
        <div class="linha"><span>Subtotal</span><b>${brl(sub)}</b></div>
        <div class="linha"><label class="check" style="color:var(--text-2)"><input type="checkbox" id="f-taxa" checked> Taxa de serviço ${pct}%</label><b id="f-taxa-v"></b></div>
        <div class="linha" style="align-items:center"><span>Desconto (R$)</span>
          <input id="f-desc" type="number" min="0" step="0.01" value="0" style="max-width:120px;text-align:right;height:38px"></div>
        <div class="linha total"><span>Total</span><b id="f-total"></b></div>
      </div>
      <div class="section-head" style="margin:20px 0 10px"><h2>Pagamento</h2>
        <button class="small ghost" id="f-add">${ico('plus', 'sm')} Dividir</button></div>
      <div id="f-pags"></div>
      <div class="alert info" id="f-resto" style="margin-top:8px"></div>`,
    rodape: `<button data-fechar>Voltar</button><button class="good" id="f-ok">${ico('check', 'sm')} Confirmar pagamento</button>`,
  }), {
    onOpen: (el, fechar) => {
      const pags = $('#f-pags', el);
      const linhaPag = (forma = 'pix', valor = '') => {
        const d = document.createElement('div');
        d.className = 'row pag';
        d.style.marginBottom = '8px';
        d.style.flexWrap = 'nowrap';
        d.innerHTML = `<select style="flex:1">${Object.entries(formas).map(([k, v]) =>
          `<option value="${k}" ${k === forma ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <input type="number" min="0" step="0.01" value="${valor}" placeholder="Valor" style="flex:1;text-align:right">
          <button class="icon ghost" title="Remover">${ico('x', 'sm')}</button>`;
        d.querySelector('button').addEventListener('click', () => {
          if ($$('.pag', el).length > 1) { d.remove(); calc(); }
        });
        d.querySelectorAll('select,input').forEach((x) => x.addEventListener('input', calc));
        pags.append(d);
      };

      const totais = () => {
        const taxa = $('#f-taxa', el).checked ? Math.round(sub * pct) / 100 : 0;
        const desc = Number($('#f-desc', el).value || 0);
        const total = Math.round((sub + taxa - desc) * 100) / 100;
        const lista = $$('.pag', el).map((r) => ({
          forma: r.querySelector('select').value,
          valor: Number(r.querySelector('input').value || 0),
        })).filter((p) => p.valor > 0);
        const pago = lista.reduce((s, p) => s + p.valor, 0);
        return { taxa, desc, total, lista, pago };
      };

      function calc() {
        const { taxa, total, lista, pago } = totais();
        $('#f-taxa-v', el).textContent = brl(taxa);
        $('#f-total', el).textContent = brl(total);
        const dif = Math.round((pago - total) * 100) / 100;
        const dinheiro = lista.filter((p) => p.forma === 'dinheiro').reduce((s, p) => s + p.valor, 0);
        const resto = $('#f-resto', el);
        let cor, txt, icone;
        if (dif < 0) { cor = 'var(--warning)'; txt = `Falta ${brl(-dif)}`; icone = 'alert'; }
        else if (dif > 0 && dinheiro >= dif) { cor = 'var(--good)'; txt = `Troco: ${brl(dif)}`; icone = 'money'; }
        else if (dif > 0) { cor = 'var(--critical)'; txt = `Passou ${brl(dif)} do total`; icone = 'alert'; }
        else { cor = 'var(--good)'; txt = 'Valor certo'; icone = 'check'; }
        resto.innerHTML = `${ico(icone)}<b style="color:${cor}">${txt}</b>`;
      }

      linhaPag('pix', '');
      // 1ª linha já vem com o total
      const preencher = () => {
        const { total } = totais();
        const linhas = $$('.pag', el);
        if (linhas.length === 1) linhas[0].querySelector('input').value = total.toFixed(2);
        calc();
      };
      $('#f-taxa', el).addEventListener('change', preencher);
      $('#f-desc', el).addEventListener('input', preencher);
      $('#f-add', el).addEventListener('click', () => { linhaPag('dinheiro', ''); calc(); });
      preencher();

      $('#f-ok', el).addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const { total, lista, pago, desc } = totais();
        let dif = Math.round((pago - total) * 100) / 100;
        if (dif < 0) return toast(`Falta ${brl(-dif)}`, 'erro');
        // tira o troco do dinheiro (troco não é faturamento)
        if (dif > 0) {
          for (const p of lista.filter((x) => x.forma === 'dinheiro')) {
            const tira = Math.min(p.valor, dif);
            p.valor = Math.round((p.valor - tira) * 100) / 100;
            dif = Math.round((dif - tira) * 100) / 100;
          }
          if (dif > 0) return toast('Valor pago passou do total (só dinheiro pode ter troco)', 'erro');
        }
        btn.disabled = true;
        try {
          await rpc('fechar_comanda', {
            p_comanda_id: st.comanda.id,
            p_cobrar_taxa: $('#f-taxa', el).checked,
            p_desconto: desc,
            p_pagamentos: lista.filter((p) => p.valor > 0),
          });
          toast(`Conta fechada: ${brl(total)}`, 'ok');
          fechar();
          voltarMesas();
        } catch { btn.disabled = false; }
      });
    },
  });
}

// ---------------- tempo real ----------------
sb.channel('garcom-' + perfil.id)
  .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pedidos', filter: `bar_id=eq.${perfil.bar_id}` },
    async (payload) => {
      const p = payload.new;
      if (p.status === 'pronto' && p.garcom_id === perfil.id && payload.old?.status !== 'pronto') {
        toast(`Pedido #${p.numero} PRONTO! Buscar no bar.`, 'ok');
        bip(3);
      }
      if (st.tela === 'comanda' && st.comanda && p.comanda_id === st.comanda.id) {
        await carregarItens();
        render();
      }
    })
  .subscribe();

// atualiza mesas de tempos em tempos
setInterval(async () => {
  if (st.tela === 'mesas' && !document.querySelector('.modal-bg')) { await carregarAbertas(); render(); }
}, 20000);

// ---------------- início ----------------
await carregarBase();
await carregarAbertas();
// link direto do histórico: garcom.html#comanda=ID
const link = new URLSearchParams(location.hash.slice(1)).get('comanda');
if (link) { history.replaceState(null, '', location.pathname); await abrirTelaComanda(link); } else render();

