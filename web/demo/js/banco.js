// "Banco" da demonstração: as tabelas ficam no navegador (localStorage).
// Abas abertas conversam entre si (BroadcastChannel) para imitar o tempo real do Supabase.
import { gerarDados } from './dados.js';
import { diaBR } from './util.js';

const CHAVE = 'comanda-demo:dados';
const CHAVE_REV = 'comanda-demo:rev';
const CHAVE_USUARIO = 'comanda-demo:usuario';
const VERSAO = 5; // subiu: tela do bar só com drinks e doses, 9 mesas e 3 balcões abertos
const PARADO = 3 * 3600e3; // 3h sem uso: gera dados novos (pedidos "de agora" no bar)

// localStorage pode não existir (navegador restrito): aí tudo fica só na memória
function area(nome) {
  try { const s = window[nome]; s.getItem('_'); return s; } catch { return null; }
}
const ls = area('localStorage');
const ss = area('sessionStorage');

let estado = null;   // { v, rev, mexido, t: tabelas }
let pendentes = [];  // eventos de tempo real esperando o salvar()
let ocupado = false; // no meio de uma operação: não recarrega de outra aba

function ler() {
  try {
    const e = JSON.parse(ls?.getItem(CHAVE) || 'null');
    const agora = Date.now();
    if (e?.v === VERSAO && agora - e.mexido < PARADO && diaBR(e.mexido) === diaBR(agora)) return e;
  } catch { /* dado velho ou corrompido: gera de novo */ }
  return null;
}

function gravar() {
  estado.rev = `${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  estado.mexido = Date.now();
  try {
    ls?.setItem(CHAVE, JSON.stringify(estado));
    ls?.setItem(CHAVE_REV, estado.rev);
  } catch { /* sem espaço ou bloqueado: segue só nesta aba */ }
}

function gerar() {
  estado = { v: VERSAO, t: gerarDados() };
  gravar();
}

// Tabelas atuais. Se outra aba gravou depois, recarrega antes de usar.
export function tabelas() {
  if (!estado) {
    estado = ler();
    if (!estado) gerar();
  } else if (ls && !ocupado) {
    const rev = ls.getItem(CHAVE_REV);
    if (rev && rev !== estado.rev) estado = ler() || estado;
  }
  return estado.t;
}

export function recomecar() {
  gerar();
  pendentes = [];
  avisarAbas([{ table: 'pedidos', eventType: 'UPDATE', new: {}, old: {} }]);
}

// Leitura: usa sempre a mesma versão das tabelas do começo ao fim
export function leitura(fn) {
  tabelas();
  ocupado = true;
  try { return fn(tabelas()); } finally { ocupado = false; }
}

// Escrita: tudo ou nada, como uma transação do banco. Deu erro no meio? Desfaz.
export function transacao(fn) {
  tabelas();
  const copia = JSON.stringify(estado.t);
  ocupado = true;
  try {
    const r = fn(tabelas());
    salvar();
    return r;
  } catch (e) {
    estado.t = JSON.parse(copia);
    pendentes = [];
    throw e;
  } finally {
    ocupado = false;
  }
}

// ---------- quem está usando (cada aba pode ser uma pessoa) ----------
let memoria = null;
export const usuarioAtual = () => ss?.getItem(CHAVE_USUARIO) || ls?.getItem(CHAVE_USUARIO) || memoria;
export function entrarComo(id) {
  memoria = id;
  try { ss?.setItem(CHAVE_USUARIO, id); ls?.setItem(CHAVE_USUARIO, id); } catch { /* só memória */ }
}
export function sair() {
  memoria = null;
  try { ss?.removeItem(CHAVE_USUARIO); ls?.removeItem(CHAVE_USUARIO); } catch { /* só memória */ }
}

// ---------- tempo real ----------
const canais = new Set();
export const ligarCanal = (c) => canais.add(c);
export const desligarCanal = (c) => canais.delete(c);

function despachar(eventos) {
  for (const ev of eventos) {
    for (const c of canais) {
      for (const o of c.ouvintes) {
        if (o.table !== ev.table || (o.event !== '*' && o.event !== ev.eventType)) continue;
        try { o.cb({ schema: 'public', commit_timestamp: new Date().toISOString(), errors: null, ...ev }); } catch (e) { console.error(e); }
      }
    }
  }
}

let bc = null;
try {
  bc = new BroadcastChannel('comanda-demo');
  bc.onmessage = (msg) => {
    const e = ler();
    if (e) estado = e;
    despachar(msg.data?.eventos || []);
  };
} catch { bc = null; }

function avisarAbas(eventos) {
  try { bc?.postMessage({ eventos }); } catch { /* sem outras abas */ }
}

export function anotar(table, eventType, novo, velho) {
  pendentes.push({ table, eventType, new: novo ? { ...novo } : {}, old: velho ? { ...velho } : {} });
}

// Grava e avisa quem está ouvindo (esta aba e as outras)
export function salvar() {
  gravar();
  const eventos = pendentes;
  pendentes = [];
  if (!eventos.length) return;
  setTimeout(() => despachar(eventos), 80);
  avisarAbas(eventos);
}

// ---------- escrita ----------
const agora = () => new Date().toISOString();
let seq = 0;
const novoId = (p) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

// valores padrão de cada tabela (como no schema.sql)
const PADRAO = {
  mesas: () => ({ nome: null, ativa: true }),
  categorias: () => ({ ordem: 0 }),
  produtos: () => ({ categoria_id: null, descricao: null, custo: null, foto_url: null, ativo: true, criado_em: agora() }),
  insumos: () => ({ unidade: 'un', quantidade: 0, estoque_minimo: 0, custo_unitario: 0, ativo: true, criado_em: agora() }),
  comandas: () => ({ mesa_id: null, cliente_nome: null, status: 'aberta', subtotal: 0, taxa_servico: 0, desconto: 0, total: 0,
    aberta_em: agora(), fechada_em: null, fechada_por: null }),
  pedidos: () => ({ status: 'novo', observacao: null, criado_em: agora(), atualizado_em: agora() }),
  itens_pedido: () => ({ observacao: null, cancelado: false, custo_unitario: 0, criado_em: agora() }),
  movimentos_estoque: () => ({ criado_em: agora() }),
  pagamentos: () => ({ criado_em: agora() }),
};
const PREFIXO = { mesas: 'm', categorias: 'cat', produtos: 'pr', insumos: 'in', ficha_tecnica: 'ft', comandas: 'c',
  pedidos: 'pd', itens_pedido: 'it', movimentos_estoque: 'mv', pagamentos: 'pg', perfis: 'u', bares: 'bar' };

export function inserir(nome, dados) {
  const T = tabelas();
  if (!T[nome]) throw new Error(`Tabela ${nome} não existe`);
  const novos = [].concat(dados).map((d) => ({ ...(PADRAO[nome]?.() || {}), id: novoId(PREFIXO[nome] || 'x'), ...d }));
  T[nome].push(...novos);
  novos.forEach((n) => anotar(nome, 'INSERT', n, null));
  return novos;
}

export function mudar(nome, linha, mudancas) {
  const velho = { ...linha };
  Object.assign(linha, mudancas);
  anotar(nome, 'UPDATE', linha, velho);
  return linha;
}

export function remover(nome, linhas) {
  const T = tabelas();
  const fora = new Set(linhas);
  T[nome] = T[nome].filter((x) => !fora.has(x));
  linhas.forEach((l) => anotar(nome, 'DELETE', null, l));
}
