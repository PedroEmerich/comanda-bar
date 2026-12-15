import { sb, $, $$, esc, q, rpc, toast, exigirLogin, ativarSom, bip, minutosDesde, ico, foto } from './core.js';

const { perfil } = await exigirLogin(['admin', 'bar']);

const MIN_ATENCAO = 5; // minutos até o card ficar laranja
const MIN_ATRASO = 10; // minutos até o card ficar vermelho
let pedidos = [];   // na fila (novo / preparando)
let feitos = [];    // prontos nos últimos 30 min
let fotos = {};     // produto_id -> produto (foto)
let idsConhecidos = new Set();
let chegaram = new Set(); // pedidos que acabaram de chegar: o card entra animado
let primeiraCarga = true;

const btnSom = $('#btn-som');
btnSom.innerHTML = `${ico('bell', 'sm')} Ativar som`;
btnSom.addEventListener('click', () => {
  ativarSom();
  bip(1);
  btnSom.innerHTML = `${ico('check', 'sm')} Som ligado`;
  btnSom.classList.remove('primary');
});

async function carregarFotos() {
  const prods = await q(sb.from('produtos').select('id,nome,foto_url,categorias(nome)'));
  fotos = Object.fromEntries(prods.map((p) => [p.id, p]));
}

async function carregar() {
  const desde = new Date(Date.now() - 12 * 3600 * 1000).toISOString(); // últimas 12h
  const sel = 'id,numero,status,observacao,criado_em,atualizado_em,garcom_id, perfis:garcom_id(nome), comandas(cliente_nome, mesas(numero,nome)), itens_pedido(id,produto_id,produto_nome,quantidade,observacao,cancelado)';
  const [fila, prontos] = await Promise.all([
    q(sb.from('pedidos').select(sel).in('status', ['novo', 'preparando']).gte('criado_em', desde).order('criado_em')),
    q(sb.from('pedidos').select(sel).eq('status', 'pronto')
      .gte('atualizado_em', new Date(Date.now() - 30 * 60000).toISOString()).order('atualizado_em', { ascending: false }).limit(8)),
  ]);
  pedidos = fila;
  feitos = prontos;

  const novos = pedidos.filter((p) => !idsConhecidos.has(p.id));
  if (!primeiraCarga && novos.length) {
    bip(2);
    avisarNovos(novos.map((n) => n.numero));
  }
  chegaram = new Set(primeiraCarga ? [] : novos.map((n) => n.id));
  idsConhecidos = new Set(pedidos.map((p) => p.id));
  primeiraCarga = false;
  render();
  chegaram.clear();
}

// Aviso de pedido novo: um só na tela, juntando os números que chegam em sequência
// (mesa grande pede tudo junto: nada de pilha de avisos cobrindo a tela)
let avisados = [];
let zerarAvisos;
function avisarNovos(nums) {
  avisados = [...avisados, ...nums];
  $$('#toasts .toast.pedido').forEach((t) => t.remove());
  toast(avisados.length === 1 ? `Novo pedido #${avisados[0]}` : `${avisados.length} pedidos novos: #${avisados.join(', #')}`, 'pedido');
  clearTimeout(zerarAvisos);
  zerarAvisos = setTimeout(() => { avisados = []; }, 3500);
}

// Fila maior que a tela: a borda direita esmaece (tem mais card para o lado)
const fila = $('#fila');
const marcarSobra = () => fila.classList.toggle('sobra', fila.scrollLeft + fila.clientWidth < fila.scrollWidth - 4);
fila.addEventListener('scroll', marcarSobra, { passive: true });
addEventListener('resize', marcarSobra);

function onde(p) {
  const c = p.comandas || {};
  const partes = [];
  if (c.mesas) partes.push(`Mesa ${c.mesas.numero}`);
  if (c.cliente_nome) partes.push(c.cliente_nome);
  return partes.join(' · ') || 'Balcão';
}

const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const ativos = (p) => (p.itens_pedido || []).filter((it) => !it.cancelado);
const qtdItens = (p) => ativos(p).reduce((s, it) => s + it.quantidade, 0);

// Um card por pedido: cor do topo mostra o tempo de espera
function card(p, i) {
  const min = minutosDesde(p.criado_em);
  const n = qtdItens(p);
  const estado = min >= MIN_ATRASO ? 'atrasado' : min >= MIN_ATENCAO ? 'atencao' : '';
  const meta = [p.perfis?.nome, hora(p.criado_em), `${n} ${n === 1 ? 'item' : 'itens'}`].filter(Boolean).map(esc).join(' · ');
  return `<article class="pcard ${estado} ${i === 0 ? 'primeiro' : ''} ${chegaram.has(p.id) ? 'chegou' : ''}">
    <header class="pcard-topo">
      <span class="pcard-pos">${i === 0 ? `${ico('zap', 'sm')} Próximo` : `${i + 1}º da fila`}</span>
      <span class="pcard-tempo">${ico('clock', 'sm')} ${min} min</span>
    </header>
    <div class="pcard-id">
      <span class="pcard-num">#${p.numero}</span>
      <div class="pcard-onde"><b>${esc(onde(p))}</b><span>${meta}</span></div>
    </div>
    <ul class="pcard-itens">${ativos(p).map((it) => `<li>${foto(fotos[it.produto_id] || { nome: it.produto_nome })}
      <div class="grow"><div class="pcard-prod"><b>${it.quantidade}×</b> ${esc(it.produto_nome)}</div>
      ${it.observacao ? `<div class="pcard-obs">${ico('alert', 'sm')} ${esc(it.observacao)}</div>` : ''}</div></li>`).join('')}</ul>
    ${p.observacao ? `<div class="pcard-nota">${ico('note', 'sm')} ${esc(p.observacao)}</div>` : ''}
    <button class="good pcard-ok" data-ok="${p.id}">${ico('check')} Pronto</button>
  </article>`;
}

function render() {
  const atrasados = pedidos.filter((p) => minutosDesde(p.criado_em) >= MIN_ATRASO).length;
  const itens = pedidos.reduce((s, p) => s + qtdItens(p), 0);
  $('#qtd').textContent = pedidos.length;
  $('#resumo').innerHTML = `
    <div class="stat-pill"><span class="sw" style="background:var(--accent)"></span><b>${pedidos.length}</b><span>na fila</span></div>
    <div class="stat-pill"><span class="sw" style="background:var(--text-3)"></span><b>${itens}</b><span>itens para preparar</span></div>
    <div class="stat-pill"><span class="sw" style="background:var(--critical)"></span><b>${atrasados}</b><span>atrasados (${MIN_ATRASO}+ min)</span></div>
    <div class="stat-pill"><span class="sw" style="background:var(--good)"></span><b>${feitos.length}</b><span>prontos há pouco</span></div>`;

  fila.innerHTML = pedidos.length ? pedidos.map(card).join('')
    : `<div class="bar-vazio"><div class="empty-ico">${ico('check', 'lg')}</div>
        <b>Tudo em dia</b>Nenhum pedido esperando. Os novos aparecem aqui sozinhos.</div>`;

  $('#feitos-box').classList.toggle('hidden', !feitos.length);
  $('#feitos').innerHTML = feitos.map((p) => `<div class="feito">
    <div class="feito-topo"><b>#${p.numero}</b><span class="badge ok">${ico('check', 'sm')} Pronto</span></div>
    <div class="feito-onde">${esc(onde(p))}</div>
    <div class="subtle">há ${minutosDesde(p.atualizado_em)} min${p.perfis?.nome ? ` · ${esc(p.perfis.nome)}` : ''}</div>
    <button class="small ghost" data-desfazer="${p.id}">${ico('undo', 'sm')} Desfazer</button></div>`).join('');

  marcarSobra();
  $$('[data-ok]').forEach((b) => b.addEventListener('click', () => mudar(b, b.dataset.ok, 'pronto')));
  $$('[data-desfazer]').forEach((b) => b.addEventListener('click', () => mudar(b, b.dataset.desfazer, 'novo')));
}

async function mudar(btn, id, status) {
  const cartao = btn.closest('.pcard, .feito');
  btn.disabled = true;
  cartao?.classList.add('saindo');
  try {
    await rpc('mudar_status_pedido', { p_pedido_id: id, p_status: status });
    if (status === 'pronto') idsConhecidos.delete(id);
    else idsConhecidos.add(id);
    await carregar();
  } catch {
    btn.disabled = false;
    cartao?.classList.remove('saindo');
  }
}

// tempo real: qualquer mudança em pedidos/itens recarrega
let timer;
const recarregar = () => { clearTimeout(timer); timer = setTimeout(carregar, 300); };

sb.channel('kds-' + perfil.bar_id)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos', filter: `bar_id=eq.${perfil.bar_id}` }, recarregar)
  .on('postgres_changes', { event: '*', schema: 'public', table: 'itens_pedido', filter: `bar_id=eq.${perfil.bar_id}` }, recarregar)
  .subscribe((status) => {
    const el = $('#status-conexao');
    const ok = status === 'SUBSCRIBED';
    el.innerHTML = `<span class="pulse"></span>${ok ? 'Ao vivo' : 'Reconectando...'}`;
    el.className = `live ${ok ? 'on' : 'off'}`;
    if (ok) carregar();
  });

// rede de segurança: se o tempo real cair, atualiza a cada 15s; relógio dos cards a cada 30s
setInterval(carregar, 15000);
setInterval(render, 30000);

// tela não apaga (tablet fixo no balcão)
try { await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ }

await carregarFotos();
await carregar();
