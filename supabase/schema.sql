-- =====================================================================
--  COMANDA DIGITAL PARA BAR  -  Schema Supabase (PostgreSQL)
--  Pedidos em tempo real + Estoque (ficha técnica) + Faturamento
--
--  Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
--  Pode rodar de novo sem problema (idempotente na maior parte).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

-- Cada bar é um cliente (multi-cliente: tudo tem bar_id)
create table if not exists bares (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null,
  codigo_convite  text not null unique default upper(substr(md5(random()::text), 1, 6)),
  taxa_servico    numeric(5,2) not null default 10 check (taxa_servico between 0 and 100),
  criado_em       timestamptz not null default now()
);

-- Usuário do Supabase Auth -> perfil no bar
create table if not exists perfis (
  id         uuid primary key references auth.users(id) on delete cascade,
  bar_id     uuid references bares(id) on delete cascade,
  nome       text not null default '',
  papel      text not null default 'pendente'
             check (papel in ('admin','garcom','bar','caixa','pendente')),
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

create table if not exists mesas (
  id      uuid primary key default gen_random_uuid(),
  bar_id  uuid not null references bares(id) on delete cascade,
  numero  int  not null,
  nome    text,
  ativa   boolean not null default true,
  unique (bar_id, numero)
);

create table if not exists categorias (
  id      uuid primary key default gen_random_uuid(),
  bar_id  uuid not null references bares(id) on delete cascade,
  nome    text not null,
  ordem   int  not null default 0,
  unique (id, bar_id)
);

create table if not exists produtos (
  id            uuid primary key default gen_random_uuid(),
  bar_id        uuid not null references bares(id) on delete cascade,
  categoria_id  uuid,
  nome          text not null,
  descricao     text,
  preco         numeric(10,2) not null check (preco >= 0),
  custo         numeric(10,2) check (custo >= 0),        -- custo informado pelo dono
  foto_url      text,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  unique (id, bar_id),
  foreign key (categoria_id, bar_id) references categorias(id, bar_id) on delete set null (categoria_id)
);

-- Bancos antigos: garante as colunas novas
alter table produtos add column if not exists custo numeric(10,2) check (custo >= 0);
alter table produtos add column if not exists foto_url text;
-- false = item de geladeira (long neck, lata, água): o garçom pega, não vai pra tela do bar
alter table produtos add column if not exists vai_pro_bar boolean not null default true;

-- Insumo = o que fica no estoque (garrafa, dose, limão, lata...)
create table if not exists insumos (
  id              uuid primary key default gen_random_uuid(),
  bar_id          uuid not null references bares(id) on delete cascade,
  nome            text not null,
  unidade         text not null default 'un' check (unidade in ('un','ml','l','g','kg')),
  quantidade      numeric(14,3) not null default 0,
  estoque_minimo  numeric(14,3) not null default 0,
  custo_unitario  numeric(14,4) not null default 0,   -- custo médio por unidade
  ativo           boolean not null default true,
  criado_em       timestamptz not null default now(),
  unique (id, bar_id)
);

-- Ficha técnica: 1 Caipirinha = 50 ml cachaça + 1 limão + 20 g açúcar
create table if not exists ficha_tecnica (
  bar_id      uuid not null,
  produto_id  uuid not null,
  insumo_id   uuid not null,
  quantidade  numeric(14,3) not null check (quantidade > 0),
  primary key (produto_id, insumo_id),
  foreign key (produto_id, bar_id) references produtos(id, bar_id) on delete cascade,
  foreign key (insumo_id,  bar_id) references insumos(id, bar_id)  on delete cascade
);

create table if not exists comandas (
  id            uuid primary key default gen_random_uuid(),
  bar_id        uuid not null references bares(id) on delete cascade,
  mesa_id       uuid references mesas(id) on delete set null,
  cliente_nome  text,
  garcom_id     uuid references perfis(id) on delete set null,
  status        text not null default 'aberta' check (status in ('aberta','fechada','cancelada')),
  subtotal      numeric(10,2) not null default 0,
  taxa_servico  numeric(10,2) not null default 0,
  desconto      numeric(10,2) not null default 0,
  total         numeric(10,2) not null default 0,
  aberta_em     timestamptz not null default now(),
  fechada_em    timestamptz,
  fechada_por   uuid references perfis(id) on delete set null
);

create table if not exists pedidos (
  id             uuid primary key default gen_random_uuid(),
  bar_id         uuid not null references bares(id) on delete cascade,
  comanda_id     uuid not null references comandas(id) on delete cascade,
  garcom_id      uuid references perfis(id) on delete set null,
  numero         int  not null,                       -- nº do dia (#1, #2...)
  status         text not null default 'novo'
                 check (status in ('novo','preparando','pronto','entregue','cancelado')),
  observacao     text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create table if not exists itens_pedido (
  id              uuid primary key default gen_random_uuid(),
  bar_id          uuid not null references bares(id) on delete cascade,
  pedido_id       uuid not null references pedidos(id) on delete cascade,
  comanda_id      uuid not null references comandas(id) on delete cascade,
  produto_id      uuid references produtos(id) on delete set null,
  produto_nome    text not null,                       -- cópia (histórico)
  quantidade      int  not null check (quantidade > 0),
  preco_unitario  numeric(10,2) not null,              -- cópia do preço na hora
  custo_unitario  numeric(14,4) not null default 0,    -- custo na hora (CMV)
  observacao      text,
  cancelado       boolean not null default false,
  cancelado_em    timestamptz,
  cancelado_por   uuid references perfis(id) on delete set null,
  motivo_cancel   text,
  criado_em       timestamptz not null default now()
);

create table if not exists movimentos_estoque (
  id              uuid primary key default gen_random_uuid(),
  bar_id          uuid not null references bares(id) on delete cascade,
  insumo_id       uuid not null references insumos(id) on delete cascade,
  tipo            text not null check (tipo in ('entrada','saida_venda','estorno','ajuste','perda')),
  quantidade      numeric(14,3) not null,   -- + entra / - sai
  custo_unitario  numeric(14,4),
  observacao      text,
  item_pedido_id  uuid references itens_pedido(id) on delete set null,
  usuario_id      uuid references perfis(id) on delete set null,
  criado_em       timestamptz not null default now()
);

create table if not exists pagamentos (
  id          uuid primary key default gen_random_uuid(),
  bar_id      uuid not null references bares(id) on delete cascade,
  comanda_id  uuid not null references comandas(id) on delete cascade,
  forma       text not null check (forma in ('dinheiro','pix','debito','credito','outro')),
  valor       numeric(10,2) not null check (valor > 0),
  usuario_id  uuid references perfis(id) on delete set null,
  criado_em   timestamptz not null default now()
);

-- Índices
create index if not exists ix_perfis_bar        on perfis(bar_id);
create index if not exists ix_produtos_bar      on produtos(bar_id);
create index if not exists ix_insumos_bar       on insumos(bar_id);
create index if not exists ix_comandas_bar_st   on comandas(bar_id, status);
create index if not exists ix_comandas_fechada  on comandas(bar_id, fechada_em);
create index if not exists ix_pedidos_bar_st    on pedidos(bar_id, status, criado_em);
create index if not exists ix_pedidos_comanda   on pedidos(comanda_id);
create index if not exists ix_itens_pedido      on itens_pedido(pedido_id);
create index if not exists ix_itens_comanda     on itens_pedido(comanda_id);
create index if not exists ix_mov_insumo        on movimentos_estoque(insumo_id, criado_em);
create index if not exists ix_mov_bar_data      on movimentos_estoque(bar_id, criado_em);
create index if not exists ix_mov_item          on movimentos_estoque(item_pedido_id);
create index if not exists ix_pag_comanda       on pagamentos(comanda_id);

-- ---------------------------------------------------------------------
-- 2. FUNÇÕES DE APOIO (quem sou eu?)
-- ---------------------------------------------------------------------

-- Bar do usuário logado (só se ativo e liberado)
create or replace function meu_bar_id() returns uuid
language sql stable security definer set search_path = public as $$
  select bar_id from perfis
  where id = auth.uid() and ativo and papel <> 'pendente'
$$;

create or replace function meu_papel() returns text
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid() and ativo
$$;

-- Garante papel e devolve o bar_id. Uso: v_bar := exigir_papel(array['admin']);
create or replace function exigir_papel(p_papeis text[]) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid; v_papel text;
begin
  select bar_id, papel into v_bar, v_papel
  from perfis where id = auth.uid() and ativo;
  if v_bar is null or v_papel is null or v_papel = 'pendente' then
    raise exception 'Usuário sem acesso a um bar';
  end if;
  if not (v_papel = any(p_papeis)) then
    raise exception 'Sem permissão (%)', v_papel;
  end if;
  return v_bar;
end $$;

-- Data "de hoje" no fuso de São Paulo
create or replace function data_br(ts timestamptz) returns date
language sql immutable as $$ select (ts at time zone 'America/Sao_Paulo')::date $$;

-- ---------------------------------------------------------------------
-- 3. CADASTRO: novo usuário, criar bar, entrar com código
-- ---------------------------------------------------------------------

-- Quando alguém se cadastra no Auth, cria o perfil
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Dono cria o bar e vira admin
create or replace function criar_bar(p_nome text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_bar uuid;
begin
  if auth.uid() is null then raise exception 'Faça login'; end if;
  if exists (select 1 from perfis where id = auth.uid() and bar_id is not null) then
    raise exception 'Você já está em um bar';
  end if;
  if coalesce(trim(p_nome), '') = '' then raise exception 'Informe o nome do bar'; end if;

  insert into bares (nome) values (trim(p_nome)) returning id into v_bar;

  insert into perfis (id, bar_id, papel) values (auth.uid(), v_bar, 'admin')
  on conflict (id) do update set bar_id = v_bar, papel = 'admin', ativo = true;

  -- Mesas 1 a 10 de exemplo
  insert into mesas (bar_id, numero) select v_bar, g from generate_series(1, 10) g;
  return v_bar;
end $$;

-- Funcionário entra com o código do bar (fica "pendente" até o admin liberar)
create or replace function entrar_no_bar(p_codigo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_bar uuid;
begin
  if auth.uid() is null then raise exception 'Faça login'; end if;
  if exists (select 1 from perfis where id = auth.uid() and bar_id is not null) then
    raise exception 'Você já está em um bar';
  end if;
  select id into v_bar from bares where codigo_convite = upper(trim(p_codigo));
  if v_bar is null then raise exception 'Código inválido'; end if;

  insert into perfis (id, bar_id, papel) values (auth.uid(), v_bar, 'pendente')
  on conflict (id) do update set bar_id = v_bar, papel = 'pendente';
  return v_bar;
end $$;

-- Admin muda papel / ativa / desativa funcionário
create or replace function alterar_funcionario(p_id uuid, p_papel text, p_ativo boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  if p_id = auth.uid() and (p_papel <> 'admin' or not p_ativo) then
    raise exception 'Você não pode tirar seu próprio acesso de admin';
  end if;
  if p_papel not in ('admin','garcom','bar','caixa','pendente') then
    raise exception 'Papel inválido';
  end if;
  update perfis set papel = p_papel, ativo = p_ativo
  where id = p_id and bar_id = v_bar;
  if not found then raise exception 'Funcionário não encontrado'; end if;
end $$;

-- Admin gera novo código de convite
create or replace function novo_codigo_convite() returns text
language plpgsql security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']); v_cod text;
begin
  v_cod := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
  update bares set codigo_convite = v_cod where id = v_bar;
  return v_cod;
end $$;

-- ---------------------------------------------------------------------
-- 4. ESTOQUE
-- ---------------------------------------------------------------------

-- Todo movimento atualiza o saldo do insumo (e custo médio na entrada)
create or replace function aplicar_movimento() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_qtd numeric; v_custo numeric; v_bar uuid;
begin
  select quantidade, custo_unitario, bar_id into v_qtd, v_custo, v_bar
  from insumos where id = new.insumo_id for update;

  if v_bar is distinct from new.bar_id then
    raise exception 'Insumo de outro bar';
  end if;

  if new.tipo = 'entrada' and new.quantidade > 0 and new.custo_unitario is not null then
    update insumos set
      custo_unitario = round(
        (greatest(v_qtd, 0) * v_custo + new.quantidade * new.custo_unitario)
        / nullif(greatest(v_qtd, 0) + new.quantidade, 0), 4),
      quantidade = quantidade + new.quantidade
    where id = new.insumo_id;
  else
    update insumos set quantidade = quantidade + new.quantidade where id = new.insumo_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_aplicar_movimento on movimentos_estoque;
create trigger trg_aplicar_movimento
  after insert on movimentos_estoque
  for each row execute function aplicar_movimento();

-- Admin: entrada (compra), perda (quebrou/venceu) ou ajuste (contagem)
-- p_quantidade: entrada/perda = quanto entrou/saiu ; ajuste = saldo contado
create or replace function movimentar_estoque(
  p_insumo_id uuid, p_tipo text, p_quantidade numeric,
  p_custo_unitario numeric default null, p_observacao text default null)
returns numeric language plpgsql security definer set search_path = public as $$
declare
  v_bar uuid := exigir_papel(array['admin']);
  v_atual numeric; v_delta numeric;
begin
  select quantidade into v_atual from insumos where id = p_insumo_id and bar_id = v_bar;
  if not found then raise exception 'Insumo não encontrado'; end if;
  if p_quantidade is null or p_quantidade < 0 then raise exception 'Quantidade inválida'; end if;

  if p_tipo = 'entrada' then
    if p_quantidade = 0 then raise exception 'Quantidade deve ser maior que zero'; end if;
    v_delta := p_quantidade;
  elsif p_tipo = 'perda' then
    if p_quantidade = 0 then raise exception 'Quantidade deve ser maior que zero'; end if;
    v_delta := -p_quantidade;
  elsif p_tipo = 'ajuste' then
    v_delta := p_quantidade - v_atual;
    if v_delta = 0 then return v_atual; end if;
  else
    raise exception 'Tipo inválido: use entrada, perda ou ajuste';
  end if;

  insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, custo_unitario, observacao, usuario_id)
  values (v_bar, p_insumo_id, p_tipo, v_delta,
          case when p_tipo = 'entrada' then p_custo_unitario end,
          p_observacao, auth.uid());

  return (select quantidade from insumos where id = p_insumo_id);
end $$;

-- ---------------------------------------------------------------------
-- 5. COMANDAS E PEDIDOS
-- ---------------------------------------------------------------------

create or replace function abrir_comanda(p_mesa_id uuid default null, p_cliente_nome text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin','garcom','caixa']); v_id uuid;
begin
  if p_mesa_id is not null and not exists
     (select 1 from mesas where id = p_mesa_id and bar_id = v_bar and ativa) then
    raise exception 'Mesa inválida';
  end if;
  if p_mesa_id is null and coalesce(trim(p_cliente_nome), '') = '' then
    raise exception 'Informe a mesa ou o nome do cliente';
  end if;
  insert into comandas (bar_id, mesa_id, cliente_nome, garcom_id)
  values (v_bar, p_mesa_id, nullif(trim(p_cliente_nome), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;

-- Cria pedido com itens e já baixa o estoque pela ficha técnica.
-- p_itens: [{"produto_id":"uuid","quantidade":2,"observacao":"sem gelo"}]
create or replace function criar_pedido(p_comanda_id uuid, p_itens jsonb, p_observacao text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_bar uuid := exigir_papel(array['admin','garcom','caixa']);
  v_status text; v_pedido uuid; v_numero int;
  v_item jsonb; v_prod produtos; v_qtd int; v_custo numeric; v_item_id uuid;
  v_vai_bar boolean := false;
begin
  select status into v_status from comandas
  where id = p_comanda_id and bar_id = v_bar for update;
  if not found then raise exception 'Comanda não encontrada'; end if;
  if v_status <> 'aberta' then raise exception 'Comanda não está aberta'; end if;

  if p_itens is null or jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Pedido sem itens';
  end if;

  -- trava o bar para numerar sem repetir
  perform 1 from bares where id = v_bar for update;
  select coalesce(max(numero), 0) + 1 into v_numero
  from pedidos where bar_id = v_bar and data_br(criado_em) = data_br(now());

  insert into pedidos (bar_id, comanda_id, garcom_id, numero, observacao)
  values (v_bar, p_comanda_id, auth.uid(), v_numero, nullif(trim(p_observacao), ''))
  returning id into v_pedido;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := coalesce((v_item->>'quantidade')::int, 1);
    if v_qtd <= 0 or v_qtd > 99 then raise exception 'Quantidade inválida'; end if;

    select * into v_prod from produtos
    where id = (v_item->>'produto_id')::uuid and bar_id = v_bar and ativo;
    if not found then raise exception 'Produto inválido ou inativo'; end if;

    v_custo := coalesce(v_prod.custo, 0);  -- custo informado pelo dono
    if v_prod.vai_pro_bar then v_vai_bar := true; end if;

    insert into itens_pedido (bar_id, pedido_id, comanda_id, produto_id, produto_nome,
                              quantidade, preco_unitario, custo_unitario, observacao)
    values (v_bar, v_pedido, p_comanda_id, v_prod.id, v_prod.nome,
            v_qtd, v_prod.preco, v_custo, nullif(trim(v_item->>'observacao'), ''))
    returning id into v_item_id;

    -- baixa de estoque
    insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, item_pedido_id, usuario_id, observacao)
    select v_bar, f.insumo_id, 'saida_venda', -(f.quantidade * v_qtd), v_item_id, auth.uid(),
           'Pedido #' || v_numero
    from ficha_tecnica f where f.produto_id = v_prod.id;
  end loop;

  -- só geladeira: o garçom mesmo pega, o pedido nem passa pelo bar
  if not v_vai_bar then
    update pedidos set status = 'entregue' where id = v_pedido;
  end if;

  return v_pedido;
end $$;

-- Bar/garçom muda status: novo -> preparando -> pronto -> entregue
create or replace function mudar_status_pedido(p_pedido_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin','garcom','bar','caixa']);
begin
  if p_status not in ('novo','preparando','pronto','entregue') then
    raise exception 'Status inválido (para cancelar use cancelar_pedido)';
  end if;
  update pedidos set status = p_status, atualizado_em = now()
  where id = p_pedido_id and bar_id = v_bar and status <> 'cancelado';
  if not found then raise exception 'Pedido não encontrado'; end if;
end $$;

-- Interno: estorna o estoque de um item (sem checar permissão)
create or replace function _estornar_item(p_item_id uuid, p_motivo text)
returns void language plpgsql security definer set search_path = public as $$
declare v_pedido uuid;
begin
  update itens_pedido
     set cancelado = true, cancelado_em = now(), cancelado_por = auth.uid(), motivo_cancel = p_motivo
   where id = p_item_id and not cancelado
  returning pedido_id into v_pedido;
  if v_pedido is null then return; end if;

  -- devolve exatamente o que saiu
  insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, item_pedido_id, usuario_id, observacao)
  select m.bar_id, m.insumo_id, 'estorno', -m.quantidade, m.item_pedido_id, auth.uid(),
         'Cancelamento: ' || coalesce(p_motivo, '')
  from movimentos_estoque m
  where m.item_pedido_id = p_item_id and m.tipo = 'saida_venda';

  -- se todos os itens do pedido foram cancelados, cancela o pedido
  if not exists (select 1 from itens_pedido where pedido_id = v_pedido and not cancelado) then
    update pedidos set status = 'cancelado', atualizado_em = now() where id = v_pedido;
  end if;
end $$;

-- Cancela um item. Garçom só cancela se o pedido ainda está "novo".
create or replace function cancelar_item(p_item_id uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_bar uuid := exigir_papel(array['admin','garcom','caixa']);
  v_papel text := meu_papel();
  v_status_ped text; v_status_com text;
begin
  select p.status, c.status into v_status_ped, v_status_com
  from itens_pedido i
  join pedidos p  on p.id = i.pedido_id
  join comandas c on c.id = i.comanda_id
  where i.id = p_item_id and i.bar_id = v_bar;
  if not found then raise exception 'Item não encontrado'; end if;
  if v_status_com <> 'aberta' then raise exception 'Comanda já fechada'; end if;
  if v_papel <> 'admin' and v_status_ped in ('pronto','entregue') then
    raise exception 'Pedido já saiu do bar. Não dá mais para cancelar.';
  end if;
  if v_papel = 'garcom' and v_status_ped <> 'novo' then
    raise exception 'Pedido já em preparo. Peça ao caixa/admin para cancelar.';
  end if;
  perform _estornar_item(p_item_id, p_motivo);
end $$;

create or replace function cancelar_pedido(p_pedido_id uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_bar uuid := exigir_papel(array['admin','garcom','caixa']);
  v_papel text := meu_papel();
  v_status text; v_item uuid;
begin
  select status into v_status from pedidos where id = p_pedido_id and bar_id = v_bar;
  if not found then raise exception 'Pedido não encontrado'; end if;
  if v_papel <> 'admin' and v_status in ('pronto','entregue') then
    raise exception 'Pedido já saiu do bar. Não dá mais para cancelar.';
  end if;
  if v_papel = 'garcom' and v_status <> 'novo' then
    raise exception 'Pedido já em preparo. Peça ao caixa/admin para cancelar.';
  end if;
  for v_item in select id from itens_pedido where pedido_id = p_pedido_id and not cancelado loop
    perform _estornar_item(v_item, p_motivo);
  end loop;
  update pedidos set status = 'cancelado', atualizado_em = now() where id = p_pedido_id;
end $$;

-- Fecha a conta.
-- p_pagamentos: [{"forma":"pix","valor":50.00},{"forma":"dinheiro","valor":20}]
create or replace function fechar_comanda(
  p_comanda_id uuid, p_cobrar_taxa boolean default true,
  p_desconto numeric default 0, p_pagamentos jsonb default '[]')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_bar uuid := exigir_papel(array['admin','garcom','caixa']);
  v_status text; v_taxa_pct numeric;
  v_sub numeric; v_taxa numeric; v_desc numeric; v_total numeric; v_pago numeric := 0;
  v_pag jsonb;
begin
  select status into v_status from comandas where id = p_comanda_id and bar_id = v_bar for update;
  if not found then raise exception 'Comanda não encontrada'; end if;
  if v_status <> 'aberta' then raise exception 'Comanda não está aberta'; end if;

  select taxa_servico into v_taxa_pct from bares where id = v_bar;

  select coalesce(sum(quantidade * preco_unitario), 0) into v_sub
  from itens_pedido where comanda_id = p_comanda_id and not cancelado;

  v_taxa  := case when p_cobrar_taxa then round(v_sub * v_taxa_pct / 100, 2) else 0 end;
  v_desc  := round(coalesce(p_desconto, 0), 2);
  if v_desc < 0 or v_desc > v_sub + v_taxa then raise exception 'Desconto inválido'; end if;
  v_total := v_sub + v_taxa - v_desc;

  if p_pagamentos is null or jsonb_typeof(p_pagamentos) <> 'array' then
    raise exception 'Pagamentos inválidos';
  end if;

  for v_pag in select * from jsonb_array_elements(p_pagamentos) loop
    if (v_pag->>'valor')::numeric <= 0 then continue; end if;
    if v_pag->>'forma' not in ('dinheiro','pix','debito','credito','outro') then
      raise exception 'Forma de pagamento inválida: %', v_pag->>'forma';
    end if;
    insert into pagamentos (bar_id, comanda_id, forma, valor, usuario_id)
    values (v_bar, p_comanda_id, v_pag->>'forma', round((v_pag->>'valor')::numeric, 2), auth.uid());
    v_pago := v_pago + round((v_pag->>'valor')::numeric, 2);
  end loop;

  if abs(v_pago - v_total) > 0.009 then
    raise exception 'Pago R$ % é diferente do total R$ %', v_pago, v_total;
  end if;

  update comandas set
    status = 'fechada', subtotal = v_sub, taxa_servico = v_taxa, desconto = v_desc,
    total = v_total, fechada_em = now(), fechada_por = auth.uid()
  where id = p_comanda_id;

  -- pedidos ainda abertos viram "entregue"
  update pedidos set status = 'entregue', atualizado_em = now()
  where comanda_id = p_comanda_id and status in ('novo','preparando','pronto');

  return jsonb_build_object('subtotal', v_sub, 'taxa_servico', v_taxa,
                            'desconto', v_desc, 'total', v_total);
end $$;

-- Admin cancela a comanda inteira (estorna estoque)
create or replace function cancelar_comanda(p_comanda_id uuid, p_motivo text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']); v_status text; v_item uuid;
begin
  select status into v_status from comandas where id = p_comanda_id and bar_id = v_bar for update;
  if not found then raise exception 'Comanda não encontrada'; end if;
  if v_status <> 'aberta' then raise exception 'Só dá para cancelar comanda aberta'; end if;
  for v_item in select id from itens_pedido where comanda_id = p_comanda_id and not cancelado loop
    perform _estornar_item(v_item, coalesce(p_motivo, 'Comanda cancelada'));
  end loop;
  update pedidos set status = 'cancelado', atualizado_em = now()
  where comanda_id = p_comanda_id and status <> 'cancelado';
  update comandas set status = 'cancelada', fechada_em = now(), fechada_por = auth.uid()
  where id = p_comanda_id;
end $$;

-- ---------------------------------------------------------------------
-- 6. VIEW: comandas abertas com subtotal (respeita RLS)
-- ---------------------------------------------------------------------
create or replace view v_comandas_abertas with (security_invoker = true) as
select c.id, c.bar_id, c.mesa_id, m.numero as mesa_numero, c.cliente_nome,
       c.garcom_id, p.nome as garcom_nome, c.aberta_em,
       coalesce((select sum(i.quantidade * i.preco_unitario)
                 from itens_pedido i where i.comanda_id = c.id and not i.cancelado), 0) as subtotal
from comandas c
left join mesas m  on m.id = c.mesa_id
left join perfis p on p.id = c.garcom_id
where c.status = 'aberta';

-- Histórico: todas as comandas (mesa ou balcão), com nomes e totais
create or replace view v_historico_comandas with (security_invoker = true) as
select c.id, c.bar_id, c.status, c.mesa_id, m.numero as mesa_numero, m.nome as mesa_nome,
       c.cliente_nome, c.garcom_id, g.nome as garcom_nome, f.nome as fechada_por_nome,
       c.aberta_em, c.fechada_em, c.taxa_servico, c.desconto,
       case when c.status = 'aberta' then a.sub else c.subtotal end as subtotal,
       case when c.status = 'aberta' then a.sub else c.total end as total,
       a.itens,
       (select string_agg(distinct pg.forma, ',') from pagamentos pg where pg.comanda_id = c.id) as formas
from comandas c
left join mesas m  on m.id = c.mesa_id
left join perfis g on g.id = c.garcom_id
left join perfis f on f.id = c.fechada_por
cross join lateral (
  select coalesce(sum(i.quantidade * i.preco_unitario) filter (where not i.cancelado), 0) as sub,
         coalesce(sum(i.quantidade) filter (where not i.cancelado), 0)::int as itens
  from itens_pedido i where i.comanda_id = c.id) a;

-- ---------------------------------------------------------------------
-- 7. RELATÓRIOS (admin) - datas no fuso de São Paulo
-- ---------------------------------------------------------------------

create or replace function relatorio_resumo(p_inicio date, p_fim date)
returns table (faturamento numeric, vendas_itens numeric, taxa_servico numeric, descontos numeric,
               comandas bigint, ticket_medio numeric, itens_vendidos bigint,
               custo_mercadoria numeric, lucro_bruto numeric, margem_pct numeric, cancelamentos numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  with c as (
    select * from comandas
    where bar_id = v_bar and status = 'fechada' and data_br(fechada_em) between p_inicio and p_fim
  ), i as (
    select it.* from itens_pedido it join c on c.id = it.comanda_id
  )
  select
    coalesce(sum(c.total), 0)::numeric,
    coalesce(sum(c.subtotal), 0)::numeric,
    coalesce(sum(c.taxa_servico), 0)::numeric,
    coalesce(sum(c.desconto), 0)::numeric,
    count(*)::bigint,
    coalesce(round(avg(c.total), 2), 0)::numeric,
    (select coalesce(sum(quantidade), 0) from i where not cancelado)::bigint,
    (select coalesce(round(sum(quantidade * custo_unitario), 2), 0) from i where not cancelado)::numeric,
    (coalesce(sum(c.subtotal), 0) - coalesce(sum(c.desconto), 0)
      - (select coalesce(round(sum(quantidade * custo_unitario), 2), 0) from i where not cancelado))::numeric,
    case when coalesce(sum(c.subtotal), 0) - coalesce(sum(c.desconto), 0) > 0 then
      round(100 * (coalesce(sum(c.subtotal), 0) - coalesce(sum(c.desconto), 0)
        - (select coalesce(sum(quantidade * custo_unitario), 0) from i where not cancelado))
        / (coalesce(sum(c.subtotal), 0) - coalesce(sum(c.desconto), 0)), 1)
    else 0 end::numeric,
    (select coalesce(sum(quantidade * preco_unitario), 0) from i where cancelado)::numeric
  from c;
end $$;

create or replace function relatorio_por_dia(p_inicio date, p_fim date)
returns table (dia date, faturamento numeric, comandas bigint, ticket_medio numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  select d::date,
         coalesce(sum(c.total), 0)::numeric,
         count(c.id)::bigint,
         coalesce(round(avg(c.total), 2), 0)::numeric
  from generate_series(p_inicio, p_fim, interval '1 day') d
  left join comandas c on c.bar_id = v_bar and c.status = 'fechada' and data_br(c.fechada_em) = d::date
  group by d order by d;
end $$;

create or replace function relatorio_top_produtos(p_inicio date, p_fim date, p_limite int default 20)
returns table (produto text, quantidade bigint, faturamento numeric, custo numeric, lucro numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  select i.produto_nome,
         sum(i.quantidade)::bigint,
         sum(i.quantidade * i.preco_unitario)::numeric,
         round(sum(i.quantidade * i.custo_unitario), 2)::numeric,
         round(sum(i.quantidade * (i.preco_unitario - i.custo_unitario)), 2)::numeric
  from itens_pedido i join comandas c on c.id = i.comanda_id
  where c.bar_id = v_bar and c.status = 'fechada' and not i.cancelado
    and data_br(c.fechada_em) between p_inicio and p_fim
  group by i.produto_nome
  order by 3 desc
  limit p_limite;
end $$;

create or replace function relatorio_por_pagamento(p_inicio date, p_fim date)
returns table (forma text, valor numeric, qtd bigint)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  select pg.forma, sum(pg.valor)::numeric, count(*)::bigint
  from pagamentos pg join comandas c on c.id = pg.comanda_id
  where c.bar_id = v_bar and c.status = 'fechada' and data_br(c.fechada_em) between p_inicio and p_fim
  group by pg.forma order by 2 desc;
end $$;

create or replace function relatorio_por_garcom(p_inicio date, p_fim date)
returns table (garcom text, pedidos bigint, itens bigint, vendas numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  select coalesce(pf.nome, '(removido)'),
         count(distinct p.id)::bigint,
         sum(i.quantidade)::bigint,
         sum(i.quantidade * i.preco_unitario)::numeric
  from itens_pedido i
  join pedidos p  on p.id = i.pedido_id
  join comandas c on c.id = i.comanda_id
  left join perfis pf on pf.id = p.garcom_id
  where c.bar_id = v_bar and c.status = 'fechada' and not i.cancelado
    and data_br(c.fechada_em) between p_inicio and p_fim
  group by pf.nome order by 4 desc;
end $$;

-- Movimento por hora do dia (picos)
create or replace function relatorio_por_hora(p_inicio date, p_fim date)
returns table (hora int, itens bigint, vendas numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  select h.h::int,
         coalesce(sum(i.quantidade), 0)::bigint,
         coalesce(sum(i.quantidade * i.preco_unitario), 0)::numeric
  from generate_series(0, 23) h(h)
  left join (
    select it.* from itens_pedido it join comandas c on c.id = it.comanda_id
    where c.bar_id = v_bar and c.status = 'fechada' and not it.cancelado
      and data_br(c.fechada_em) between p_inicio and p_fim
  ) i on extract(hour from i.criado_em at time zone 'America/Sao_Paulo') = h.h
  group by h.h order by h.h;
end $$;

-- Consumo de insumos no período (vendas, perdas, entradas)
create or replace function relatorio_consumo_insumos(p_inicio date, p_fim date)
returns table (insumo text, unidade text, entradas numeric, vendido numeric, perdas numeric,
               ajustes numeric, saldo_atual numeric, custo_vendido numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_bar uuid := exigir_papel(array['admin']);
begin
  return query
  select ins.nome, ins.unidade,
    coalesce(sum(m.quantidade) filter (where m.tipo = 'entrada'), 0)::numeric,
    coalesce(-sum(m.quantidade) filter (where m.tipo in ('saida_venda','estorno')), 0)::numeric,
    coalesce(-sum(m.quantidade) filter (where m.tipo = 'perda'), 0)::numeric,
    coalesce(sum(m.quantidade) filter (where m.tipo = 'ajuste'), 0)::numeric,
    ins.quantidade,
    round(coalesce(-sum(m.quantidade) filter (where m.tipo in ('saida_venda','estorno')), 0)
          * ins.custo_unitario, 2)::numeric
  from insumos ins
  left join movimentos_estoque m on m.insumo_id = ins.id and data_br(m.criado_em) between p_inicio and p_fim
  where ins.bar_id = v_bar
  group by ins.id
  order by 8 desc, 1;
end $$;

-- ---------------------------------------------------------------------
-- 8. SEGURANÇA (RLS) - cada bar só vê o que é dele
-- ---------------------------------------------------------------------

-- Acesso da API às tabelas (funciona mesmo se o projeto não der acesso automático).
-- Quem limita o que cada um vê/faz são as políticas RLS abaixo.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

alter table bares              enable row level security;
alter table perfis             enable row level security;
alter table mesas              enable row level security;
alter table categorias         enable row level security;
alter table produtos           enable row level security;
alter table insumos            enable row level security;
alter table ficha_tecnica      enable row level security;
alter table comandas           enable row level security;
alter table pedidos            enable row level security;
alter table itens_pedido       enable row level security;
alter table movimentos_estoque enable row level security;
alter table pagamentos         enable row level security;

-- Bar
drop policy if exists bares_ler on bares;
create policy bares_ler on bares for select using (id = meu_bar_id());
drop policy if exists bares_editar on bares;
create policy bares_editar on bares for update
  using (id = meu_bar_id() and meu_papel() = 'admin')
  with check (id = meu_bar_id() and meu_papel() = 'admin');

-- Perfis: vejo o meu + colegas do bar. Edição só pelas funções.
drop policy if exists perfis_ler on perfis;
create policy perfis_ler on perfis for select
  using (id = auth.uid() or bar_id = meu_bar_id());
drop policy if exists perfis_editar_nome on perfis;
create policy perfis_editar_nome on perfis for update
  using (id = auth.uid()) with check (id = auth.uid());
-- impede o próprio usuário de trocar papel/bar via update direto
revoke update on perfis from authenticated, anon;
grant update (nome) on perfis to authenticated;

-- Cadastros: equipe lê, admin escreve
do $$
declare t text;
begin
  foreach t in array array['mesas','categorias','produtos','insumos','ficha_tecnica'] loop
    execute format('drop policy if exists %1$s_ler on %1$s', t);
    execute format('create policy %1$s_ler on %1$s for select using (bar_id = meu_bar_id())', t);
    execute format('drop policy if exists %1$s_admin on %1$s', t);
    execute format($p$create policy %1$s_admin on %1$s for all
      using (bar_id = meu_bar_id() and meu_papel() = 'admin')
      with check (bar_id = meu_bar_id() and meu_papel() = 'admin')$p$, t);
  end loop;
end $$;

-- Saldo/custo do insumo só muda por movimento (não por update direto)
revoke update on insumos from authenticated, anon;
grant update (nome, unidade, estoque_minimo, ativo) on insumos to authenticated;

-- Operação: equipe lê; escrita só pelas funções (RPC)
do $$
declare t text;
begin
  foreach t in array array['comandas','pedidos','itens_pedido','pagamentos'] loop
    execute format('drop policy if exists %1$s_ler on %1$s', t);
    execute format('create policy %1$s_ler on %1$s for select using (bar_id = meu_bar_id())', t);
  end loop;
end $$;

drop policy if exists movimentos_ler on movimentos_estoque;
create policy movimentos_ler on movimentos_estoque for select
  using (bar_id = meu_bar_id() and meu_papel() = 'admin');

-- Funções: só usuário logado chama; função interna ninguém chama de fora
revoke execute on all functions in schema public from public, anon;
grant  execute on all functions in schema public to authenticated;
revoke execute on function _estornar_item(uuid, text) from authenticated;
revoke execute on function aplicar_movimento() from authenticated;
revoke execute on function handle_new_user() from authenticated;

-- ---------------------------------------------------------------------
-- 9. TEMPO REAL (pedido chega na hora no bar)
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and tablename = 'pedidos') then
      alter publication supabase_realtime add table pedidos;
    end if;
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and tablename = 'itens_pedido') then
      alter publication supabase_realtime add table itens_pedido;
    end if;
  end if;
end $$;

-- FIM
