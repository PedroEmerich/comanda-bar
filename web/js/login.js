import { sb, $, $$, toast, msgErro, rpc, carregarPerfil, PAGINA_DO_PAPEL } from './core.js';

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

rotear();
