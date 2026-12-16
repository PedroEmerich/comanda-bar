import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------- helpers ----------
export const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const num = (v, d = 0) => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: d });
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function hojeISO(offsetDias = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDias);
  return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); // AAAA-MM-DD
}

export function minutosDesde(iso) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
}

export function toast(msg, tipo = '') {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.append(box); }
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.innerHTML = ico(tipo === 'erro' ? 'alert' : tipo === 'ok' ? 'check' : 'bell') + `<span>${esc(msg)}</span>`;
  box.append(t);
  setTimeout(() => t.remove(), tipo === 'erro' ? 6000 : 3500);
}

// Traduz erro do Supabase em texto simples
export function msgErro(e) {
  const m = e?.message || String(e);
  if (m.includes('Invalid login credentials')) return 'E-mail ou senha errados.';
  if (m.includes('Email not confirmed')) return 'Confirme o e-mail antes de entrar.';
  if (m.includes('User already registered')) return 'E-mail já cadastrado.';
  if (m.includes('Failed to fetch')) return 'Sem internet. Tente de novo.';
  return m;
}

// Chama função do banco e mostra erro bonito
export async function rpc(nome, args = {}) {
  const { data, error } = await sb.rpc(nome, args);
  if (error) { toast(msgErro(error), 'erro'); throw error; }
  return data;
}

// select com erro tratado
export async function q(promise) {
  const { data, error } = await promise;
  if (error) { toast(msgErro(error), 'erro'); throw error; }
  return data;
}

// ---------- ícones (traço estilo Lucide) ----------
const ICONES = {
  logo: '<path d="M8 22h8"/><path d="M12 11v11"/><path d="m19 3-7 8-7-8Z"/>',
  comandas: '<rect width="7" height="7" x="3" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="3" rx="1.5"/><rect width="7" height="7" x="14" y="14" rx="1.5"/><rect width="7" height="7" x="3" y="14" rx="1.5"/>',
  bar: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  painel: '<rect width="7" height="9" x="3" y="3" rx="1.5"/><rect width="7" height="5" x="14" y="3" rx="1.5"/><rect width="7" height="9" x="14" y="12" rx="1.5"/><rect width="7" height="5" x="3" y="16" rx="1.5"/>',
  gestao: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
  relatorios: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  play: '<path d="m6 3 14 9-14 9Z"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  money: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  table: '<path d="M3 9h18"/><path d="M3 15h18"/><path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  beer: '<path d="M17 11h1a3 3 0 0 1 0 6h-1"/><path d="M9 12v6"/><path d="M13 12v6"/><path d="M14 7.5c-1 0-1.44.5-3 .5s-2-.5-3-.5-1.72.5-2.5.5a2.5 2.5 0 0 1 0-5c.78 0 1.57.5 2.5.5S9.44 2 11 2s2 1.5 3 1.5 1.72-.5 2.5-.5a2.5 2.5 0 0 1 0 5c-.78 0-1.5-.5-2.5-.5Z"/><path d="M5 8v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/>',
  cup: '<path d="M8 2h8l-1 20H9Z"/><path d="M8.5 9h7"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
};
export function ico(nome, cls = '') {
  return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] || ''}</svg>`;
}

// ---------- blocos de UI ----------
export const vazio = (titulo, texto = '', icone = 'info') =>
  `<div class="empty"><div class="empty-ico">${ico(icone, 'lg')}</div><b>${esc(titulo)}</b>${texto ? `<span class="muted">${texto}</span>` : ''}</div>`;
export const carregando = (txt = 'Carregando...') => `<div class="loading"><span class="spinner"></span>${esc(txt)}</div>`;
export const iniciais = (nome) => String(nome || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
export const NOMES_PAPEL = { admin: 'Administrador', garcom: 'Garçom', bar: 'Bartender', caixa: 'Caixa', pendente: 'Pendente' };
export const NOMES_STATUS = { novo: 'No bar', preparando: 'No bar', pronto: 'Pronto', entregue: 'Entregue', cancelado: 'Cancelado' };

// Foto do produto (com ícone se não tiver foto ou o link quebrar)
const ICONE_CAT = (cat = '') => {
  const c = cat.toLowerCase();
  if (c.includes('petisc') || c.includes('comida') || c.includes('porç')) return 'utensils';
  if (c.includes('cerve')) return 'beer';
  if (c.includes('sem')) return 'cup';
  return 'logo';
};
export function foto(p, cls = '') {
  const cat = p.categorias?.nome || p.categoria || '';
  const ph = `<span class="foto-ph">${ico(ICONE_CAT(cat))}</span>`;
  if (!p.foto_url) return `<span class="foto ${cls}">${ph}</span>`;
  return `<span class="foto ${cls}"><img src="${esc(p.foto_url)}" alt="${esc(p.nome)}" loading="lazy" referrerpolicy="no-referrer"
    onerror="this.replaceWith(this.nextElementSibling.content.cloneNode(true))"><template>${ph}</template></span>`;
}

// ---------- modal ----------
// Estrutura: dlg({ titulo, sub, corpo, rodape }) -> HTML pronto
export function dlg({ titulo, sub = '', corpo = '', rodape = '' }) {
  return `<div class="modal-h"><div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div>
      <button class="icon small ghost" data-fechar title="Fechar">${ico('x')}</button></div>
    <div class="modal-b">${corpo}</div>
    ${rodape ? `<div class="modal-f">${rodape}</div>` : ''}`;
}

export function modal(html, { onOpen, wide } = {}) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  const esc_ = (e) => { if (e.key === 'Escape') fechar(); };
  const fechar = () => { bg.remove(); document.removeEventListener('keydown', esc_); };
  bg.addEventListener('click', (e) => { if (e.target === bg) fechar(); });
  bg.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  document.addEventListener('keydown', esc_);
  document.body.append(bg);
  const foco = bg.querySelector('input:not([type]),input[type=text],input[type=email]');
  if (foco && matchMedia('(min-width: 700px)').matches) foco.focus();
  onOpen?.(bg.firstElementChild, fechar);
  return { el: bg.firstElementChild, fechar };
}

export function confirmar(texto, { sim = 'Confirmar', perigo = false } = {}) {
  return new Promise((ok) => {
    modal(dlg({
      titulo: 'Confirmar',
      corpo: `<p class="muted" style="font-size:15px">${esc(texto)}</p>`,
      rodape: `<button data-r="0">Cancelar</button><button class="${perigo ? 'danger' : 'primary'}" data-r="1">${esc(sim)}</button>`,
    }), {
      onOpen: (el, fechar) => {
        el.querySelector('[data-r="0"]').addEventListener('click', () => { fechar(); ok(false); });
        el.querySelector('[data-r="1"]').addEventListener('click', () => { fechar(); ok(true); });
      },
    });
  });
}

// ---------- som / vibração ----------
let audioCtx;
export function ativarSom() {
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  audioCtx.resume();
}
export function bip(vezes = 2) {
  if (!audioCtx) return;
  for (let i = 0; i < vezes; i++) {
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.frequency.value = 880;
    o.connect(g); g.connect(audioCtx.destination);
    const t = audioCtx.currentTime + i * 0.3;
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.start(t); o.stop(t + 0.25);
  }
  navigator.vibrate?.([200, 100, 200]);
}

// ---------- sessão / permissão ----------
export const PAGINA_DO_PAPEL = {
  admin: 'painel.html',
  garcom: 'garcom.html',
  caixa: 'garcom.html',
  bar: 'bar.html',
};

const MENU = [
  { href: 'painel.html', txt: 'Painel', icone: 'painel', papeis: ['admin'] },
  { href: 'garcom.html', txt: 'Comandas', icone: 'comandas', papeis: ['admin', 'garcom', 'caixa'] },
  { href: 'bar.html', txt: 'Tela do bar', icone: 'bar', papeis: ['admin'] },
  { href: 'historico.html', txt: 'Histórico', icone: 'history', papeis: ['admin', 'garcom', 'caixa'] },
  { href: 'admin.html', txt: 'Gestão', icone: 'gestao', papeis: ['admin'] },
  { href: 'relatorios.html', txt: 'Relatórios', icone: 'relatorios', papeis: ['admin'] },
];

export async function carregarPerfil() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data: perfil } = await sb.from('perfis').select('*').eq('id', session.user.id).maybeSingle();
  return { session, perfil };
}

// Protege a página. Volta pro login se não pode.
export async function exigirLogin(papeisPermitidos) {
  const r = await carregarPerfil();
  if (!r || !r.perfil || !r.perfil.bar_id || r.perfil.papel === 'pendente' || !r.perfil.ativo) {
    location.href = 'index.html';
    return new Promise(() => {}); // para aqui até trocar de página
  }
  if (papeisPermitidos && !papeisPermitidos.includes(r.perfil.papel)) {
    location.href = PAGINA_DO_PAPEL[r.perfil.papel] || 'index.html';
    return new Promise(() => {});
  }
  const { data: bar } = await sb.from('bares').select('*').eq('id', r.perfil.bar_id).single();
  montarShell(r.perfil, bar);
  return { user: r.session.user, perfil: r.perfil, bar };
}

// Monta o layout: sidebar (desktop), topo + barra inferior (celular).
function montarShell(perfil, bar) {
  if (perfil.papel === 'bar') return montarSolo(perfil, bar);
  const atual = location.pathname.split('/').pop() || 'index.html';
  const itens = MENU.filter((m) => m.papeis.includes(perfil.papel));
  const ativo = (m) => (atual === m.href || atual === m.href.replace('.html', '') ? 'ativo' : '');
  const marca = `<div class="brand"><div class="brand-logo">${ico('logo')}</div>
    <div class="brand-txt"><b>${esc(bar?.nome || 'Bar')}</b><span>Comanda Digital</span></div></div>`;

  const shell = document.createElement('div');
  shell.className = 'shell';
  shell.innerHTML = `
    <aside class="sidebar">
      ${marca}
      <div class="nav-label">Menu</div>
      <nav class="nav">${itens.map((m) => `<a href="${m.href}" class="${ativo(m)}">${ico(m.icone)}${m.txt}</a>`).join('')}</nav>
      <div class="user-card">
        <div class="avatar">${esc(iniciais(perfil.nome))}</div>
        <div class="who"><b>${esc(perfil.nome)}</b><span>${NOMES_PAPEL[perfil.papel] || perfil.papel}</span></div>
        <button class="icon small ghost" data-sair title="Sair">${ico('sair')}</button>
      </div>
    </aside>
    <div class="content">
      <header class="mobile-top">${marca}
        <div class="avatar" title="${esc(perfil.nome)}">${esc(iniciais(perfil.nome))}</div>
        <button class="icon small ghost" data-sair title="Sair">${ico('sair')}</button>
      </header>
    </div>
    ${itens.length > 1 ? `<nav class="bottom-nav">${itens.map((m) =>
      `<a href="${m.href}" class="${ativo(m)}">${ico(m.icone)}${m.txt}</a>`).join('')}</nav>` : ''}`;

  const main = document.querySelector('main');
  shell.querySelector('.content').append(main);
  document.body.prepend(shell);
  shell.querySelectorAll('[data-sair]').forEach((b) => b.addEventListener('click', async () => {
    await sb.auth.signOut(); location.href = 'index.html';
  }));
}

// Bartender: tela única, só topo com nome do bar e sair
function montarSolo(perfil, bar) {
  const topo = document.createElement('header');
  topo.className = 'solo-top';
  topo.innerHTML = `<div class="brand" style="padding:0"><div class="brand-logo">${ico('logo')}</div>
      <div class="brand-txt"><b>${esc(bar?.nome || 'Bar')}</b><span>Tela do bar</span></div></div>
    <div class="row" style="flex-wrap:nowrap">
      <div class="avatar" title="${esc(perfil.nome)}">${esc(iniciais(perfil.nome))}</div>
      <button class="small ghost" data-sair>${ico('sair', 'sm')} Sair</button></div>`;
  document.body.prepend(topo);
  topo.querySelector('[data-sair]').addEventListener('click', async () => { await sb.auth.signOut(); location.href = 'index.html'; });
}

// PWA
// (caminho a partir deste arquivo: funciona também nas páginas de /demo/)
if ('serviceWorker' in navigator) {
  try { navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {}); } catch { /* navegador restrito */ }
}

// ---------- ordem dos produtos: menor volume (ml) primeiro, depois nome ----------
// Lê "300ml", "330 ml", "1L", "1,5 litro" no nome ou na descrição. Sem volume vai pro fim.
export function volumeMl(p) {
  const txt = `${p?.nome || ''} ${p?.descricao || ''}`.toLowerCase();
  const ml = txt.match(/(\d+(?:[.,]\d+)?)\s*ml\b/);
  if (ml) return parseFloat(ml[1].replace(',', '.'));
  const l = txt.match(/(\d+(?:[.,]\d+)?)\s*(?:l|litros?)\b/);
  if (l) return parseFloat(l[1].replace(',', '.')) * 1000;
  return Infinity;
}
export function ordemProduto(a, b) {
  return volumeMl(a) - volumeMl(b) || (a.nome || '').localeCompare(b.nome || '', 'pt-BR');
}
