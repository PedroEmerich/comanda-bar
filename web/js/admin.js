import { sb, $, $$, esc, brl, num, toast, rpc, q, modal, confirmar, exigirLogin } from './core.js';

const ctx = await exigirLogin(['admin']);
const BAR = ctx.perfil.bar_id;
const box = $('#conteudo');
const UNIDADES = ['un', 'ml', 'l', 'g', 'kg'];

let aba = 'cardapio';
$$('[data-aba]').forEach((b) => b.addEventListener('click', () => {
  aba = b.dataset.aba;
  $$('[data-aba]').forEach((x) => x.classList.toggle('ativo', x === b));
  abrir();
}));

function abrir() {
  ({ cardapio: abaCardapio, estoque: abaEstoque, mesas: abaMesas, equipe: abaEquipe, config: abaConfig })[aba]();
}

// =====================================================================
// CARDÁPIO
// =====================================================================
async function abaCardapio() {
  const [cats, prods, fichas, insumos] = await Promise.all([
    q(sb.from('categorias').select('*').order('ordem').order('nome')),
    q(sb.from('produtos').select('*').order('nome')),
    q(sb.from('ficha_tecnica').select('*')),
    q(sb.from('insumos').select('id,nome,unidade,custo_unitario')),
  ]);
  const custoProd = (id) => fichas.filter((f) => f.produto_id === id).reduce((s, f) => {
    const ins = insumos.find((i) => i.id === f.insumo_id);
    return s + Number(f.quantidade) * Number(ins?.custo_unitario || 0);
  }, 0);
  const nomeCat = (id) => cats.find((c) => c.id === id)?.nome || '—';

  box.innerHTML = `
    <div class="grid grid-2" style="align-items:start">
      <div class="card">
        <div class="row between"><h2>Categorias</h2><button class="small primary" id="nova-cat">+ Nova</button></div>
        <table>${cats.map((c) => `<tr><td>${esc(c.nome)}</td><td class="muted">ordem ${c.ordem}</td>
          <td style="text-align:right"><button class="small" data-ecat="${c.id}">Editar</button>
          <button class="small danger" data-dcat="${c.id}">✕</button></td></tr>`).join('') || '<tr><td class="muted">Nenhuma</td></tr>'}</table>
      </div>
      <div class="card muted">
        <b style="color:var(--text)">Como funciona o estoque?</b><br>
        Cada produto tem uma <b>ficha técnica</b>: os insumos que ele gasta.
        Ex: Caipirinha = 50 ml de cachaça + 1 limão. Long neck = 1 un de long neck.
        Ao enviar o pedido, o estoque baixa sozinho. Se cancelar, volta.
      </div>
    </div>
    <div class="card" style="margin-top:12px">
      <div class="row between"><h2>Produtos</h2><button class="primary" id="novo-prod">+ Novo produto</button></div>
      <div class="table-wrap"><table>
        <tr><th>Produto</th><th>Categoria</th><th class="num">Preço</th><th class="num">Custo</th><th class="num">Margem</th><th>Ficha</th><th></th></tr>
        ${prods.map((p) => {
          const custo = custoProd(p.id);
          const temFicha = fichas.some((f) => f.produto_id === p.id);
          const margem = p.preco > 0 ? ((p.preco - custo) / p.preco) * 100 : 0;
          return `<tr style="${p.ativo ? '' : 'opacity:.45'}">
            <td>${esc(p.nome)}${p.ativo ? '' : ' <span class="badge">inativo</span>'}</td>
            <td>${esc(nomeCat(p.categoria_id))}</td>
            <td class="num">${brl(p.preco)}</td>
            <td class="num">${temFicha ? brl(custo) : '—'}</td>
            <td class="num">${temFicha ? num(margem, 0) + '%' : '—'}</td>
            <td>${temFicha ? '✔' : '<span class="badge baixo">sem ficha</span>'}</td>
            <td style="white-space:nowrap;text-align:right">
              <button class="small" data-ficha="${p.id}">Ficha</button>
              <button class="small" data-eprod="${p.id}">Editar</button></td></tr>`;
        }).join('') || '<tr><td colspan="7" class="muted">Nenhum produto ainda.</td></tr>'}
      </table></div>
    </div>`;

  $('#nova-cat').addEventListener('click', () => formCategoria());
  $$('[data-ecat]').forEach((b) => b.addEventListener('click', () => formCategoria(cats.find((c) => c.id === b.dataset.ecat))));
  $$('[data-dcat]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmar('Apagar categoria? Os produtos ficam sem categoria.'))) return;
    await q(sb.from('categorias').delete().eq('id', b.dataset.dcat));
    abaCardapio();
  }));
  $('#novo-prod').addEventListener('click', () => formProduto(null, cats));
  $$('[data-eprod]').forEach((b) => b.addEventListener('click', () => formProduto(prods.find((p) => p.id === b.dataset.eprod), cats)));
  $$('[data-ficha]').forEach((b) => b.addEventListener('click', () =>
    formFicha(prods.find((p) => p.id === b.dataset.ficha), fichas.filter((f) => f.produto_id === b.dataset.ficha), insumos)));
}

function formCategoria(c = null) {
  modal(`<h2>${c ? 'Editar' : 'Nova'} categoria</h2>
    <div class="field"><label>Nome</label><input id="c-nome" value="${esc(c?.nome || '')}"></div>
    <div class="field"><label>Ordem no cardápio (menor aparece primeiro)</label><input id="c-ordem" type="number" value="${c?.ordem ?? 0}"></div>
    <div class="row" style="justify-content:flex-end"><button data-fechar>Voltar</button><button class="primary" id="ok">Salvar</button></div>`, {
    onOpen: (el, fechar) => $('#ok', el).addEventListener('click', async () => {
      const dados = { nome: $('#c-nome', el).value.trim(), ordem: Number($('#c-ordem', el).value || 0) };
      if (!dados.nome) return toast('Informe o nome', 'erro');
      if (c) await q(sb.from('categorias').update(dados).eq('id', c.id));
      else await q(sb.from('categorias').insert({ ...dados, bar_id: BAR }));
      fechar(); abaCardapio();
    }),
  });
}

function formProduto(p, cats) {
  modal(`<h2>${p ? 'Editar' : 'Novo'} produto</h2>
    <div class="field"><label>Nome</label><input id="p-nome" value="${esc(p?.nome || '')}"></div>
    <div class="field"><label>Categoria</label><select id="p-cat"><option value="">— sem categoria —</option>
      ${cats.map((c) => `<option value="${c.id}" ${p?.categoria_id === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
    <div class="field"><label>Preço de venda (R$)</label><input id="p-preco" type="number" step="0.01" min="0" value="${p?.preco ?? ''}"></div>
    <div class="field"><label>Descrição (opcional)</label><input id="p-desc" value="${esc(p?.descricao || '')}"></div>
    ${p ? '' : `<label style="display:flex;gap:8px;align-items:center;color:var(--text)">
      <input type="checkbox" id="p-revenda" style="width:auto;min-height:auto">
      É revenda (cerveja, refri, água): criar insumo igual e baixar 1 un por venda</label>`}
    ${p ? `<label style="display:flex;gap:8px;align-items:center;color:var(--text)">
      <input type="checkbox" id="p-ativo" ${p.ativo ? 'checked' : ''} style="width:auto;min-height:auto"> Ativo no cardápio</label>` : ''}
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button data-fechar>Voltar</button><button class="primary" id="ok">Salvar</button></div>`, {
    onOpen: (el, fechar) => $('#ok', el).addEventListener('click', async () => {
      const dados = {
        nome: $('#p-nome', el).value.trim(),
        categoria_id: $('#p-cat', el).value || null,
        preco: Number($('#p-preco', el).value),
        descricao: $('#p-desc', el).value.trim() || null,
      };
      if (!dados.nome || !(dados.preco >= 0) || $('#p-preco', el).value === '') return toast('Preencha nome e preço', 'erro');
      if (p) {
        dados.ativo = $('#p-ativo', el).checked;
        await q(sb.from('produtos').update(dados).eq('id', p.id));
      } else {
        const novo = await q(sb.from('produtos').insert({ ...dados, bar_id: BAR }).select().single());
        if ($('#p-revenda', el).checked) {
          const ins = await q(sb.from('insumos').insert({ bar_id: BAR, nome: dados.nome, unidade: 'un' }).select().single());
          await q(sb.from('ficha_tecnica').insert({ bar_id: BAR, produto_id: novo.id, insumo_id: ins.id, quantidade: 1 }));
          toast('Produto e insumo criados. Lance a entrada no Estoque.', 'ok');
        }
      }
      fechar(); abaCardapio();
    }),
  });
}

function formFicha(prod, ficha, insumos) {
  if (!insumos.length) return toast('Cadastre insumos na aba Estoque primeiro.', 'erro');
  const opcoes = (sel) => insumos.map((i) =>
    `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.nome)} (${i.unidade})</option>`).join('');
  const linha = (f = {}) => `<div class="row ficha-linha" style="margin-bottom:8px">
    <select style="flex:2">${opcoes(f.insumo_id)}</select>
    <input type="number" step="0.001" min="0" placeholder="Qtd" value="${f.quantidade ?? ''}" style="flex:1">
    <button class="small danger" data-rm>✕</button></div>`;

  modal(`<h2>Ficha técnica · ${esc(prod.nome)}</h2>
    <p class="muted">Quanto de cada insumo sai em 1 unidade deste produto.</p>
    <div id="linhas">${(ficha.length ? ficha : [{}]).map(linha).join('')}</div>
    <button class="small" id="mais">+ Insumo</button>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button data-fechar>Voltar</button><button class="primary" id="ok">Salvar ficha</button></div>`, {
    onOpen: (el, fechar) => {
      const ligar = () => $$('[data-rm]', el).forEach((b) => { b.onclick = () => b.parentElement.remove(); });
      ligar();
      $('#mais', el).addEventListener('click', () => { $('#linhas', el).insertAdjacentHTML('beforeend', linha()); ligar(); });
      $('#ok', el).addEventListener('click', async () => {
        const linhas = $$('.ficha-linha', el).map((r) => ({
          bar_id: BAR, produto_id: prod.id,
          insumo_id: r.querySelector('select').value,
          quantidade: Number(r.querySelector('input').value),
        })).filter((l) => l.quantidade > 0);
        const ids = linhas.map((l) => l.insumo_id);
        if (new Set(ids).size !== ids.length) return toast('Insumo repetido na ficha', 'erro');
        await q(sb.from('ficha_tecnica').delete().eq('produto_id', prod.id));
        if (linhas.length) await q(sb.from('ficha_tecnica').insert(linhas));
        toast('Ficha salva', 'ok');
        fechar(); abaCardapio();
      });
    },
  });
}

// =====================================================================
// ESTOQUE
// =====================================================================
async function abaEstoque() {
  const insumos = await q(sb.from('insumos').select('*').order('nome'));
  const baixos = insumos.filter((i) => i.ativo && Number(i.quantidade) <= Number(i.estoque_minimo));
  const valorTotal = insumos.reduce((s, i) => s + Math.max(0, i.quantidade) * i.custo_unitario, 0);

  box.innerHTML = `
    <div class="grid grid-kpi" style="margin-bottom:12px">
      <div class="card kpi"><div class="rotulo">Valor em estoque</div><div class="valor">${brl(valorTotal)}</div></div>
      <div class="card kpi"><div class="rotulo">Insumos</div><div class="valor">${insumos.length}</div></div>
      <div class="card kpi"><div class="rotulo">⚠ Abaixo do mínimo</div><div class="valor" style="color:${baixos.length ? 'var(--critical)' : 'inherit'}">${baixos.length}</div></div>
    </div>
    ${baixos.length ? `<div class="card" style="border-color:var(--critical);margin-bottom:12px">
      <b>⚠ Comprar:</b> ${baixos.map((i) => `${esc(i.nome)} (${num(i.quantidade, 3)} ${i.unidade})`).join(' · ')}</div>` : ''}
    <div class="card">
      <div class="row between"><h2>Insumos</h2><button class="primary" id="novo-ins">+ Novo insumo</button></div>
      <div class="table-wrap"><table>
        <tr><th>Insumo</th><th class="num">Saldo</th><th class="num">Mínimo</th><th class="num">Custo médio</th><th class="num">Valor</th><th></th></tr>
        ${insumos.map((i) => {
          const baixo = Number(i.quantidade) <= Number(i.estoque_minimo);
          return `<tr style="${i.ativo ? '' : 'opacity:.45'}">
          <td>${esc(i.nome)} ${baixo && i.ativo ? '<span class="badge baixo">⚠ baixo</span>' : ''}</td>
          <td class="num"><b>${num(i.quantidade, 3)}</b> ${i.unidade}</td>
          <td class="num">${num(i.estoque_minimo, 3)}</td>
          <td class="num">${Number(i.custo_unitario).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 4 })}/${i.unidade}</td>
          <td class="num">${brl(Math.max(0, i.quantidade) * i.custo_unitario)}</td>
          <td style="white-space:nowrap;text-align:right">
            <button class="small good" data-mov="entrada" data-id="${i.id}">+ Entrada</button>
            <button class="small" data-mov="perda" data-id="${i.id}">Perda</button>
            <button class="small" data-mov="ajuste" data-id="${i.id}">Contagem</button>
            <button class="small" data-hist="${i.id}">Histórico</button>
            <button class="small" data-eins="${i.id}">Editar</button></td></tr>`;
        }).join('') || '<tr><td colspan="6" class="muted">Nenhum insumo.</td></tr>'}
      </table></div>
    </div>`;

  $('#novo-ins').addEventListener('click', () => formInsumo());
  $$('[data-eins]').forEach((b) => b.addEventListener('click', () => formInsumo(insumos.find((i) => i.id === b.dataset.eins))));
  $$('[data-mov]').forEach((b) => b.addEventListener('click', () => formMovimento(insumos.find((i) => i.id === b.dataset.id), b.dataset.mov)));
  $$('[data-hist]').forEach((b) => b.addEventListener('click', () => historico(insumos.find((i) => i.id === b.dataset.hist))));
}

function formInsumo(i = null) {
  modal(`<h2>${i ? 'Editar' : 'Novo'} insumo</h2>
    <div class="field"><label>Nome</label><input id="i-nome" value="${esc(i?.nome || '')}" placeholder="Ex: Cachaça 51, Limão, Long neck Heineken"></div>
    <div class="field"><label>Unidade</label><select id="i-un">${UNIDADES.map((u) => `<option ${i?.unidade === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
    <div class="field"><label>Estoque mínimo (alerta)</label><input id="i-min" type="number" step="0.001" min="0" value="${i?.estoque_minimo ?? 0}"></div>
    ${i ? `<label style="display:flex;gap:8px;align-items:center;color:var(--text)"><input type="checkbox" id="i-ativo" ${i.ativo ? 'checked' : ''} style="width:auto;min-height:auto"> Ativo</label>`
      : '<p class="muted">Depois de salvar, use “+ Entrada” para lançar a quantidade e o custo.</p>'}
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button data-fechar>Voltar</button><button class="primary" id="ok">Salvar</button></div>`, {
    onOpen: (el, fechar) => $('#ok', el).addEventListener('click', async () => {
      const dados = { nome: $('#i-nome', el).value.trim(), unidade: $('#i-un', el).value, estoque_minimo: Number($('#i-min', el).value || 0) };
      if (!dados.nome) return toast('Informe o nome', 'erro');
      if (i) await q(sb.from('insumos').update({ ...dados, ativo: $('#i-ativo', el).checked }).eq('id', i.id));
      else await q(sb.from('insumos').insert({ ...dados, bar_id: BAR }));
      fechar(); abaEstoque();
    }),
  });
}

function formMovimento(ins, tipo) {
  const titulos = { entrada: 'Entrada (compra)', perda: 'Perda (quebrou, venceu)', ajuste: 'Contagem (ajustar saldo)' };
  modal(`<h2>${titulos[tipo]} · ${esc(ins.nome)}</h2>
    <p class="muted">Saldo atual: ${num(ins.quantidade, 3)} ${ins.unidade}</p>
    <div class="field"><label>${tipo === 'ajuste' ? 'Quantidade contada agora' : 'Quantidade'} (${ins.unidade})</label>
      <input id="m-qtd" type="number" step="0.001" min="0"></div>
    ${tipo === 'entrada' ? `<div class="field"><label>Valor total pago (R$)</label><input id="m-total" type="number" step="0.01" min="0"></div>
      <p class="muted" id="m-unit"></p>` : ''}
    <div class="field"><label>Observação</label><input id="m-obs" placeholder="${tipo === 'entrada' ? 'Ex: NF 123, Atacadão' : ''}"></div>
    <div class="row" style="justify-content:flex-end"><button data-fechar>Voltar</button><button class="primary" id="ok">Lançar</button></div>`, {
    onOpen: (el, fechar) => {
      const unit = () => {
        const qd = Number($('#m-qtd', el).value), tot = Number($('#m-total', el)?.value);
        return qd > 0 && tot >= 0 ? tot / qd : null;
      };
      if (tipo === 'entrada') {
        const upd = () => { const u = unit(); $('#m-unit', el).textContent = u != null ? `Custo por ${ins.unidade}: ${brl(u)}` : ''; };
        $('#m-qtd', el).addEventListener('input', upd);
        $('#m-total', el).addEventListener('input', upd);
      }
      $('#ok', el).addEventListener('click', async () => {
        const qtd = Number($('#m-qtd', el).value);
        if ($('#m-qtd', el).value === '' || qtd < 0) return toast('Informe a quantidade', 'erro');
        const saldo = await rpc('movimentar_estoque', {
          p_insumo_id: ins.id, p_tipo: tipo, p_quantidade: qtd,
          p_custo_unitario: tipo === 'entrada' ? unit() : null,
          p_observacao: $('#m-obs', el).value || null,
        });
        toast(`Saldo agora: ${num(saldo, 3)} ${ins.unidade}`, 'ok');
        fechar(); abaEstoque();
      });
    },
  });
}

async function historico(ins) {
  const movs = await q(sb.from('movimentos_estoque').select('*, perfis:usuario_id(nome)')
    .eq('insumo_id', ins.id).order('criado_em', { ascending: false }).limit(100));
  const nomes = { entrada: 'Entrada', saida_venda: 'Venda', estorno: 'Estorno', ajuste: 'Contagem', perda: 'Perda' };
  modal(`<h2>Histórico · ${esc(ins.nome)}</h2>
    <div class="table-wrap"><table>
      <tr><th>Quando</th><th>Tipo</th><th class="num">Qtd</th><th>Obs</th></tr>
      ${movs.map((m) => `<tr><td>${new Date(m.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
        <td>${nomes[m.tipo]}</td>
        <td class="num" style="color:${m.quantidade < 0 ? 'var(--critical)' : 'var(--good)'}">${m.quantidade > 0 ? '+' : ''}${num(m.quantidade, 3)}</td>
        <td class="muted">${esc(m.observacao || '')} ${m.perfis?.nome ? '· ' + esc(m.perfis.nome) : ''}</td></tr>`).join('')
        || '<tr><td colspan="4" class="muted">Sem movimentos.</td></tr>'}
    </table></div>
    <p class="muted">Mostrando os últimos 100.</p>
    <div class="row" style="justify-content:flex-end"><button data-fechar>Fechar</button></div>`);
}

// =====================================================================
// MESAS
// =====================================================================
async function abaMesas() {
  const mesas = await q(sb.from('mesas').select('*').order('numero'));
  box.innerHTML = `<div class="card">
    <div class="row between"><h2>Mesas</h2>
      <div class="row"><button id="lote">+ Várias de uma vez</button><button class="primary" id="nova">+ Mesa</button></div></div>
    <table><tr><th>Nº</th><th>Nome / local</th><th>Ativa</th><th></th></tr>
      ${mesas.map((m) => `<tr style="${m.ativa ? '' : 'opacity:.45'}"><td><b>${m.numero}</b></td><td>${esc(m.nome || '')}</td>
        <td>${m.ativa ? 'sim' : 'não'}</td>
        <td style="text-align:right"><button class="small" data-em="${m.id}">Editar</button>
        <button class="small" data-tm="${m.id}">${m.ativa ? 'Desativar' : 'Ativar'}</button></td></tr>`).join('')}
    </table></div>`;

  const form = (m = null) => modal(`<h2>${m ? 'Editar' : 'Nova'} mesa</h2>
    <div class="field"><label>Número</label><input id="m-num" type="number" value="${m?.numero ?? (Math.max(0, ...mesas.map((x) => x.numero)) + 1)}"></div>
    <div class="field"><label>Nome / local (opcional)</label><input id="m-nome" value="${esc(m?.nome || '')}" placeholder="Ex: Varanda"></div>
    <div class="row" style="justify-content:flex-end"><button data-fechar>Voltar</button><button class="primary" id="ok">Salvar</button></div>`, {
    onOpen: (el, fechar) => $('#ok', el).addEventListener('click', async () => {
      const dados = { numero: Number($('#m-num', el).value), nome: $('#m-nome', el).value.trim() || null };
      if (m) await q(sb.from('mesas').update(dados).eq('id', m.id));
      else await q(sb.from('mesas').insert({ ...dados, bar_id: BAR }));
      fechar(); abaMesas();
    }),
  });

  $('#nova').addEventListener('click', () => form());
  $$('[data-em]').forEach((b) => b.addEventListener('click', () => form(mesas.find((m) => m.id === b.dataset.em))));
  $$('[data-tm]').forEach((b) => b.addEventListener('click', async () => {
    const m = mesas.find((x) => x.id === b.dataset.tm);
    await q(sb.from('mesas').update({ ativa: !m.ativa }).eq('id', m.id));
    abaMesas();
  }));
  $('#lote').addEventListener('click', () => modal(`<h2>Criar várias mesas</h2>
    <div class="row"><div class="field" style="flex:1"><label>Da mesa</label><input id="de" type="number" value="1"></div>
    <div class="field" style="flex:1"><label>Até a mesa</label><input id="ate" type="number" value="20"></div></div>
    <p class="muted">Números que já existem são pulados.</p>
    <div class="row" style="justify-content:flex-end"><button data-fechar>Voltar</button><button class="primary" id="ok">Criar</button></div>`, {
    onOpen: (el, fechar) => $('#ok', el).addEventListener('click', async () => {
      const de = Number($('#de', el).value), ate = Number($('#ate', el).value);
      if (!(de > 0 && ate >= de && ate - de < 200)) return toast('Faixa inválida', 'erro');
      const existentes = new Set(mesas.map((m) => m.numero));
      const novas = [];
      for (let n = de; n <= ate; n++) if (!existentes.has(n)) novas.push({ bar_id: BAR, numero: n });
      if (novas.length) await q(sb.from('mesas').insert(novas));
      toast(`${novas.length} mesas criadas`, 'ok');
      fechar(); abaMesas();
    }),
  }));
}

// =====================================================================
// EQUIPE
// =====================================================================
async function abaEquipe() {
  const [{ codigo_convite: codigo }, equipe] = await Promise.all([
    q(sb.from('bares').select('codigo_convite').eq('id', BAR).single()),
    q(sb.from('perfis').select('*').eq('bar_id', BAR).order('nome')),
  ]);
  const papeis = { admin: 'Admin (dono)', garcom: 'Garçom', bar: 'Bartender (tela do bar)', caixa: 'Caixa', pendente: 'Pendente' };

  box.innerHTML = `
    <div class="card" style="margin-bottom:12px">
      <h2>Convidar funcionário</h2>
      <p>1. A pessoa cria conta no app. 2. Digita o código: <b style="font-size:24px;letter-spacing:3px">${esc(codigo)}</b>
       3. Você libera aqui embaixo.</p>
      <button class="small" id="novo-cod">Gerar novo código</button>
    </div>
    <div class="card"><h2>Equipe</h2>
      <table><tr><th>Nome</th><th>Função</th><th>Ativo</th><th></th></tr>
      ${equipe.map((p) => `<tr data-p="${p.id}" style="${p.papel === 'pendente' ? 'background:#2a230c' : ''}">
        <td>${esc(p.nome)}${p.id === ctx.perfil.id ? ' <span class="badge">você</span>' : ''}</td>
        <td><select ${p.id === ctx.perfil.id ? 'disabled' : ''}>${Object.entries(papeis).map(([k, v]) =>
          `<option value="${k}" ${p.papel === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td><input type="checkbox" ${p.ativo ? 'checked' : ''} ${p.id === ctx.perfil.id ? 'disabled' : ''} style="width:auto;min-height:auto"></td>
        <td>${p.id === ctx.perfil.id ? '' : '<button class="small primary">Salvar</button>'}</td></tr>`).join('')}
      </table></div>`;

  $('#novo-cod').addEventListener('click', async () => {
    if (!(await confirmar('Gerar novo código? O antigo para de funcionar.'))) return;
    await rpc('novo_codigo_convite');
    abaEquipe();
  });
  $$('tr[data-p] button').forEach((b) => b.addEventListener('click', async () => {
    const tr = b.closest('tr');
    await rpc('alterar_funcionario', {
      p_id: tr.dataset.p,
      p_papel: tr.querySelector('select').value,
      p_ativo: tr.querySelector('input').checked,
    });
    toast('Salvo', 'ok');
    abaEquipe();
  }));
}

// =====================================================================
// CONFIG DO BAR
// =====================================================================
async function abaConfig() {
  const bar = await q(sb.from('bares').select('*').eq('id', BAR).single());
  box.innerHTML = `<div class="card" style="max-width:480px">
    <h2>Dados do bar</h2>
    <div class="field"><label>Nome</label><input id="b-nome" value="${esc(bar.nome)}"></div>
    <div class="field"><label>Taxa de serviço (%)</label><input id="b-taxa" type="number" step="0.5" min="0" max="100" value="${bar.taxa_servico}"></div>
    <button class="primary" id="ok">Salvar</button></div>`;
  $('#ok').addEventListener('click', async () => {
    await q(sb.from('bares').update({ nome: $('#b-nome').value.trim(), taxa_servico: Number($('#b-taxa').value) }).eq('id', BAR));
    toast('Salvo', 'ok');
  });
}

abrir();
