-- =====================================================================
--  ATUALIZAÇÃO v2  -  rode UMA vez se você já tinha rodado o schema.sql antes
--  Supabase > SQL Editor > New query > cole tudo > Run. Pode rodar de novo.
--
--  - Produto ganha "custo" (você informa) e "foto_url"
--  - Pedido passa a usar o custo informado no produto
--  - View do histórico de comandas
-- =====================================================================

alter table produtos add column if not exists custo numeric(10,2) check (custo >= 0);
alter table produtos add column if not exists foto_url text;

create or replace function criar_pedido(p_comanda_id uuid, p_itens jsonb, p_observacao text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_bar uuid := exigir_papel(array['admin','garcom','caixa']);
  v_status text; v_pedido uuid; v_numero int;
  v_item jsonb; v_prod produtos; v_qtd int; v_custo numeric; v_item_id uuid;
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

  return v_pedido;
end $$;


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

grant select on v_historico_comandas to authenticated;
grant select, insert, update, delete on produtos to authenticated;

-- avisa a API do Supabase das colunas novas
notify pgrst, 'reload schema';
