import { ordemProduto,
  sb, $, $$, esc, brl, num, toast, rpc, q, modal, dlg, confirmar, exigirLogin, ico, vazio, carregando, iniciais, NOMES_PAPEL, foto,
} from './core.js';

const ctx = await exigirLogin(['admin']);
const BAR = ctx.perfil.bar_id;
const box = $('#conteudo');
const UNIDADES = ['un', 'ml', 'l', 'g', 'kg'];

let aba = new URLSearchParams(location.hash.slice(1)).get('aba') || 'cardapio';
$$('[data-aba]').forEach((b) => {
  b.classList.toggle('ativo', b.dataset.aba === aba);
  b.addEventListener('click', () => {
    aba = b.dataset.aba;
    history.replaceState(null, '', '#aba=' + aba);
    $$('[data-aba]').forEach((x) => x.classList.toggle('ativo', x === b));
    abrir();
  });
});

function abrir() {
  box.innerHTML = carregando();
  ({ cardapio: abaCardapio, estoque: abaEstoque, mesas: abaMesas, equipe: abaEquipe, config: abaConfig })[aba]();
}

const kpi = (rotulo, valor, icone, extra = '', cls = '') => `<div class="card kpi ${cls}">
  <div class="rotulo"><span class="ico">${ico(icone)}</span>${rotulo}</div>
  <div class="valor">${valor}</div>${extra ? `<div class="extra">${extra}</div>` : ''}</div>`;

const rodapeSalvar = (txt = 'Salvar') => `<button data-fechar>Cancelar</button><button class="primary" id="ok">${txt}</button>`;

// =====================================================================
// CARDÁPIO
// =====================================================================
let temColBar = true;
async function abaCardapio() {
  const [cats, prods, fichas, insumos] = await Promise.all([
    q(sb.from('categorias').select('*').order('ordem').order('nome')),
    q(sb.from('produtos').select('*').order('nome')),
    q(sb.from('ficha_tecnica').select('*')),
    q(sb.from('insumos').select('id,nome,unidade,custo_unitario')),
  ]);
  prods.sort(ordemProduto);
  temColBar = !prods.length || prods.some((p) => 'vai_pro_bar' in p); // banco já rodou a atualização v3?
  const nomeCat = (id) => cats.find((c) => c.id === id)?.nome || '—';
  const temCusto = (p) => p.custo !== null && p.custo !== undefined;
  const margemDe = (p) => (p.preco > 0 ? ((p.preco - Number(p.custo)) / p.preco) * 100 : 0);
  const ativos = prods.filter((p) => p.ativo);
  const semFicha = ativos.filter((p) => !fichas.some((f) => f.produto_id === p.id));
  const semCusto = ativos.filter((p) => !temCusto(p));
  const margens = ativos.filter((p) => p.preco > 0 && temCusto(p)).map(margemDe);
  const margemMedia = margens.length ? margens.reduce((a, b) => a + b, 0) / margens.length : 0;

  // agrupa produtos por categoria
  const ordemCat = [...cats.map((c) => c.id), null];
  const porCat = ordemCat.map((cid) => [cid, prods.filter((p) => (p.categoria_id || null) === cid)]).filter(([, l]) => l.length);

  box.innerHTML = `
    <div class="grid grid-kpi">
      ${kpi('Produtos ativos', ativos.length, 'list', `${prods.length - ativos.length} inativos`)}
      ${kpi('Margem média', num(margemMedia, 0) + '%', 'percent', 'pelo custo que você informou')}
      ${kpi('Sem custo informado', semCusto.length, 'money', semCusto.length ? 'margem não calculada' : 'tudo certo')}
      ${kpi('Sem ficha técnica', semFicha.length, 'alert', semFicha.length ? 'não baixam estoque' : 'tudo certo')}
    </div>

    <div class="grid grid-side mt">
      <div class="card flush">
        <div class="card-head"><div><h2>Produtos</h2><p>Preço, custo informado por você e margem.</p></div>
          <button class="primary" id="novo-prod">${ico('plus')} Novo produto</button></div>
        ${prods.length ? `<div class="table-wrap"><table>
          <thead><tr><th>Produto</th><th class="num">Preço</th><th class="num">Custo</th><th class="num">Margem</th><th>Estoque</th><th></th></tr></thead>
          <tbody>
          ${porCat.map(([cid, lista]) => `
            <tr><td colspan="6" style="background:var(--surface-2);padding:8px 16px" class="subtle"><b>${esc(cid ? nomeCat(cid) : 'Sem categoria')}</b> · ${lista.length}</td></tr>
            ${lista.map((p) => {
              const temFicha = fichas.some((f) => f.produto_id === p.id);
              const margem = margemDe(p);
              const corM = margem >= 65 ? 'ok' : margem >= 45 ? 'warn' : 'crit';
              return `<tr class="${p.ativo ? '' : 'off'}">
                <td><div class="row" style="flex-wrap:nowrap;gap:12px">${foto({ ...p, categoria: nomeCat(p.categoria_id) }, 'sm')}
                  <div><div class="cell-main">${esc(p.nome)} ${p.ativo ? '' : '<span class="badge">inativo</span>'}</div>
                  ${p.descricao ? `<div class="cell-sub">${esc(p.descricao)}</div>` : ''}</div></div></td>
                <td class="num"><b>${brl(p.preco)}</b></td>
                <td class="num">${temCusto(p) ? brl(p.custo) : '<span class="badge warn">informar</span>'}</td>
                <td class="num">${temCusto(p) ? `<span class="badge ${corM}">${num(margem, 0)}%</span>` : '<span class="subtle">—</span>'}</td>
                <td>${temFicha ? `<span class="badge ok">${ico('check', 'sm')} baixa</span>` : '<span class="badge">sem ficha</span>'}</td>
                <td class="acoes">
                  <button class="small" data-ficha="${p.id}">${ico('box', 'sm')} Ficha</button>
                  <button class="small icon ghost" data-eprod="${p.id}" title="Editar">${ico('edit', 'sm')}</button></td></tr>`;
            }).join('')}`).join('')}
          </tbody></table></div>`
        : vazio('Nenhum produto ainda', 'Crie categorias e depois os produtos do cardápio.', 'list')}
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head" style="margin-bottom:8px"><h2>Categorias</h2>
            <button class="small" id="nova-cat">${ico('plus', 'sm')} Nova</button></div>
          ${cats.length ? cats.map((c) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:nowrap">
              <span class="badge" title="Ordem">${c.ordem}</span>
              <span class="grow">${esc(c.nome)}</span>
              <span class="subtle">${prods.filter((p) => p.categoria_id === c.id).length}</span>
              <button class="small icon ghost" data-ecat="${c.id}" title="Editar">${ico('edit', 'sm')}</button>
              <button class="small icon ghost" data-dcat="${c.id}" title="Apagar">${ico('trash', 'sm')}</button></div>`).join('')
            : '<p class="muted">Nenhuma categoria.</p>'}
        </div>
        <div class="alert info">${ico('info')}<div>
          <b>Como o estoque baixa?</b>
          <p class="muted" style="margin-top:4px">Cada produto tem uma <b>ficha técnica</b> com os insumos que gasta.
          Ex: Caipirinha = 50 ml de cachaça + 1 limão. Ao enviar o pedido, o estoque baixa sozinho. Se cancelar, volta.</p></div></div>
      </div>
    </div>`;

  $('#nova-cat').addEventListener('click', () => formCategoria());
  $$('[data-ecat]').forEach((b) => b.addEventListener('click', () => formCategoria(cats.find((c) => c.id === b.dataset.ecat))));
  $$('[data-dcat]').forEach((b) => b.addEventListener('click', async () => {
    if (!(await confirmar('Apagar categoria? Os produtos ficam sem categoria.', { sim: 'Apagar', perigo: true }))) return;
    await q(sb.from('categorias').delete().eq('id', b.dataset.dcat));
    abaCardapio();
  }));
  $('#novo-prod').addEventListener('click', () => formProduto(null, cats));
  $$('[data-eprod]').forEach((b) => b.addEventListener('click', () => formProduto(prods.find((p) => p.id === b.dataset.eprod), cats)));
  $$('[data-ficha]').forEach((b) => b.addEventListener('click', () =>
    formFicha(prods.find((p) => p.id === b.dataset.ficha), fichas.filter((f) => f.produto_id === b.dataset.ficha), insumos)));
}

function formCategoria(c = null) {
  modal(dlg({
    titulo: `${c ? 'Editar' : 'Nova'} categoria`,
    corpo: `<div class="field"><label>Nome</label><input id="c-nome" value="${esc(c?.nome || '')}" placeholder="Ex: Drinks"></div>
      <div class="field" style="margin:0"><label>Ordem no cardápio</label><input id="c-ordem" type="number" value="${c?.ordem ?? 0}">
      <div class="hint">Menor número aparece primeiro.</div></div>`,
    rodape: rodapeSalvar(),
  }), {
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
  modal(dlg({
    titulo: `${p ? 'Editar' : 'Novo'} produto`,
    corpo: `<div class="field"><label>Nome</label><input id="p-nome" value="${esc(p?.nome || '')}" placeholder="Ex: Caipirinha de limão"></div>
      <div class="row" style="gap:12px;align-items:flex-start">
        <div class="field grow"><label>Categoria</label><select id="p-cat"><option value="">— sem categoria —</option>
          ${cats.map((c) => `<option value="${c.id}" ${p?.categoria_id === c.id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
        <div class="field grow"><label>Preço de venda (R$)</label><input id="p-preco" type="number" step="0.01" min="0" value="${p?.preco ?? ''}" placeholder="0,00"></div>
      </div>
      <div class="row" style="gap:12px;align-items:flex-start">
        <div class="field grow"><label>Custo do produto (R$)</label><input id="p-custo" type="number" step="0.01" min="0" value="${p?.custo ?? ''}" placeholder="Quanto custa pra você">
          <div class="hint" id="p-margem">Usado no lucro e na margem.</div></div>
      </div>
      <div class="field"><label>Foto (link da imagem)</label><input id="p-foto" value="${esc(p?.foto_url || '')}" placeholder="https://...jpg">
        <div class="hint">Cole o endereço de uma foto do produto (botão direito na imagem → copiar endereço).</div></div>
      <div class="foto-preview" id="p-prev"></div>
      <div class="field"><label>Descrição (opcional)</label><input id="p-desc" value="${esc(p?.descricao || '')}" placeholder="Aparece no cardápio do garçom"></div>
      ${temColBar ? `<label class="check"><input type="checkbox" id="p-gel" ${p?.vai_pro_bar === false ? 'checked' : ''}>
        <span>Não vai para a tela do bar<div class="hint" style="margin:0">Geladeira (long neck, lata, água), cozinha ou garrafa. Só drinks e doses passam pelo bar.</div></span></label>` : ''}
      ${p ? `<label class="check"><input type="checkbox" id="p-ativo" ${p.ativo ? 'checked' : ''}> Ativo no cardápio</label>`
        : `<label class="check"><input type="checkbox" id="p-revenda">
          <span>É revenda (cerveja, refri, água)<div class="hint" style="margin:0">Cria insumo igual e baixa 1 un por venda.</div></span></label>`}`,
    rodape: rodapeSalvar(),
  }), {
    onOpen: (el, fechar) => {
      const prev = () => {
        const url = $('#p-foto', el).value.trim();
        $('#p-prev', el).innerHTML = url ? foto({ nome: $('#p-nome', el).value, foto_url: url }, 'lg') : '';
      };
      const marg = () => {
        const pr = Number($('#p-preco', el).value), cu = $('#p-custo', el).value;
        $('#p-margem', el).textContent = cu !== '' && pr > 0 ? `Margem: ${num(((pr - Number(cu)) / pr) * 100, 0)}% · lucro ${brl(pr - Number(cu))} por unidade` : 'Usado no lucro e na margem.';
      };
      $('#p-foto', el).addEventListener('change', prev);
      $('#p-foto', el).addEventListener('input', prev);
      $('#p-preco', el).addEventListener('input', marg);
      $('#p-custo', el).addEventListener('input', marg);
      prev(); marg();
      $('#ok', el).addEventListener('click', async () => {
      const dados = {
        nome: $('#p-nome', el).value.trim(),
        categoria_id: $('#p-cat', el).value || null,
        preco: Number($('#p-preco', el).value),
        descricao: $('#p-desc', el).value.trim() || null,
        custo: $('#p-custo', el).value === '' ? null : Number($('#p-custo', el).value),
        foto_url: $('#p-foto', el).value.trim() || null,
      };
      if (temColBar) dados.vai_pro_bar = !$('#p-gel', el).checked;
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
    });
    },
  });
}

function formFicha(prod, ficha, insumos) {
  if (!insumos.length) return toast('Cadastre insumos na aba Estoque primeiro.', 'erro');
  const opcoes = (sel) => insumos.map((i) =>
    `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.nome)} (${i.unidade})</option>`).join('');
  const linha = (f = {}) => `<div class="row ficha-linha" style="margin-bottom:8px;flex-wrap:nowrap">
    <select style="flex:2">${opcoes(f.insumo_id)}</select>
    <input type="number" step="0.001" min="0" placeholder="Qtd" value="${f.quantidade ?? ''}" style="flex:1;text-align:right">
    <button class="icon ghost" data-rm title="Remover">${ico('x', 'sm')}</button></div>`;

  modal(dlg({
    titulo: 'Ficha técnica',
    sub: `${esc(prod.nome)} · o que sai do estoque a cada unidade vendida`,
    corpo: `<div id="linhas">${(ficha.length ? ficha : [{}]).map(linha).join('')}</div>
      <button class="small ghost" id="mais">${ico('plus', 'sm')} Adicionar insumo</button>
`,
    rodape: rodapeSalvar('Salvar ficha'),
  }), {
    onOpen: (el, fechar) => {
      const calc = () => {};
      const ligar = () => {
        $$('[data-rm]', el).forEach((b) => { b.onclick = () => { b.parentElement.remove(); calc(); }; });
        $$('.ficha-linha select, .ficha-linha input', el).forEach((x) => { x.oninput = calc; });
      };
      ligar(); calc();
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
  const custoFmt = (v) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 4 });

  box.innerHTML = `
    <div class="grid grid-kpi">
      ${kpi('Valor em estoque', brl(valorTotal), 'money', 'a custo médio', 'destaque')}
      ${kpi('Insumos cadastrados', insumos.length, 'box')}
      ${kpi('Abaixo do mínimo', baixos.length, 'alert', baixos.length ? 'precisa comprar' : 'estoque em dia')}
    </div>
    ${baixos.length ? `<div class="alert crit mt">${ico('alert')}<div><b>Lista de compras</b>
      <p class="muted" style="margin-top:4px">${baixos.map((i) => `${esc(i.nome)} <span class="subtle">(${num(i.quantidade, 3)} ${i.unidade})</span>`).join(' · ')}</p></div></div>` : ''}

    <div class="card flush mt">
      <div class="card-head"><div><h2>Insumos</h2><p>Saldo atual, custo médio ponderado e valor parado.</p></div>
        <div class="row">
          <div class="input-icon" style="width:220px">${ico('search', 'sm')}<input id="filtro" placeholder="Filtrar..." style="height:38px"></div>
          <button class="primary" id="novo-ins">${ico('plus')} Novo insumo</button></div></div>
      ${insumos.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Insumo</th><th class="num">Saldo</th><th>Nível</th><th class="num">Custo médio</th><th class="num">Valor</th><th></th></tr></thead>
        <tbody>
        ${insumos.map((i) => {
          const baixo = Number(i.quantidade) <= Number(i.estoque_minimo);
          const nivel = Number(i.estoque_minimo) > 0 ? Math.min(100, (Number(i.quantidade) / (Number(i.estoque_minimo) * 3)) * 100) : 100;
          return `<tr class="${i.ativo ? '' : 'off'}" data-nome="${esc(i.nome.toLowerCase())}">
          <td><div class="cell-main">${esc(i.nome)}</div><div class="cell-sub">mínimo ${num(i.estoque_minimo, 3)} ${i.unidade}</div></td>
          <td class="num"><b>${num(i.quantidade, 3)}</b> <span class="subtle">${i.unidade}</span></td>
          <td style="min-width:120px">${baixo && i.ativo ? '<span class="badge crit">baixo</span>'
            : `<div class="hbar-track"><div class="hbar" style="width:${Math.max(4, nivel)}%;background:${nivel < 50 ? 'var(--warning)' : 'var(--good)'}"></div></div>`}</td>
          <td class="num">${custoFmt(i.custo_unitario)}<span class="subtle">/${i.unidade}</span></td>
          <td class="num">${brl(Math.max(0, i.quantidade) * i.custo_unitario)}</td>
          <td class="acoes">
            <button class="small good" data-mov="entrada" data-id="${i.id}">${ico('plus', 'sm')} Entrada</button>
            <button class="small" data-mov="perda" data-id="${i.id}">Perda</button>
            <button class="small" data-mov="ajuste" data-id="${i.id}">Contagem</button>
            <button class="small icon ghost" data-hist="${i.id}" title="Histórico">${ico('history', 'sm')}</button>
            <button class="small icon ghost" data-eins="${i.id}" title="Editar">${ico('edit', 'sm')}</button></td></tr>`;
        }).join('')}
        </tbody></table></div>`
      : vazio('Nenhum insumo', 'Cadastre o que você compra: garrafas, latas, frutas...', 'box')}
    </div>`;

  $('#filtro')?.addEventListener('input', (e) => {
    const t = e.target.value.toLowerCase();
    $$('tr[data-nome]').forEach((tr) => tr.classList.toggle('hidden', !tr.dataset.nome.includes(t)));
  });
  $('#novo-ins').addEventListener('click', () => formInsumo());
  $$('[data-eins]').forEach((b) => b.addEventListener('click', () => formInsumo(insumos.find((i) => i.id === b.dataset.eins))));
  $$('[data-mov]').forEach((b) => b.addEventListener('click', () => formMovimento(insumos.find((i) => i.id === b.dataset.id), b.dataset.mov)));
  $$('[data-hist]').forEach((b) => b.addEventListener('click', () => historico(insumos.find((i) => i.id === b.dataset.hist))));
}

function formInsumo(i = null) {
  modal(dlg({
    titulo: `${i ? 'Editar' : 'Novo'} insumo`,
    corpo: `<div class="field"><label>Nome</label><input id="i-nome" value="${esc(i?.nome || '')}" placeholder="Ex: Cachaça 51, Limão, Long neck Heineken"></div>
      <div class="row" style="gap:12px">
        <div class="field grow"><label>Unidade</label><select id="i-un">${UNIDADES.map((u) => `<option ${i?.unidade === u ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
        <div class="field grow"><label>Estoque mínimo (alerta)</label><input id="i-min" type="number" step="0.001" min="0" value="${i?.estoque_minimo ?? 0}"></div>
      </div>
      ${i ? `<label class="check"><input type="checkbox" id="i-ativo" ${i.ativo ? 'checked' : ''}> Ativo</label>`
        : '<div class="alert info">' + ico('info') + '<span>Depois de salvar, use <b>Entrada</b> para lançar quantidade e custo.</span></div>'}`,
    rodape: rodapeSalvar(),
  }), {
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
  const titulos = { entrada: 'Entrada de estoque', perda: 'Registrar perda', ajuste: 'Contagem de estoque' };
  const subs = { entrada: 'Compra de mercadoria', perda: 'Quebrou, venceu, derramou', ajuste: 'Ajusta o saldo para o valor contado' };
  modal(dlg({
    titulo: titulos[tipo],
    sub: `${esc(ins.nome)} · ${subs[tipo]}`,
    corpo: `<div class="alert info" style="margin-bottom:16px">${ico('box')}<span>Saldo atual: <b>${num(ins.quantidade, 3)} ${ins.unidade}</b></span></div>
      <div class="row" style="gap:12px;align-items:flex-start">
        <div class="field grow"><label>${tipo === 'ajuste' ? 'Quantidade contada' : 'Quantidade'} (${ins.unidade})</label>
          <input id="m-qtd" type="number" step="0.001" min="0"></div>
        ${tipo === 'entrada' ? '<div class="field grow"><label>Valor total pago (R$)</label><input id="m-total" type="number" step="0.01" min="0"><div class="hint" id="m-unit"></div></div>' : ''}
      </div>
      <div class="field" style="margin:0"><label>Observação</label><input id="m-obs" placeholder="${tipo === 'entrada' ? 'Ex: NF 123, Atacadão' : 'Opcional'}"></div>`,
    rodape: rodapeSalvar('Lançar'),
  }), {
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
  const nomes = { entrada: ['Entrada', 'ok'], saida_venda: ['Venda', 'info'], estorno: ['Estorno', 'accent'], ajuste: ['Contagem', 'warn'], perda: ['Perda', 'crit'] };
  modal(dlg({
    titulo: 'Histórico de movimentos',
    sub: `${esc(ins.nome)} · últimos 100`,
    corpo: movs.length ? `<div class="table-wrap" style="margin:-8px -24px"><table>
      <thead><tr><th>Quando</th><th>Tipo</th><th class="num">Qtd</th><th>Detalhe</th></tr></thead><tbody>
      ${movs.map((m) => `<tr><td class="tnum" style="white-space:nowrap">${new Date(m.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
        <td><span class="badge ${nomes[m.tipo][1]}">${nomes[m.tipo][0]}</span></td>
        <td class="num" style="color:${m.quantidade < 0 ? 'var(--critical)' : 'var(--good)'}"><b>${m.quantidade > 0 ? '+' : ''}${num(m.quantidade, 3)}</b></td>
        <td class="subtle">${esc(m.observacao || '')}${m.perfis?.nome ? ' · ' + esc(m.perfis.nome) : ''}</td></tr>`).join('')}
      </tbody></table></div>` : vazio('Sem movimentos', '', 'history'),
  }), { wide: true });
}

// =====================================================================
// MESAS
// =====================================================================
async function abaMesas() {
  const mesas = await q(sb.from('mesas').select('*').order('numero'));
  const ativas = mesas.filter((m) => m.ativa).length;
  box.innerHTML = `
    <div class="card flush">
      <div class="card-head"><div><h2>Mesas</h2><p>${ativas} ativas · ${mesas.length - ativas} desativadas</p></div>
        <div class="row"><button id="lote">${ico('comandas', 'sm')} Criar várias</button><button class="primary" id="nova">${ico('plus')} Nova mesa</button></div></div>
      ${mesas.length ? `<div class="table-wrap"><table>
        <thead><tr><th style="width:80px">Nº</th><th>Nome / local</th><th>Status</th><th></th></tr></thead><tbody>
        ${mesas.map((m) => `<tr class="${m.ativa ? '' : 'off'}"><td><b style="font-size:16px">${m.numero}</b></td>
          <td>${esc(m.nome || '') || '<span class="subtle">—</span>'}</td>
          <td>${m.ativa ? '<span class="badge ok"><span class="dot"></span>Ativa</span>' : '<span class="badge">Desativada</span>'}</td>
          <td class="acoes"><button class="small" data-tm="${m.id}">${m.ativa ? 'Desativar' : 'Ativar'}</button>
            <button class="small icon ghost" data-em="${m.id}" title="Editar">${ico('edit', 'sm')}</button></td></tr>`).join('')}
        </tbody></table></div>` : vazio('Nenhuma mesa', 'Crie as mesas do salão.', 'comandas')}
    </div>`;

  const form = (m = null) => modal(dlg({
    titulo: `${m ? 'Editar' : 'Nova'} mesa`,
    corpo: `<div class="field"><label>Número</label><input id="m-num" type="number" value="${m?.numero ?? (Math.max(0, ...mesas.map((x) => x.numero)) + 1)}"></div>
      <div class="field" style="margin:0"><label>Nome / local (opcional)</label><input id="m-nome" value="${esc(m?.nome || '')}" placeholder="Ex: Varanda"></div>`,
    rodape: rodapeSalvar(),
  }), {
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
  $('#lote').addEventListener('click', () => modal(dlg({
    titulo: 'Criar várias mesas',
    sub: 'Números que já existem são pulados.',
    corpo: `<div class="row" style="gap:12px"><div class="field grow" style="margin:0"><label>Da mesa</label><input id="de" type="number" value="1"></div>
      <div class="field grow" style="margin:0"><label>Até a mesa</label><input id="ate" type="number" value="20"></div></div>`,
    rodape: rodapeSalvar('Criar mesas'),
  }), {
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
  const papeis = { admin: 'Administrador', garcom: 'Garçom', bar: 'Bartender (tela do bar)', caixa: 'Caixa', pendente: 'Pendente' };
  const pendentes = equipe.filter((p) => p.papel === 'pendente');

  box.innerHTML = `
    <div class="grid grid-side">
      <div class="card flush">
        <div class="card-head"><div><h2>Equipe</h2><p>${equipe.length} pessoas · defina a função de cada uma</p></div>
          ${pendentes.length ? `<span class="badge warn">${pendentes.length} aguardando liberação</span>` : ''}</div>
        <div class="table-wrap"><table>
          <thead><tr><th>Pessoa</th><th>Função</th><th>Ativo</th><th></th></tr></thead><tbody>
          ${equipe.map((p) => {
            const eu = p.id === ctx.perfil.id;
            return `<tr data-p="${p.id}" style="${p.papel === 'pendente' ? 'background:var(--warning-soft)' : ''}">
            <td><div class="row" style="flex-wrap:nowrap"><div class="avatar">${esc(iniciais(p.nome))}</div>
              <div><div class="cell-main">${esc(p.nome)} ${eu ? '<span class="badge accent">você</span>' : ''}</div>
              <div class="cell-sub">${NOMES_PAPEL[p.papel]}</div></div></div></td>
            <td style="min-width:200px"><select ${eu ? 'disabled' : ''} style="height:38px">${Object.entries(papeis).map(([k, v]) =>
              `<option value="${k}" ${p.papel === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
            <td><input type="checkbox" ${p.ativo ? 'checked' : ''} ${eu ? 'disabled' : ''}></td>
            <td class="acoes">${eu ? '' : '<button class="small primary">Salvar</button>'}</td></tr>`;
          }).join('')}
          </tbody></table></div>
      </div>

      <div class="card">
        <h2>Convidar funcionário</h2>
        <p class="muted" style="margin-top:4px">Passe este código para quem vai trabalhar no bar.</p>
        <div style="margin:16px 0" class="row"><span class="codigo">${esc(codigo)}</span>
          <button class="icon ghost" id="copiar" title="Copiar">${ico('note', 'sm')}</button></div>
        <div class="stack" style="margin-bottom:16px">
          <div class="passo"><span class="n">1</span><p>A pessoa cria uma conta no app.</p></div>
          <div class="passo"><span class="n">2</span><p>Escolhe “Sou funcionário” e digita o código.</p></div>
          <div class="passo"><span class="n">3</span><p>Você escolhe a função dela aqui e salva.</p></div>
        </div>
        <button class="small ghost" id="novo-cod">${ico('refresh', 'sm')} Gerar novo código</button>
      </div>
    </div>`;

  $('#copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(codigo); toast('Código copiado', 'ok'); } catch { /* sem permissão */ }
  });
  $('#novo-cod').addEventListener('click', async () => {
    if (!(await confirmar('Gerar novo código? O antigo para de funcionar.', { sim: 'Gerar' }))) return;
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
  box.innerHTML = `<div class="card" style="max-width:560px">
    <h2>Dados do bar</h2>
    <p class="muted" style="margin:4px 0 20px">Aparecem no topo do app e no fechamento das contas.</p>
    <div class="field"><label>Nome do bar</label><input id="b-nome" value="${esc(bar.nome)}"></div>
    <div class="field"><label>Taxa de serviço (%)</label><input id="b-taxa" type="number" step="0.5" min="0" max="100" value="${bar.taxa_servico}">
      <div class="hint">Sugerida no fechamento. O garçom pode desmarcar.</div></div>
    <div class="row end"><button class="primary" id="ok">${ico('check', 'sm')} Salvar alterações</button></div></div>`;
  $('#ok').addEventListener('click', async () => {
    await q(sb.from('bares').update({ nome: $('#b-nome').value.trim(), taxa_servico: Number($('#b-taxa').value) }).eq('id', BAR));
    toast('Salvo', 'ok');
  });
}

abrir();
