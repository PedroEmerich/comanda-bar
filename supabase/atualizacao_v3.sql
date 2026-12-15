-- =====================================================================
--  ATUALIZAÇÃO v3  -  rode UMA vez se você já tinha rodado o schema.sql antes
--  Supabase > SQL Editor > New query > cole tudo > Run. Pode rodar de novo.
--
--  - Produto de geladeira (long neck, lata, água): não vai pra tela do bar.
--    Pedido só com geladeira já nasce "entregue" (o garçom mesmo pega).
--  - Pedido pronto ou entregue não dá mais para cancelar (só o admin).
-- =====================================================================

alter table produtos add column if not exists vai_pro_bar boolean not null default true;

-- Marca como geladeira o que é bebida pronta (ajuste os nomes do seu cardápio)
-- update produtos set vai_pro_bar = false
--  where nome ilike any (array['%long neck%','%lata%','%água%','%600ml%','%red bull%','%balde%']);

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
