import { sb, $, $$, toast, msgErro, rpc, carregarPerfil, PAGINA_DO_PAPEL, ico } from './core.js';

// logins do seed_demo.sql (bar "Boteco da Esquina")
const DEMO = {
  gerente: { email: 'dono@demo.comanda', pagina: 'relatorios.html' },
  garcom: { email: 'ana@demo.comanda', pagina: 'garcom.html' },
  bar: { email: 'diego@demo.comanda', pagina: 'bar.html' },
};
const DEMO_SENHA = 'demo1234';

let aba = 'entrar';

function mostrar(id) {
  $$('.auth-box section').forEach((s) => s.classList.add('hidden'));
  $(id).classList.remove('hidden');
}

async function rotear() {
  const r = await carregarPerfil();
  if (!r) return mostrar('#tela-login');
  const p = r.perfil;
  if (!p || !p.bar_id) return mostrar('#tela-onboarding');
  if (p.papel === 'pendente' || !p.ativo) return mostrar('#tela-pendente');
  location.href = PAGINA_DO_PAPEL[p.papel] || 'garcom.html';
}

$$('[data-aba]').forEach((b) => b.addEventListener('click', () => {
  aba = b.dataset.aba;
  $$('[data-aba]').forEach((x) => x.classList.toggle('ativo', x === b));
  $('#campo-nome').classList.toggle('hidden', aba !== 'cadastrar');
  const cad = aba === 'cadastrar';
  $('#btn-auth').textContent = cad ? 'Criar conta' : 'Entrar';
  $('#auth-titulo').textContent = cad ? 'Crie sua conta' : 'Bem-vindo de volta';
  $('#auth-sub').textContent = cad ? 'Leva menos de um minuto. Depois você cria ou entra em um bar.' : 'Entre com seu e-mail para acessar o bar.';
  $('#senha').autocomplete = cad ? 'new-password' : 'current-password';
  $('#demo-box').classList.toggle('hidden', cad);
}));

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
  mostrar('#tela-login');
}));


$$('[data-ico]').forEach((el) => { el.innerHTML = ico(el.dataset.ico); });

$$('[data-demo]').forEach((b) => b.addEventListener('click', async () => {
  const d = DEMO[b.dataset.demo];
  $$('[data-demo]').forEach((x) => { x.disabled = true; });
  b.classList.add('carregando');
  try {
    await sb.auth.signOut();
    const { error } = await sb.auth.signInWithPassword({ email: d.email, password: DEMO_SENHA });
    if (error) {
      if (/invalid/i.test(error.message)) throw new Error('Demo não encontrado. Rode supabase/seed_demo.sql no Supabase.');
      throw error;
    }
    location.href = d.pagina;
  } catch (err) {
    toast(msgErro(err), 'erro');
    $$('[data-demo]').forEach((x) => { x.disabled = false; });
    b.classList.remove('carregando');
  }
}));

rotear();
