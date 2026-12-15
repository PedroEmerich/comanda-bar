import { sb, $, $$, toast, msgErro, rpc, carregarPerfil, PAGINA_DO_PAPEL } from './core.js';
import * as cfg from './config.js';

// ---------- botão "Demo": entra com as contas do supabase/seed_demo.sql, sem digitar ----------
// Liga e desliga em js/config.js (LOGIN_DEMO). Senha de todas as contas: demo1234.
const DEMO_LIGADO = cfg.LOGIN_DEMO === true;
const SENHA_DEMO = 'demo1234';
const CONTAS_DEMO = [
  { email: 'dono@demo.comanda', nome: 'Rafael Souza', papel: 'Dono', dono: true, txt: 'Vê tudo: comandas, tela do bar, gestão, estoque e relatórios.' },
  { email: 'ana@demo.comanda', nome: 'Ana Lima', papel: 'Garçom', txt: 'Abre mesa, lança pedido e fecha a conta.' },
  { email: 'diego@demo.comanda', nome: 'Diego Alves', papel: 'Bartender', txt: 'Tela do bar: cada pedido chega como um card.' },
  { email: 'elisa@demo.comanda', nome: 'Elisa Rocha', papel: 'Caixa', txt: 'Como o garçom, e também cancela item em preparo.' },
];
const CHAVE_MODO = 'comanda:login-modo'; // lembra se a última entrada foi pelo demo

let aba = 'entrar'; // entrar | cadastrar
let modo = 'email'; // email | demo

const lerModo = () => { try { return localStorage.getItem(CHAVE_MODO); } catch { return null; } };
const gravarModo = (v) => { try { localStorage.setItem(CHAVE_MODO, v); } catch { /* navegador sem armazenamento */ } };
if (DEMO_LIGADO && (location.hash === '#demo' || lerModo() === 'demo')) modo = 'demo';

function mostrar(id) {
  $$('.acesso-box > section').forEach((s) => s.classList.add('hidden'));
  $(id).classList.remove('hidden');
  const entrada = id === '#tela-login' || id === '#tela-demo';
  $('#acesso-rodape').classList.toggle('hidden', !(DEMO_LIGADO && entrada));
  $('#selo-modo').textContent = id === '#tela-demo' ? 'DEMONSTRAÇÃO' : 'ACESSO DA EQUIPE';
}

const telaEntrada = () => mostrar(modo === 'demo' ? '#tela-demo' : '#tela-login');

function pintarRodape() {
  const demo = modo === 'demo';
  $('#rodape-txt').textContent = demo ? 'Tem login da equipe?' : 'Só quer conhecer o sistema?';
  $('#btn-demo').innerHTML = demo ? '<span aria-hidden="true">←</span> E-mail e senha' : 'Demo <span aria-hidden="true">→</span>';
  $('#btn-demo').classList.toggle('voltar', demo);
}

function trocarModo(novo) {
  modo = novo;
  gravarModo(novo);
  history.replaceState(null, '', location.pathname + location.search + (novo === 'demo' ? '#demo' : ''));
  pintarRodape();
  telaEntrada();
  $(`${novo === 'demo' ? '#tela-demo' : '#tela-login'} h2`).focus({ preventScroll: true });
}

async function rotear() {
  const r = await carregarPerfil();
  if (!r) return telaEntrada();
  const p = r.perfil;
  if (!p || !p.bar_id) return mostrar('#tela-onboarding');
  if (p.papel === 'pendente' || !p.ativo) return mostrar('#tela-pendente');
  location.href = PAGINA_DO_PAPEL[p.papel] || 'garcom.html';
}

// ---------- e-mail e senha ----------
function trocarAba(nova) {
  aba = nova;
  const cad = aba === 'cadastrar';
  $('#campo-nome').classList.toggle('hidden', !cad);
  $('#auth-titulo').textContent = cad ? 'Criar conta' : 'Entrar no sistema';
  $('#auth-sub').textContent = cad ? 'Leva menos de um minuto. Depois você cria seu bar ou entra na equipe de um.'
    : 'Entre com sua conta para ir direto à área do seu perfil.';
  $('#btn-auth-txt').textContent = cad ? 'Criar conta' : 'Entrar';
  $('#auth-nota').textContent = cad ? 'Já tem conta?' : 'Seu perfil define a área que você pode acessar.';
  $('#troca-aba').textContent = cad ? 'Entrar' : 'Criar conta';
  $('#senha').autocomplete = cad ? 'new-password' : 'current-password';
  $('#senha').placeholder = cad ? 'Mínimo 6 caracteres' : 'Digite sua senha';
  (cad ? $('#nome') : $('#email')).focus();
}
$('#troca-aba').addEventListener('click', () => trocarAba(aba === 'entrar' ? 'cadastrar' : 'entrar'));

$('#mostrar-senha').addEventListener('click', (e) => {
  const campo = $('#senha');
  const ver = campo.type === 'password';
  campo.type = ver ? 'text' : 'password';
  e.currentTarget.textContent = ver ? 'Ocultar' : 'Mostrar';
});

$('#form-auth').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#email').value.trim();
  const password = $('#senha').value;
  const btn = $('#btn-auth');
  btn.disabled = true;
  try {
    if (aba === 'cadastrar') {
      const nome = $('#nome').value.trim();
      if (!nome) throw new Error('Informe seu nome');
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { nome } } });
      if (error) throw error;
      if (!data.session) {
        toast('Conta criada! Confirme pelo link no seu e-mail e depois entre.', 'ok');
        return;
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
    await rotear();
  } catch (err) {
    toast(msgErro(err), 'erro');
  } finally {
    btn.disabled = false;
  }
});

// ---------- demo: um toque por perfil ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const iniciais = (nome) => nome.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const seta = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

$('#perfis-demo').innerHTML = CONTAS_DEMO.map((c, i) => `
  <button type="button" class="perfil${c.dono ? ' dono' : ''}" data-conta="${i}">
    <span class="avatar">${esc(iniciais(c.nome))}</span>
    <span class="txt"><b>${esc(c.nome)} <span class="badge${c.dono ? ' accent' : ''}">${esc(c.papel)}</span></b><span>${esc(c.txt)}</span></span>
    ${seta}<span class="spinner" aria-hidden="true"></span>
  </button>`).join('');

$$('[data-conta]').forEach((b) => b.addEventListener('click', async () => {
  const c = CONTAS_DEMO[b.dataset.conta];
  $$('[data-conta]').forEach((x) => { x.disabled = true; });
  b.classList.add('carregando');
  try {
    const { error } = await sb.auth.signInWithPassword({ email: c.email, password: SENHA_DEMO });
    if (error) {
      if (/invalid login/i.test(error.message)) throw new Error('Essa conta de teste não existe no banco. Rode o supabase/seed_demo.sql no Supabase.');
      throw error;
    }
    await rotear();
  } catch (err) {
    toast(msgErro(err), 'erro');
    $$('[data-conta]').forEach((x) => { x.disabled = false; });
    b.classList.remove('carregando');
  }
}));

$('#btn-demo').addEventListener('click', () => trocarModo(modo === 'demo' ? 'email' : 'demo'));
pintarRodape();

// ---------- sem bar / esperando liberação ----------
$('#btn-criar-bar').addEventListener('click', async () => {
  const nome = $('#nome-bar').value.trim();
  if (!nome) return toast('Informe o nome do bar', 'erro');
  await rpc('criar_bar', { p_nome: nome });
  toast('Bar criado! 10 mesas já foram cadastradas.', 'ok');
  rotear();
});

$('#btn-entrar-bar').addEventListener('click', async () => {
  const codigo = $('#codigo').value.trim();
  if (!codigo) return toast('Informe o código', 'erro');
  await rpc('entrar_no_bar', { p_codigo: codigo });
  rotear();
});

$$('[data-sair]').forEach((b) => b.addEventListener('click', async () => {
  await sb.auth.signOut();
  telaEntrada();
}));

rotear();
