// Supabase de mentira para o modo demonstração.
// As páginas de /demo trocam o supabase-js por este arquivo (importmap), então o app
// roda igualzinho, só que com dados fictícios guardados no navegador.
import {
  tabelas, leitura, transacao, inserir, mudar, remover, usuarioAtual, entrarComo, sair, ligarCanal, desligarCanal,
} from './banco.js';
import { RPC, VIEWS } from './regras.js';

export { recomecar, usuarioAtual, entrarComo, sair, tabelas } from './banco.js';

const espera = (ms = 25) => new Promise((ok) => setTimeout(ok, ms)); // "rede"

// ?perfil=diego na URL entra direto com esse perfil (bom para abrir a tela do bar em outra aba)
try {
  const url = new URL(location.href);
  const p = url.searchParams.get('perfil');
  if (p) {
    if (tabelas().perfis.some((x) => x.id === p)) entrarComo(p);
    url.searchParams.delete('perfil');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
} catch { /* segue sem trocar */ }

// ---------- select: "*, pedidos(numero,status), perfis:garcom_id(nome)" ----------
const FK = { garcom_id: 'perfis', usuario_id: 'perfis', fechada_por: 'perfis', cancelado_por: 'perfis', categoria_id: 'categorias',
  comanda_id: 'comandas', mesa_id: 'mesas', pedido_id: 'pedidos', produto_id: 'produtos', insumo_id: 'insumos', item_pedido_id: 'itens_pedido' };
const REL = { // tabela.relação -> [um | muitos, coluna]
  'produtos.categorias': ['um', 'categoria_id'],
  'pedidos.comandas': ['um', 'comanda_id'],
  'pedidos.itens_pedido': ['muitos', 'pedido_id'],
  'comandas.mesas': ['um', 'mesa_id'],
  'itens_pedido.pedidos': ['um', 'pedido_id'],
  'itens_pedido.produtos': ['um', 'produto_id'],
};

function lerCampos(sel) {
  const partes = [];
  let nivel = 0, atual = '';
  for (const ch of sel) {
    if (ch === '(') nivel++;
    if (ch === ')') nivel--;
    if (ch === ',' && nivel === 0) { partes.push(atual); atual = ''; } else atual += ch;
  }
  partes.push(atual);
  return partes.map((p) => p.trim()).filter(Boolean).map((p) => {
    const m = p.match(/^(\*|\w+)(?::(\w+))?\s*(?:\(([\s\S]*)\))?$/);
    if (!m) throw new Error(`select não entendido: ${p}`);
    return m[3] === undefined ? { nome: m[1] } : { nome: m[1], fk: m[2], sub: lerCampos(m[3]) };
  });
}

function projetar(tab, linha, campos, ctx) {
  const o = {};
  for (const c of campos) {
    if (c.nome === '*') Object.assign(o, linha);
    else if (!c.sub) o[c.nome] = linha[c.nome] ?? null;
    else {
      const [tipo, col] = c.fk ? ['um', c.fk] : REL[`${tab}.${c.nome}`] || [];
      const alvo = c.fk ? FK[c.fk] : c.nome;
      if (tipo === 'um') {
        const x = ctx.porId(alvo).get(linha[col]);
        o[c.nome] = x ? projetar(alvo, x, c.sub, ctx) : null;
      } else if (tipo === 'muitos') {
        o[c.nome] = (ctx.grupo(alvo, col).get(linha.id) || []).map((x) => projetar(alvo, x, c.sub, ctx));
      } else {
        throw new Error(`Relação desconhecida: ${tab}.${c.nome}`);
      }
    }
  }
  return o;
}

function contexto(T) {
  const cache = new Map();
  return {
    porId: (t) => cache.get(t) || cache.set(t, new Map(T[t].map((x) => [x.id, x]))).get(t),
    grupo: (t, col) => {
      const k = `${t}.${col}`;
      if (!cache.has(k)) {
        const m = new Map();
        for (const x of T[t]) (m.get(x[col]) || m.set(x[col], []).get(x[col])).push(x);
        cache.set(k, m);
      }
      return cache.get(k);
    },
  };
}

// ---------- filtros e ordem ----------
const DATA = /^\d{4}-\d{2}-\d{2}T/;
const igual = (a, b) => a === b || (a != null && b != null && String(a) === String(b));
function comparar(a, b) {
  if (a == null || b == null) return a == null ? (b == null ? 0 : 1) : -1; // nulos por último
  if (typeof a === 'string' && typeof b === 'string' && DATA.test(a) && DATA.test(b)) return Date.parse(a) - Date.parse(b);
  if (typeof a === 'number' || typeof b === 'number') return Number(a) - Number(b);
  if (typeof a === 'boolean' || typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), 'pt-BR');
}

class Consulta {
  constructor(tabela) {
    this.tabela = tabela;
    this.op = 'select';
    this.colunas = '*';
    this.volta = false;
    this.filtros = [];
    this.ordens = [];
    this.limite = null;
    this.um = null;
    this.dados = null;
  }

  select(colunas = '*') {
    if (this.op !== 'select') this.volta = true;
    this.colunas = colunas;
    return this;
  }
  insert(dados) { this.op = 'insert'; this.dados = dados; return this; }
  update(dados) { this.op = 'update'; this.dados = dados; return this; }
  delete() { this.op = 'delete'; return this; }
  upsert(dados) { return this.insert(dados); }

  filtro(f) { this.filtros.push(f); return this; }
  eq(c, v) { return this.filtro((r) => igual(r[c], v)); }
  neq(c, v) { return this.filtro((r) => !igual(r[c], v)); }
  in(c, lista) { return this.filtro((r) => lista.some((v) => igual(r[c], v))); }
  gt(c, v) { return this.filtro((r) => r[c] != null && comparar(r[c], v) > 0); }
  gte(c, v) { return this.filtro((r) => r[c] != null && comparar(r[c], v) >= 0); }
  lt(c, v) { return this.filtro((r) => r[c] != null && comparar(r[c], v) < 0); }
  lte(c, v) { return this.filtro((r) => r[c] != null && comparar(r[c], v) <= 0); }
  is(c, v) { return this.filtro((r) => (v === null ? r[c] == null : r[c] === v)); }
  ilike(c, padrao) {
    const re = new RegExp(`^${String(padrao).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`, 'i');
    return this.filtro((r) => re.test(String(r[c] ?? '')));
  }
  order(c, { ascending = true } = {}) { this.ordens.push([c, ascending]); return this; }
  limit(n) { this.limite = n; return this; }
  range(de, ate) { this.pulo = de; this.limite = ate - de + 1; return this; }
  single() { this.um = 'single'; return this; }
  maybeSingle() { this.um = 'maybe'; return this; }

  then(ok, erro) { return this.rodar().then(ok, erro); }

  aplicar(linhas) {
    let l = linhas.filter((r) => this.filtros.every((f) => f(r)));
    if (this.ordens.length) {
      l = [...l].sort((a, b) => {
        for (const [c, asc] of this.ordens) {
          const d = comparar(a[c], b[c]);
          if (d) return asc ? d : -d;
        }
        return 0;
      });
    }
    const de = this.pulo || 0;
    return this.limite != null ? l.slice(de, de + this.limite) : l.slice(de);
  }

  resposta(linhas, T) {
    const ctx = contexto(T);
    const campos = lerCampos(this.colunas);
    const dados = linhas.map((r) => projetar(this.tabela, r, campos, ctx));
    if (!this.um) return dados;
    if (dados.length === 1) return dados[0];
    if (!dados.length && this.um === 'maybe') return null;
    throw new Error('JSON object requested, multiple (or no) rows returned');
  }

  executar() {
    const nome = this.tabela;
    if (this.op === 'select') {
      return leitura((T) => {
        const base = VIEWS[nome] ? VIEWS[nome](T) : T[nome];
        if (!base) throw new Error(`Tabela ${nome} não existe`);
        return this.resposta(this.aplicar(base), T);
      });
    }
    return transacao((T) => {
      if (!T[nome]) throw new Error(`Tabela ${nome} não existe`);
      let linhas;
      if (this.op === 'insert') {
        checarMesa(T, [].concat(this.dados));
        linhas = inserir(nome, this.dados);
      } else if (this.op === 'update') {
        linhas = this.aplicar(T[nome]);
        if (nome === 'mesas' && 'numero' in this.dados) checarMesa(T, linhas.map((m) => ({ ...m, ...this.dados })), linhas);
        linhas.forEach((l) => mudar(nome, l, this.dados));
      } else {
        linhas = this.aplicar(T[nome]);
        if (nome === 'categorias') { // produto fica sem categoria
          const ids = new Set(linhas.map((c) => c.id));
          T.produtos.filter((p) => ids.has(p.categoria_id)).forEach((p) => mudar('produtos', p, { categoria_id: null }));
        }
        remover(nome, linhas);
      }
      return this.volta ? this.resposta(linhas, T) : null;
    });

    function checarMesa(T, novas, ignorar = []) {
      if (nome !== 'mesas') return;
      for (const m of novas) {
        if (T.mesas.some((x) => x.numero === Number(m.numero) && !ignorar.some((i) => i.id === x.id) && x.id !== m.id)) {
          throw new Error(`Já existe a mesa ${m.numero}`);
        }
      }
    }
  }

  async rodar() {
    await espera();
    try {
      return { data: this.executar(), error: null, status: 200 };
    } catch (e) {
      return { data: null, error: { message: e.message }, status: 400 };
    }
  }
}

// ---------- cliente ----------
const sessao = () => {
  const id = usuarioAtual();
  return id && tabelas().perfis.some((p) => p.id === id) ? { user: { id, email: `${id}@demo.comanda` } } : null;
};
const soDemo = { data: { user: null, session: null }, error: { message: 'Na demonstração, escolha um perfil na tela inicial.' } };

const cliente = {
  auth: {
    async getSession() { await espera(); return { data: { session: sessao() }, error: null }; },
    async getUser() { await espera(); return { data: { user: sessao()?.user || null }, error: null }; },
    async signOut() { sair(); return { error: null }; },
    async signInWithPassword() { return soDemo; },
    async signUp() { return soDemo; },
    onAuthStateChange() { return { data: { subscription: { unsubscribe() {} } } }; },
  },

  from: (tabela) => new Consulta(tabela),

  async rpc(nome, args = {}) {
    await espera();
    try {
      const f = RPC[nome];
      if (!f) throw new Error(`Função ${nome} não existe na demonstração`);
      const data = nome.startsWith('relatorio_') ? leitura(() => f(args)) : transacao(() => f(args));
      return { data, error: null };
    } catch (e) {
      return { data: null, error: { message: e.message } };
    }
  },

  channel() {
    return {
      ouvintes: [],
      on(tipo, cfg, cb) {
        if (tipo === 'postgres_changes') this.ouvintes.push({ table: cfg.table, event: cfg.event || '*', cb });
        return this;
      },
      subscribe(cb) {
        ligarCanal(this);
        setTimeout(() => cb?.('SUBSCRIBED'), 200);
        return this;
      },
      unsubscribe() { desligarCanal(this); return Promise.resolve('ok'); },
    };
  },
  removeChannel(c) { desligarCanal(c); return Promise.resolve('ok'); },
};

export function createClient() { return cliente; }
