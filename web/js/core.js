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
  t.textContent = msg;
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

// ---------- modal ----------
export function modal(html, { onOpen } = {}) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  const fechar = () => bg.remove();
  bg.addEventListener('click', (e) => { if (e.target === bg) fechar(); });
  bg.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fechar));
  document.body.append(bg);
  onOpen?.(bg.firstElementChild, fechar);
  return { el: bg.firstElementChild, fechar };
}

export function confirmar(texto) {
  return new Promise((ok) => {
    modal(`<p>${esc(texto)}</p>
      <div class="row" style="justify-content:flex-end">
        <button data-fechar data-r="0">Não</button>
        <button class="primary" data-r="1">Sim</button></div>`, {
      onOpen: (el, fechar) => {
        el.querySelector('[data-r="0"]').addEventListener('click', () => ok(false));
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
  admin: 'garcom.html',
  garcom: 'garcom.html',
  caixa: 'garcom.html',
  bar: 'bar.html',
};

const MENU = [
  { href: 'garcom.html', txt: 'Comandas', papeis: ['admin', 'garcom', 'caixa'] },
  { href: 'bar.html', txt: 'Tela do bar', papeis: ['admin', 'bar'] },
  { href: 'admin.html', txt: 'Gestão', papeis: ['admin'] },
  { href: 'relatorios.html', txt: 'Relatórios', papeis: ['admin'] },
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
  montarTopo(r.perfil, bar);
  return { user: r.session.user, perfil: r.perfil, bar };
}

function montarTopo(perfil, bar) {
  const atual = location.pathname.split('/').pop() || 'index.html';
  const links = MENU.filter((m) => m.papeis.includes(perfil.papel))
    .map((m) => `<a href="${m.href}" class="${atual.startsWith(m.href.replace('.html', '')) ? 'ativo' : ''}">${m.txt}</a>`)
    .join('');
  const topo = document.createElement('header');
  topo.className = 'topbar';
  topo.innerHTML = `<span class="brand">🍸 ${esc(bar?.nome || 'Bar')}</span>
    <nav>${links}</nav>
    <span class="muted">${esc(perfil.nome)} · ${esc(perfil.papel)}</span>
    <button class="small" id="btn-sair">Sair</button>`;
  document.body.prepend(topo);
  $('#btn-sair').addEventListener('click', async () => { await sb.auth.signOut(); location.href = 'index.html'; });
}

// PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
