-- =====================================================================
--  DADOS DE DEMONSTRAÇÃO  -  Comanda Digital
--
--  Cria um bar separado ("Boteco da Esquina") com equipe,
--  cardápio, estoque e 30 dias de vendas. NÃO mexe no seu bar real.
--
--  Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
--  Rode depois do schema.sql. Pode rodar de novo: apaga o demo e recria.
--
--  Logins criados (senha de todos: demo1234):
--    dono@demo.comanda      -> Administrador (vê tudo)
--    ana@demo.comanda       -> Garçom
--    bruno@demo.comanda     -> Garçom
--    carla@demo.comanda     -> Garçom
--    diego@demo.comanda     -> Bartender (tela do bar)
--    elisa@demo.comanda     -> Caixa
--
--  Para apagar o demo: rode só o bloco "0. LIMPA DEMO ANTERIOR".
-- =====================================================================

set search_path = public, extensions;

-- ---------------------------------------------------------------------
-- 0. LIMPA DEMO ANTERIOR
-- ---------------------------------------------------------------------
delete from bares where id in (
  select p.bar_id from perfis p join auth.users u on u.id = p.id
  where u.email = 'dono@demo.comanda');
delete from auth.identities where user_id in (select id from auth.users where email like '%@demo.comanda');
delete from auth.users where email like '%@demo.comanda';

-- ---------------------------------------------------------------------
-- 1. GERA TUDO
-- ---------------------------------------------------------------------
do $$
declare
  v_bar uuid;
  v_uid uuid;
  v_admin uuid;
  v_garcons uuid[] := '{}';
  v_caixa uuid;
  r record;
  -- vendas
  v_dia date;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_n_comandas int;
  v_comanda uuid;
  v_pedido uuid;
  v_item uuid;
  v_mesa uuid;
  v_garcom uuid;
  v_abre timestamptz;
  v_t timestamptz;
  v_fecha timestamptz;
  v_n_ped int;
  v_n_it int;
  v_prod record;
  v_qtd int;
  v_sub numeric;
  v_taxa numeric;
  v_desc numeric;
  v_total numeric;
  v_forma text;
  v_split numeric;
  v_cancel boolean;
  v_status text;
  v_r float8;
  v_ini timestamptz;
  v_span interval;
  i int; j int; k int;
  v_pesos_dia int[] := array[22, 9, 11, 15, 26, 42, 38]; -- dom..sáb (comandas por dia)
begin
  perform setseed(0.42);

  -- ---------- usuários (auth) ----------
  for r in select * from (values
      ('dono@demo.comanda',  'Rafael Souza',  'admin'),
      ('ana@demo.comanda',   'Ana Lima',      'garcom'),
      ('bruno@demo.comanda', 'Bruno Costa',   'garcom'),
      ('carla@demo.comanda', 'Carla Mendes',  'garcom'),
      ('diego@demo.comanda', 'Diego Alves',   'bar'),
      ('elisa@demo.comanda', 'Elisa Rocha',   'caixa')
    ) as t(email, nome, papel)
  loop
    v_uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', r.email,
            crypt('demo1234', gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('nome', r.nome),
            now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_uid, v_uid::text,
            jsonb_build_object('sub', v_uid::text, 'email', r.email, 'email_verified', true),
            'email', now(), now(), now());
    -- o trigger handle_new_user já criou o perfil
    insert into perfis (id, nome) values (v_uid, r.nome) on conflict (id) do update set nome = excluded.nome;

    if r.papel = 'admin' then
      v_admin := v_uid;
      insert into bares (nome, taxa_servico, criado_em)
      values ('Boteco da Esquina', 10, now() - interval '45 days') returning id into v_bar;
    end if;
    update perfis set bar_id = v_bar, papel = r.papel, ativo = true, criado_em = now() - interval '40 days' where id = v_uid;
    if r.papel = 'garcom' then v_garcons := v_garcons || v_uid; end if;
    if r.papel = 'caixa' then v_caixa := v_uid; end if;
  end loop;

  -- um funcionário esperando liberação (aparece em Equipe)
  v_uid := gen_random_uuid();
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', 'felipe@demo.comanda',
          crypt('demo1234', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}',
          '{"nome":"Felipe Nunes"}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid, v_uid::text,
          jsonb_build_object('sub', v_uid::text, 'email', 'felipe@demo.comanda', 'email_verified', true),
          'email', now(), now(), now());
  insert into perfis (id, nome) values (v_uid, 'Felipe Nunes') on conflict (id) do nothing;
  update perfis set bar_id = v_bar, papel = 'pendente' where id = v_uid;

  -- ---------- mesas ----------
  insert into mesas (bar_id, numero, nome)
  select v_bar, g, case when g between 13 and 16 then 'Varanda' when g between 17 and 18 then 'Mezanino' end
  from generate_series(1, 18) g;
  update mesas set ativa = false where bar_id = v_bar and numero = 18;

  -- ---------- categorias ----------
  insert into categorias (bar_id, nome, ordem) values
    (v_bar, 'Cervejas', 1), (v_bar, 'Drinks', 2), (v_bar, 'Doses', 3),
    (v_bar, 'Sem álcool', 4), (v_bar, 'Petiscos', 5);

  -- ---------- insumos (nome, unidade, mínimo, custo, compra inicial) ----------
  create temp table _ins (nome text, unidade text, minimo numeric, custo numeric, compra numeric) on commit drop;
  insert into _ins values
    ('Heineken long neck 330ml', 'un',  48,  5.20,  1400),
    ('Stella Artois long neck',  'un',  36,  5.50,   700),
    ('Original 600ml',           'un',  24,  7.80,   500),
    ('Chopp Brahma (barril)',    'l',   30, 14.00,   400),
    ('Cachaça Salinas',          'ml', 2000, 0.060, 40000),
    ('Vodka Absolut',            'ml', 2000, 0.110, 30000),
    ('Gin Tanqueray',            'ml', 1500, 0.160, 25000),
    ('Rum Bacardi',              'ml', 1000, 0.080, 12000),
    ('Aperol',                   'ml', 1000, 0.130, 14000),
    ('Espumante Brut',           'ml', 1500, 0.050, 18000),
    ('Whisky Jack Daniel''s',    'ml', 1000, 0.220, 10000),
    ('Tequila José Cuervo',      'ml', 1000, 0.140,  9000),
    ('Água tônica Schweppes',    'un',  24,  3.20,   400),
    ('Limão tahiti',             'un', 100,  0.35,  3000),
    ('Morango',                  'g',  2000, 0.018, 40000),
    ('Maracujá',                 'un',  30,  1.20,   400),
    ('Hortelã',                  'g',   300, 0.080,  4000),
    ('Açúcar',                   'g',  3000, 0.005, 40000),
    ('Refrigerante lata',        'un',  48,  2.60,   900),
    ('Água mineral 500ml',       'un',  48,  1.10,   600),
    ('Água com gás 500ml',       'un',  24,  1.40,   300),
    ('Red Bull 250ml',           'un',  24,  6.50,   250),
    ('Batata congelada',         'g',  5000, 0.018, 90000),
    ('Calabresa',                'g',  3000, 0.035, 50000),
    ('Frango (passarinho)',      'g',  4000, 0.022, 60000),
    ('Cebola',                   'un',  20,  0.60,   300),
    ('Óleo de soja',             'ml', 3000, 0.009, 60000),
    ('Queijo coalho (espeto)',   'un',  30,  2.80,   500);

  insert into insumos (bar_id, nome, unidade, estoque_minimo, criado_em)
  select v_bar, nome, unidade, minimo, now() - interval '40 days' from _ins;

  -- compra inicial (o trigger calcula saldo e custo médio)
  insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, custo_unitario, observacao, usuario_id, criado_em)
  select v_bar, i.id, 'entrada', x.compra, x.custo, 'Compra inicial · Atacadão', v_admin, now() - interval '32 days'
  from insumos i join _ins x on x.nome = i.nome where i.bar_id = v_bar;

  -- ---------- produtos + ficha técnica ----------
  create temp table _prod (cat text, nome text, descr text, preco numeric, peso int, ficha jsonb) on commit drop;
  insert into _prod values
    ('Cervejas', 'Heineken long neck', '330 ml, bem gelada', 14.90, 120, '{"Heineken long neck 330ml":1}'),
    ('Cervejas', 'Stella Artois long neck', '330 ml', 13.90, 55, '{"Stella Artois long neck":1}'),
    ('Cervejas', 'Original 600ml', 'Garrafa para dividir', 18.90, 45, '{"Original 600ml":1}'),
    ('Cervejas', 'Chopp Brahma 300ml', 'Tirado na hora', 11.90, 110, '{"Chopp Brahma (barril)":0.3}'),
    ('Cervejas', 'Balde 5 Heineken', '5 long necks no gelo', 65.00, 18, '{"Heineken long neck 330ml":5}'),
    ('Drinks', 'Caipirinha de limão', 'Cachaça, limão e açúcar', 22.00, 70, '{"Cachaça Salinas":60,"Limão tahiti":2,"Açúcar":20}'),
    ('Drinks', 'Caipirinha de maracujá', 'Cachaça e maracujá fresco', 24.00, 30, '{"Cachaça Salinas":60,"Maracujá":1,"Açúcar":20}'),
    ('Drinks', 'Caipiroska de morango', 'Vodka e morango', 28.00, 45, '{"Vodka Absolut":60,"Morango":100,"Açúcar":20}'),
    ('Drinks', 'Gin tônica', 'Tanqueray, tônica e limão', 34.00, 50, '{"Gin Tanqueray":50,"Água tônica Schweppes":1,"Limão tahiti":0.5}'),
    ('Drinks', 'Mojito', 'Rum, hortelã e limão', 30.00, 25, '{"Rum Bacardi":50,"Limão tahiti":1,"Hortelã":10,"Açúcar":20}'),
    ('Drinks', 'Aperol Spritz', 'Aperol, espumante e laranja', 36.00, 35, '{"Aperol":60,"Espumante Brut":90}'),
    ('Doses', 'Dose Jack Daniel''s', '50 ml', 28.00, 15, '{"Whisky Jack Daniel''s":50}'),
    ('Doses', 'Dose de tequila', '50 ml com limão e sal', 22.00, 20, '{"Tequila José Cuervo":50,"Limão tahiti":0.5}'),
    ('Doses', 'Dose de cachaça', '50 ml', 9.00, 18, '{"Cachaça Salinas":50}'),
    ('Sem álcool', 'Refrigerante lata', 'Coca, Guaraná ou Sprite', 7.00, 45, '{"Refrigerante lata":1}'),
    ('Sem álcool', 'Água mineral', '500 ml', 5.00, 30, '{"Água mineral 500ml":1}'),
    ('Sem álcool', 'Água com gás', '500 ml', 6.00, 12, '{"Água com gás 500ml":1}'),
    ('Sem álcool', 'Red Bull', '250 ml', 16.00, 12, '{"Red Bull 250ml":1}'),
    ('Petiscos', 'Batata frita', 'Porção 400 g', 32.00, 40, '{"Batata congelada":400,"Óleo de soja":50}'),
    ('Petiscos', 'Calabresa acebolada', 'Porção 400 g com pão', 38.00, 28, '{"Calabresa":400,"Cebola":1,"Óleo de soja":20}'),
    ('Petiscos', 'Frango a passarinho', 'Porção 500 g com alho', 42.00, 22, '{"Frango (passarinho)":500,"Óleo de soja":50}'),
    ('Petiscos', 'Espeto de queijo coalho', 'Com melaço', 14.00, 25, '{"Queijo coalho (espeto)":1}');

  insert into produtos (bar_id, categoria_id, nome, descricao, preco, criado_em)
  select v_bar, c.id, p.nome, p.descr, p.preco, now() - interval '40 days'
  from _prod p join categorias c on c.bar_id = v_bar and c.nome = p.cat;

  -- produto inativo (sai do cardápio, aparece na gestão)
  insert into produtos (bar_id, categoria_id, nome, descricao, preco, ativo)
  select v_bar, id, 'Negroni', 'Fora de linha', 38.00, false from categorias where bar_id = v_bar and nome = 'Drinks';

  -- custo informado pelo dono (não é estimado)
  update produtos pr set custo = v.custo
  from (values ('Heineken long neck', 5.20), ('Stella Artois long neck', 5.50), ('Original 600ml', 7.80),
               ('Chopp Brahma 300ml', 4.20), ('Balde 5 Heineken', 26.00), ('Caipirinha de limão', 4.50),
               ('Caipirinha de maracujá', 5.00), ('Caipiroska de morango', 8.50), ('Gin tônica', 11.50),
               ('Mojito', 5.50), ('Aperol Spritz', 12.50), ('Dose Jack Daniel''s', 11.00), ('Dose de tequila', 7.50),
               ('Dose de cachaça', 3.00), ('Refrigerante lata', 2.60), ('Água mineral', 1.10), ('Água com gás', 1.40),
               ('Red Bull', 6.50), ('Batata frita', 8.00), ('Calabresa acebolada', 15.00), ('Frango a passarinho', 12.00),
               ('Espeto de queijo coalho', 2.80)) as v(nome, custo)
  where pr.bar_id = v_bar and pr.nome = v.nome;

  -- fotos ilustrativas dos produtos
  update produtos pr set foto_url = v.url
  from (values
    -- fonte: Wikimedia Commons
    ('Heineken long neck', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/96/Heineken_Bottle.jpg/500px-Heineken_Bottle.jpg'),
    ('Stella Artois long neck', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Stella_Artois_bottle.jpg/500px-Stella_Artois_bottle.jpg'),
    ('Original 600ml', 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/Antarctica_Original_pilsner_in_600_ml_bottles,_S%C3%A3o_Paulo_state.jpg/500px-Antarctica_Original_pilsner_in_600_ml_bottles,_S%C3%A3o_Paulo_state.jpg'),
    ('Chopp Brahma 300ml', 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/Lager.jpg/500px-Lager.jpg'),
    ('Balde 5 Heineken', 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f4/Bucket_of_beer_on_ice.jpg/500px-Bucket_of_beer_on_ice.jpg'),
    ('Caipirinha de limão', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Caipirinha_2007.JPG/500px-Caipirinha_2007.JPG'),
    ('Caipirinha de maracujá', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/Maracuj%C3%A1_Caipiroska.jpg/500px-Maracuj%C3%A1_Caipiroska.jpg'),
    ('Caipiroska de morango', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Caipiroska_Morango_e_Maracuj%C3%A1.jpg/500px-Caipiroska_Morango_e_Maracuj%C3%A1.jpg'),
    ('Gin tônica', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Gin_and_tonic_cocktail_with_wedge_of_lime.jpg/500px-Gin_and_tonic_cocktail_with_wedge_of_lime.jpg'),
    ('Mojito', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/Mojito,_Mazatl%C3%A1n,_30_de_noviembre_de_2022.jpg/500px-Mojito,_Mazatl%C3%A1n,_30_de_noviembre_de_2022.jpg'),
    ('Aperol Spritz', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/06/Aperol_Spritz_-_Santa_Ynez_Kitchen_-_Sarah_Stierch.jpg/500px-Aperol_Spritz_-_Santa_Ynez_Kitchen_-_Sarah_Stierch.jpg'),
    ('Dose Jack Daniel''s', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/46/Jack_daniels_bottle.jpg/500px-Jack_daniels_bottle.jpg'),
    ('Dose de tequila', 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Tequila_shots.jpg/500px-Tequila_shots.jpg'),
    ('Refrigerante lata', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Lata_de_Guaran%C3%A1_Antarctica.jpg/500px-Lata_de_Guaran%C3%A1_Antarctica.jpg'),
    ('Água mineral', 'https://upload.wikimedia.org/wikipedia/commons/0/02/Stilles_Mineralwasser.jpg'),
    ('Água com gás', 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/San_Pellegrino_mineral_water.jpg/500px-San_Pellegrino_mineral_water.jpg'),
    ('Red Bull', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Red_Bull_energy_drinks.jpg/500px-Red_Bull_energy_drinks.jpg'),
    ('Batata frita', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Truffle_oil_french_fries_(33024792848).jpg/500px-Truffle_oil_french_fries_(33024792848).jpg'),
    ('Frango a passarinho', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Frango.%C3%A0.passarinho.2.jpg/500px-Frango.%C3%A0.passarinho.2.jpg'),
    ('Espeto de queijo coalho', 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Queijo_coalho.jpg/500px-Queijo_coalho.jpg'),
    ('Negroni', 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/22/Negroni_on_the_Rocks.jpg/500px-Negroni_on_the_Rocks.jpg')) as v(nome, url)
  where pr.bar_id = v_bar and pr.nome = v.nome and v.url <> '';

  insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
  select v_bar, pr.id, ins.id, (f.value)::numeric
  from _prod p
  join produtos pr on pr.bar_id = v_bar and pr.nome = p.nome
  cross join lateral jsonb_each_text(p.ficha) f
  join insumos ins on ins.bar_id = v_bar and ins.nome = f.key;

  -- tabela de sorteio ponderado
  create temp table _sorteio on commit drop as
  select pr.id, pr.nome, pr.preco,
         coalesce(pr.custo, 0) as custo,
         sum(p.peso) over (order by p.peso desc, pr.nome)::numeric / sum(p.peso) over () as acum
  from _prod p join produtos pr on pr.bar_id = v_bar and pr.nome = p.nome;

  -- ---------- 30 dias de vendas + hoje ----------
  for k in reverse 30..0 loop
    v_dia := v_hoje - k;
    v_n_comandas := round(v_pesos_dia[extract(dow from v_dia)::int + 1] * (0.8 + random() * 0.4));
    if k = 0 then  -- hoje: só o que cabe entre meia-noite (ou 9h atrás) e agora
      v_ini := greatest((v_hoje + time '00:00') at time zone 'America/Sao_Paulo', now() - interval '9 hours');
      v_span := now() - interval '90 minutes' - v_ini;
      v_n_comandas := case when v_span > interval '30 minutes' then 12 else 0 end;
    end if;

    for i in 1..v_n_comandas loop
      -- abre entre 17h e 0h30 (mais gente entre 20h e 23h); hoje: dentro do dia atual
      if k = 0 then
        v_abre := v_ini + random() * 0.6 * v_span;
      else
        v_abre := ((v_dia + time '17:00') + (power(random(), 0.8) * 0.5 + random() * 0.5) * interval '7 hours 30 minutes')
                  at time zone 'America/Sao_Paulo';
      end if;
      v_garcom := v_garcons[1 + floor(power(random(), 1.3) * 3)::int];

      if random() < 0.18 then
        v_mesa := null;
      else
        select id into v_mesa from mesas where bar_id = v_bar and ativa order by random() limit 1;
      end if;

      insert into comandas (bar_id, mesa_id, cliente_nome, garcom_id, status, aberta_em)
      values (v_bar, v_mesa,
              case when v_mesa is null then (array['João','Marina','Pedro','Luiza','Gustavo','Bia','Thiago','Camila','Rodrigo','Fernanda'])[1 + floor(random() * 10)::int] end,
              v_garcom, 'aberta', v_abre)
      returning id into v_comanda;

      v_t := v_abre + interval '3 minutes';
      v_n_ped := 1 + floor(power(random(), 1.4) * 4)::int;
      for j in 1..v_n_ped loop
        insert into pedidos (bar_id, comanda_id, garcom_id, numero, status, criado_em, atualizado_em)
        values (v_bar, v_comanda, v_garcom, 0, 'entregue', v_t, v_t + interval '8 minutes')
        returning id into v_pedido;

        v_n_it := 1 + floor(power(random(), 1.6) * 4)::int;
        for v_qtd in 1..v_n_it loop
          v_r := random();
          select * into v_prod from _sorteio where acum >= v_r order by acum limit 1;
          if v_prod.id is null then select * into v_prod from _sorteio order by acum desc limit 1; end if;
          v_cancel := random() < 0.02;
          insert into itens_pedido (bar_id, pedido_id, comanda_id, produto_id, produto_nome, quantidade,
                                    preco_unitario, custo_unitario, observacao, cancelado, cancelado_em,
                                    cancelado_por, motivo_cancel, criado_em)
          values (v_bar, v_pedido, v_comanda, v_prod.id, v_prod.nome,
                  case when random() < 0.25 then 2 when random() < 0.05 then 3 else 1 end,
                  v_prod.preco, round(v_prod.custo, 4),
                  case when random() < 0.08 then (array['sem gelo','pouco açúcar','bem gelada','sem cebola','capricha'])[1 + floor(random() * 5)::int] end,
                  v_cancel, case when v_cancel then v_t + interval '2 minutes' end,
                  case when v_cancel then v_caixa end,
                  case when v_cancel then 'Cliente desistiu' end, v_t)
          returning id into v_item;

          insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, item_pedido_id, usuario_id, observacao, criado_em)
          select v_bar, ft.insumo_id, 'saida_venda', -(ft.quantidade * ip.quantidade), v_item, v_garcom, 'Venda', v_t
          from ficha_tecnica ft join itens_pedido ip on ip.id = v_item where ft.produto_id = v_prod.id;
          if v_cancel then
            insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, item_pedido_id, usuario_id, observacao, criado_em)
            select v_bar, m.insumo_id, 'estorno', -m.quantidade, v_item, v_caixa, 'Cancelamento: Cliente desistiu', v_t + interval '2 minutes'
            from movimentos_estoque m where m.item_pedido_id = v_item and m.tipo = 'saida_venda';
          end if;
        end loop;
        v_t := v_t + (interval '12 minutes' + random() * interval '35 minutes');
      end loop;

      -- fecha a conta
      v_fecha := v_t + random() * interval '25 minutes';
      if k = 0 and v_fecha > now() - interval '5 minutes' then
        continue; -- ainda aberta
      end if;
      select coalesce(sum(quantidade * preco_unitario), 0) into v_sub
      from itens_pedido where comanda_id = v_comanda and not cancelado;
      if v_sub = 0 then
        update comandas set status = 'cancelada', fechada_em = v_fecha, fechada_por = v_caixa where id = v_comanda;
        update pedidos set status = 'cancelado' where comanda_id = v_comanda;
        continue;
      end if;
      v_taxa := case when random() < 0.85 then round(v_sub * 0.10, 2) else 0 end;
      v_desc := case when random() < 0.06 then round(v_sub * 0.10, 0) else 0 end;
      v_total := v_sub + v_taxa - v_desc;

      v_forma := case when random() < 0.45 then 'pix' when random() < 0.45 then 'credito'
                      when random() < 0.65 then 'debito' else 'dinheiro' end;
      if random() < 0.2 and v_total > 40 then
        v_split := round(v_total * (0.3 + random() * 0.4)::numeric, 2);
        insert into pagamentos (bar_id, comanda_id, forma, valor, usuario_id, criado_em) values
          (v_bar, v_comanda, v_forma, v_split, v_garcom, v_fecha),
          (v_bar, v_comanda, case when v_forma = 'pix' then 'credito' else 'pix' end, v_total - v_split, v_garcom, v_fecha);
      else
        insert into pagamentos (bar_id, comanda_id, forma, valor, usuario_id, criado_em)
        values (v_bar, v_comanda, v_forma, v_total, v_garcom, v_fecha);
      end if;

      update comandas set status = 'fechada', subtotal = v_sub, taxa_servico = v_taxa, desconto = v_desc,
                          total = v_total, fechada_em = v_fecha,
                          fechada_por = case when random() < 0.3 then v_caixa else v_garcom end
      where id = v_comanda;
    end loop;
  end loop;

  -- ---------- agora: mesas ocupadas com pedidos na tela do bar ----------
  for i in 1..9 loop
    select id into v_mesa from mesas m where m.bar_id = v_bar and m.ativa
      and not exists (select 1 from comandas c where c.mesa_id = m.id and c.status = 'aberta')
      order by random() limit 1;
    v_garcom := v_garcons[1 + (i % 3)];
    v_abre := now() - (interval '15 minutes' + random() * interval '100 minutes');
    insert into comandas (bar_id, mesa_id, garcom_id, status, aberta_em)
    values (v_bar, v_mesa, v_garcom, 'aberta', v_abre) returning id into v_comanda;

    v_status := (array['novo','novo','novo','novo','novo','novo','pronto','pronto','entregue'])[i];
    -- pedido antigo já entregue + pedido atual no status da vez
    for j in 1..2 loop
      v_t := case when j = 1 then v_abre + interval '2 minutes'
                  when i = 1 then now() - interval '14 minutes'  -- um atrasado (fica vermelho)
                  else now() - (random() * interval '9 minutes') end;
      insert into pedidos (bar_id, comanda_id, garcom_id, numero, status, observacao, criado_em, atualizado_em)
      values (v_bar, v_comanda, v_garcom, 0, case when j = 1 then 'entregue' else v_status end,
              case when j = 2 and i in (2, 5) then 'Levar junto com a porção' end, v_t, v_t)
      returning id into v_pedido;
      for v_qtd in 1..(1 + floor(random() * 3)::int) loop
        v_r := random();
          select * into v_prod from _sorteio where acum >= v_r order by acum limit 1;
        if v_prod.id is null then select * into v_prod from _sorteio order by acum desc limit 1; end if;
        insert into itens_pedido (bar_id, pedido_id, comanda_id, produto_id, produto_nome, quantidade,
                                  preco_unitario, custo_unitario, observacao, criado_em)
        values (v_bar, v_pedido, v_comanda, v_prod.id, v_prod.nome, 1 + floor(random() * 2)::int,
                v_prod.preco, round(v_prod.custo, 4),
                case when random() < 0.2 then (array['sem gelo','pouco açúcar','bem gelada'])[1 + floor(random() * 3)::int] end, v_t)
        returning id into v_item;
        insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, item_pedido_id, usuario_id, observacao, criado_em)
        select v_bar, ft.insumo_id, 'saida_venda', -(ft.quantidade * ip.quantidade), v_item, v_garcom, 'Venda', v_t
        from ficha_tecnica ft join itens_pedido ip on ip.id = v_item where ft.produto_id = v_prod.id;
      end loop;
    end loop;
  end loop;

  -- numeração do pedido por dia (#1, #2...) como o sistema faz
  update pedidos p set numero = x.n
  from (select id, row_number() over (partition by data_br(criado_em) order by criado_em) as n
        from pedidos where bar_id = v_bar) x
  where p.id = x.id;

  -- ---------- estoque: perdas, reposição e alguns itens em falta ----------
  insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, observacao, usuario_id, criado_em)
  select v_bar, id, 'perda', -q, obs, v_admin, now() - d * interval '1 day'
  from (values ('Heineken long neck 330ml', 6, 'Garrafas quebradas', 12),
               ('Morango', 1500, 'Fruta passou do ponto', 9),
               ('Limão tahiti', 40, 'Estragou', 5)) as v(nome, q, obs, d)
  join insumos i on i.bar_id = v_bar and i.nome = v.nome;

  -- repõe o que ficou baixo (compra de 3 dias atrás), exceto os que queremos mostrar em falta
  insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, custo_unitario, observacao, usuario_id, criado_em)
  select v_bar, i.id, 'entrada', ceil(greatest(i.estoque_minimo * 4 - i.quantidade, i.estoque_minimo * 2)),
         round(x.custo * 1.04, 4), 'Reposição · NF 48213', v_admin, now() - interval '3 days'
  from insumos i join _ins x on x.nome = i.nome
  where i.bar_id = v_bar and i.quantidade < i.estoque_minimo * 2
    and i.nome not in ('Água tônica Schweppes', 'Hortelã', 'Red Bull 250ml');

  -- deixa 3 itens abaixo do mínimo (contagem)
  insert into movimentos_estoque (bar_id, insumo_id, tipo, quantidade, observacao, usuario_id, criado_em)
  select v_bar, i.id, 'ajuste', round(i.estoque_minimo * 0.5) - i.quantidade, 'Contagem semanal', v_admin, now() - interval '1 day'
  from insumos i where i.bar_id = v_bar and i.nome in ('Água tônica Schweppes', 'Hortelã', 'Red Bull 250ml');

  raise notice 'Demo criado: bar %, % comandas, % itens',
    v_bar, (select count(*) from comandas where bar_id = v_bar), (select count(*) from itens_pedido where bar_id = v_bar);
end $$;

-- conferência rápida
select b.nome as bar, b.codigo_convite,
  (select count(*) from comandas c where c.bar_id = b.id and c.status = 'fechada') as comandas_fechadas,
  (select count(*) from comandas c where c.bar_id = b.id and c.status = 'aberta') as comandas_abertas,
  (select to_char(sum(total), 'FM999G999D00') from comandas c where c.bar_id = b.id and c.status = 'fechada') as faturamento_total
from bares b where b.nome = 'Boteco da Esquina';
