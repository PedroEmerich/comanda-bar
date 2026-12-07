import {
  sb, $, $$, esc, brl, toast, rpc, q, modal, confirmar, exigirLogin, ativarSom, bip, minutosDesde,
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
};

document.addEventListener('click', ativarSom, { once: true });

// ---------------- dados ----------------
async function carregarBase() {
  const [mesas, produtos] = await Promise.all([
    q(sb.from('mesas').select('*').eq('ativa', true).order('numero')),
    q(sb.from('produtos').select('id,nome,preco,descricao,categoria_id,categorias(nome,ordem)').eq('ativo', true).order('nome')),
  ]);
  st.mesas = mesas;
  st.produtos = produtos;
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

  app.innerHTML = `
    <div class="row between" style="margin-bottom:12px">
      <h1>Mesas</h1>
      <button class="primary" id="btn-avulsa">+ Comanda balcão</button>
    </div>
    <div class="grid grid-mesas">
      ${st.mesas.map((m) => {
        const cs = porMesa[m.id] || [];
        const total = cs.reduce((s, c) => s + Number(c.subtotal), 0);
        return `<div class="mesa ${cs.length ? 'ocupada' : ''}" data-mesa="${m.id}">
          <div class="num">${m.numero}</div>
          <div class="muted">${esc(m.nome || '')}</div>
          <div>${cs.length ? brl(total) : '<span class="muted">livre</span>'}</div>
          ${cs.length > 1 ? `<span class="badge">${cs.length} comandas</span>` : ''}
        </div>`;
      }).join('')}
    </div>
    ${avulsas.length ? `<h2 style="margin-top:20px">Balcão / sem mesa</h2>
      <div class="grid grid-2">${avulsas.map((c) => `
        <div class="card row between" data-comanda="${c.id}" style="cursor:pointer">
          <div><b>${esc(c.cliente_nome)}</b><div class="muted">${minutosDesde(c.aberta_em)} min · ${esc(c.garcom_nome || '')}</div></div>
          <b>${brl(c.subtotal)}</b>
        </div>`).join('')}</div>` : ''}
  `;

  $$('[data-mesa]').forEach((el) => el.addEventListener('click', () => clicarMesa(el.dataset.mesa)));
  $$('[data-comanda]').forEach((el) => el.addEventListener('click', () => abrirTelaComanda(el.dataset.comanda)));
  $('#btn-avulsa').addEventListener('click', novaAvulsa);
}

async function clicarMesa(mesaId) {
  const mesa = st.mesas.find((m) => m.id === mesaId);
  const cs = st.abertas.filter((c) => c.mesa_id === mesaId);
  if (cs.length === 1) return abrirTelaComanda(cs[0].id);

  if (cs.length === 0) {
    if (!(await confirmar(`Abrir comanda na mesa ${mesa.numero}?`))) return;
    const id = await rpc('abrir_comanda', { p_mesa_id: mesaId, p_cliente_nome: null });
    await carregarAbertas();
    return abrirTelaComanda(id, true);
  }

  // várias comandas na mesa
  modal(`<h2>Mesa ${mesa.numero}</h2>
    <div class="stack">
      ${cs.map((c) => `<button style="width:100%;text-align:left" data-c="${c.id}">
        ${esc(c.cliente_nome || 'Comanda')} · ${brl(c.subtotal)}</button>`).join('')}
      <div class="field"><label>Nova comanda separada (nome do cliente)</label><input id="nova-nome"></div>
      <button class="primary" id="nova-ok" style="width:100%">+ Nova comanda na mesa</button>
    </div>`, {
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
  modal(`<h2>Comanda balcão</h2>
    <div class="field"><label>Nome do cliente</label><input id="av-nome" autofocus></div>
    <div class="row" style="justify-content:flex-end">
      <button data-fechar>Voltar</button><button class="primary" id="av-ok">Abrir</button></div>`, {
    onOpen: (el, fechar) => {
      $('#av-ok', el).addEventListener('click', async () => {
        const nome = $('#av-nome', el).value.trim();
        if (!nome) return toast('Informe o nome', 'erro');
        const id = await rpc('abrir_comanda', { p_mesa_id: null, p_cliente_nome: nome });
        fechar();
        await carregarAbertas();
        abrirTelaComanda(id, true);
      });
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

  app.innerHTML = `
    <button class="small" id="voltar">← Mesas</button>
    <div class="row between" style="margin:12px 0">
      <div><h1 style="margin:0">${tituloComanda(c)}</h1>
        <div class="muted">Aberta há ${minutosDesde(c.aberta_em)} min · ${esc(c.garcom_nome || '')}</div></div>
      <div style="text-align:right"><div class="muted">Subtotal</div><div style="font-size:24px;font-weight:700">${brl(c.subtotal)}</div></div>
    </div>
    <div class="row" style="margin-bottom:16px">
      <button class="primary" id="add">+ Adicionar itens</button>
      <button class="good" id="fechar">Fechar conta</button>
      ${perfil.papel === 'admin' ? '<button class="danger" id="cancelar-com">Cancelar comanda</button>' : ''}
    </div>
    ${Object.keys(porPedido).length === 0 ? '<p class="muted">Nenhum item ainda.</p>' : ''}
    ${Object.values(porPedido).map(({ ped, itens }) => `
      <div class="card" style="margin-bottom:10px">
        <div class="row between"><b>Pedido #${ped.numero}</b><span class="badge ${ped.status}">${ped.status}</span></div>
        <table>${itens.map((i) => `
          <tr style="${i.cancelado ? 'text-decoration:line-through;opacity:.5' : ''}">
            <td>${i.quantidade}× ${esc(i.produto_nome)}${i.observacao ? `<div class="muted">${esc(i.observacao)}</div>` : ''}</td>
            <td class="num">${brl(i.quantidade * i.preco_unitario)}</td>
            <td style="width:40px">${i.cancelado ? '' : `<button class="small danger" data-cancel="${i.id}" title="Cancelar item">✕</button>`}</td>
          </tr>`).join('')}
        </table>
      </div>`).join('')}
  `;
  $('#voltar').addEventListener('click', voltarMesas);
  $('#add').addEventListener('click', () => { st.tela = 'cardapio'; render(); });
  $('#fechar').addEventListener('click', modalFechar);
  $('#cancelar-com')?.addEventListener('click', async () => {
    if (!(await confirmar('Cancelar a comanda inteira? O estoque volta.'))) return;
    await rpc('cancelar_comanda', { p_comanda_id: c.id, p_motivo: 'Cancelada pelo admin' });
    toast('Comanda cancelada', 'ok');
    voltarMesas();
  });
  $$('[data-cancel]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmar('Cancelar este item?'))) return;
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

function telaCardapio() {
  const termo = st.busca.toLowerCase();
  const lista = st.produtos.filter((p) => !termo || p.nome.toLowerCase().includes(termo));
  const grupos = {};
  lista.forEach((p) => {
    const cat = p.categorias?.nome || 'Outros';
    (grupos[cat] ||= { ordem: p.categorias?.ordem ?? 999, itens: [] }).itens.push(p);
  });
  const ordenados = Object.entries(grupos).sort((a, b) => a[1].ordem - b[1].ordem || a[0].localeCompare(b[0]));
  const { qtd, valor } = totalCarrinho();

  app.innerHTML = `
    <button class="small" id="voltar">← ${tituloComanda(st.comanda)}</button>
    <div class="field" style="margin-top:12px"><input id="busca" placeholder="Buscar produto..." value="${esc(st.busca)}"></div>
    ${ordenados.map(([cat, g]) => `
      <h2 style="margin-top:16px">${esc(cat)}</h2>
      ${g.itens.map((p) => {
        const n = st.carrinho.get(p.id)?.qtd || 0;
        return `<div class="produto">
          <div><div>${esc(p.nome)}</div><div class="muted">${brl(p.preco)}</div></div>
          <div class="qtd">
            <button data-menos="${p.id}" ${n ? '' : 'disabled'}>−</button>
            <span>${n}</span>
            <button data-mais="${p.id}">+</button>
          </div></div>`;
      }).join('')}`).join('')}
    ${lista.length === 0 ? '<p class="muted">Nada encontrado. Cadastre produtos em Gestão.</p>' : ''}
    <div class="carrinho row between">
      <div><b>${qtd} ${qtd === 1 ? 'item' : 'itens'}</b> · ${brl(valor)}</div>
      <button class="primary" id="revisar" ${qtd ? '' : 'disabled'}>Revisar e enviar</button>
    </div>
  `;
  $('#voltar').addEventListener('click', () => { st.tela = 'comanda'; render(); });
  const busca = $('#busca');
  busca.addEventListener('input', () => {
    st.busca = busca.value;
    const pos = busca.selectionStart;
    render();
    const b = $('#busca'); b.focus(); b.setSelectionRange(pos, pos);
  });
  $$('[data-mais]').forEach((b) => b.addEventListener('click', () => mudarQtd(b.dataset.mais, 1)));
  $$('[data-menos]').forEach((b) => b.addEventListener('click', () => mudarQtd(b.dataset.menos, -1)));
  $('#revisar').addEventListener('click', modalRevisar);
}

function mudarQtd(id, delta) {
  const atual = st.carrinho.get(id) || { qtd: 0, obs: '' };
  atual.qtd = Math.max(0, Math.min(99, atual.qtd + delta));
  if (atual.qtd === 0) st.carrinho.delete(id); else st.carrinho.set(id, atual);
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

function modalRevisar() {
  const linhas = [...st.carrinho.entries()].map(([id, v]) => {
    const p = st.produtos.find((x) => x.id === id);
    return `<div class="field">
      <label>${v.qtd}× ${esc(p.nome)} — ${brl(v.qtd * p.preco)}</label>
      <input data-obs="${id}" placeholder="Observação (ex: sem gelo)" value="${esc(v.obs)}">
    </div>`;
  }).join('');
  modal(`<h2>Enviar pedido · ${tituloComanda(st.comanda)}</h2>
    ${linhas}
    <div class="field"><label>Observação geral</label><input id="obs-geral"></div>
    <div class="row" style="justify-content:flex-end">
      <button data-fechar>Voltar</button>
      <button class="primary" id="enviar">Enviar pro bar</button></div>`, {
    onOpen: (el, fechar) => {
      $('#enviar', el).addEventListener('click', async (e) => {
        e.target.disabled = true;
        $$('[data-obs]', el).forEach((i) => { st.carrinho.get(i.dataset.obs).obs = i.value; });
        const itens = [...st.carrinho.entries()].map(([produto_id, v]) => ({ produto_id, quantidade: v.qtd, observacao: v.obs }));
        try {
          await rpc('criar_pedido', { p_comanda_id: st.comanda.id, p_itens: itens, p_observacao: $('#obs-geral', el).value });
          toast('Pedido enviado ✔', 'ok');
          fechar();
          st.carrinho.clear();
          st.busca = '';
          await carregarItens();
          st.tela = 'comanda';
          render();
        } catch { e.target.disabled = false; }
      });
    },
  });
}

// ---------------- fechar conta ----------------
function modalFechar() {
  const sub = Number(st.comanda.subtotal);
  const pct = Number(bar.taxa_servico);
  const formas = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito', outro: 'Outro' };

  modal(`<h2>Fechar conta · ${tituloComanda(st.comanda)}</h2>
    <table>
      <tr><td>Subtotal</td><td class="num">${brl(sub)}</td></tr>
      <tr><td><label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--text)">
        <input type="checkbox" id="f-taxa" checked style="width:auto;min-height:auto"> Taxa de serviço ${pct}%</label></td>
        <td class="num" id="f-taxa-v"></td></tr>
      <tr><td>Desconto (R$)</td><td class="num"><input id="f-desc" type="number" min="0" step="0.01" value="0" style="max-width:120px;text-align:right"></td></tr>
      <tr><td><b>Total</b></td><td class="num"><b id="f-total" style="font-size:22px"></b></td></tr>
    </table>
    <h3 style="margin-top:16px">Pagamento</h3>
    <div id="f-pags"></div>
    <button class="small" id="f-add">+ Outra forma (dividir)</button>
    <p id="f-resto" style="font-weight:600"></p>
    <div class="row" style="justify-content:flex-end">
      <button data-fechar>Voltar</button>
      <button class="good" id="f-ok">Confirmar pagamento</button></div>`, {
    onOpen: (el, fechar) => {
      const pags = $('#f-pags', el);
      const linhaPag = (forma = 'pix', valor = '') => {
        const d = document.createElement('div');
        d.className = 'row';
        d.style.marginBottom = '8px';
        d.innerHTML = `<select style="flex:1">${Object.entries(formas).map(([k, v]) =>
          `<option value="${k}" ${k === forma ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <input type="number" min="0" step="0.01" value="${valor}" placeholder="Valor" style="flex:1">
          <button class="small danger" title="Remover">✕</button>`;
        d.querySelector('button').addEventListener('click', () => { d.remove(); calc(); });
        d.querySelectorAll('select,input').forEach((x) => x.addEventListener('input', calc));
        pags.append(d);
      };

      const totais = () => {
        const taxa = $('#f-taxa', el).checked ? Math.round(sub * pct) / 100 : 0;
        const desc = Number($('#f-desc', el).value || 0);
        const total = Math.round((sub + taxa - desc) * 100) / 100;
        const lista = $$('#f-pags .row', el).map((r) => ({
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
        if (dif < 0) { resto.textContent = `Falta ${brl(-dif)}`; resto.style.color = 'var(--warning)'; }
        else if (dif > 0 && dinheiro >= dif) { resto.textContent = `Troco: ${brl(dif)}`; resto.style.color = 'var(--good)'; }
        else if (dif > 0) { resto.textContent = `Passou ${brl(dif)} do total`; resto.style.color = 'var(--critical)'; }
        else { resto.textContent = 'Valor certo ✔'; resto.style.color = 'var(--good)'; }
      }

      linhaPag('pix', '');
      // 1ª linha já vem com o total
      const preencher = () => {
        const { total } = totais();
        const primeira = $('#f-pags .row input', el);
        if (primeira && $$('#f-pags .row', el).length === 1) primeira.value = total.toFixed(2);
        calc();
      };
      $('#f-taxa', el).addEventListener('change', preencher);
      $('#f-desc', el).addEventListener('input', preencher);
      $('#f-add', el).addEventListener('click', () => { linhaPag('dinheiro', ''); calc(); });
      preencher();

      $('#f-ok', el).addEventListener('click', async (e) => {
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
        e.target.disabled = true;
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
        } catch { e.target.disabled = false; }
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
        toast(`🍹 Pedido #${p.numero} PRONTO! Buscar no bar.`, 'ok');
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
render();
