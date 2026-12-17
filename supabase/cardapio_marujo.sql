-- Cardápio do Marujo Bar e Adega para o sistema: categorias, produtos (com foto), insumos e ficha técnica.
-- Gerado a partir de web/js/marujo.js (cardápio público do bar). Preço e foto são do cardápio.
-- CUSTO, ESTOQUE MÍNIMO e FICHA TÉCNICA são ESTIMATIVAS: confira e troque na tela de Gestão.
-- Os insumos entram com quantidade 0: lance a primeira compra no Estoque.
--
-- Como usar: troque TROQUE pelo código de convite do bar (tela de Gestão) e rode no SQL Editor do Supabase.
-- Pode rodar de novo: não duplica (pula o que já tem o mesmo nome).

do $$
declare
  v_codigo text := 'TROQUE';
  v_bar uuid;
  v_cat uuid;
  v_prod uuid;
begin
  select id into v_bar from bares where codigo_convite = upper(v_codigo);
  if v_bar is null then raise exception 'Bar com código % não encontrado', v_codigo; end if;

  -- categorias

  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Porções de Buteco') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Porções de Buteco', 1);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Porções do Mar') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Porções do Mar', 2);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Drinks') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Drinks', 3);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Cervejas 600ml') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Cervejas 600ml', 4);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Long neck e prontos') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Long neck e prontos', 5);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Garrafas') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Garrafas', 6);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Doses') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Doses', 7);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Vinhos') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Vinhos', 8);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Sucos e refrigerantes', 9);
  end if;
  if not exists (select 1 from categorias where bar_id = v_bar and nome = 'Sobremesa') then
    insert into categorias (bar_id, nome, ordem) values (v_bar, 'Sobremesa', 10);
  end if;

  -- insumos (nome, unidade, mínimo, custo estimado)
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Contra filé', 'g', 4000, 0.065 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Contra filé');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Calabresa', 'g', 3000, 0.035 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Calabresa');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Carne seca desfiada', 'g', 2000, 0.09 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Carne seca desfiada');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Frango desfiado', 'g', 2000, 0.03 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Frango desfiado');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Tilápia (filé)', 'g', 3000, 0.055 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Tilápia (filé)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Hambúrguer mini', 'un', 30, 2.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Hambúrguer mini');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Pão mini', 'un', 30, 0.9 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Pão mini');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Bolinho de carne seca (congelado)', 'un', 48, 2.8 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Bolinho de carne seca (congelado)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Coxinha do Pirata (congelada)', 'un', 15, 16 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Coxinha do Pirata (congelada)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Mini pastel (congelado)', 'un', 64, 1.6 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Mini pastel (congelado)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Coxinha de frango (congelada)', 'un', 72, 0.9 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Coxinha de frango (congelada)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Coxinha de camarão (congelada)', 'un', 48, 2.3 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Coxinha de camarão (congelada)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Bolinho de bacalhau (congelado)', 'un', 48, 2.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Bolinho de bacalhau (congelado)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Dadinho de tapioca (congelado)', 'g', 2000, 0.04 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Dadinho de tapioca (congelado)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Torresmo pré-frito', 'g', 2000, 0.04 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Torresmo pré-frito');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Batata palito congelada', 'g', 8000, 0.018 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Batata palito congelada');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Mandioca congelada', 'g', 5000, 0.012 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Mandioca congelada');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Mussarela', 'g', 3000, 0.045 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Mussarela');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Bacon', 'g', 1500, 0.05 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Bacon');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Parmesão ralado', 'g', 500, 0.08 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Parmesão ralado');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Cebola', 'un', 20, 0.6 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Cebola');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Óleo de soja', 'ml', 5000, 0.009 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Óleo de soja');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Mini churros (congelado)', 'un', 48, 1.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Mini churros (congelado)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Doce de leite', 'g', 1000, 0.025 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Doce de leite');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Gin Beefeater', 'ml', 2000, 0.12 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Gin Beefeater');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vodka Absolut Vanilla', 'ml', 1000, 0.11 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vodka Absolut Vanilla');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Campari', 'ml', 1000, 0.07 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Campari');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vermouth rosso', 'ml', 1000, 0.06 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vermouth rosso');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Aperol', 'ml', 1500, 0.09 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Aperol');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Espumante brut', 'ml', 1500, 0.045 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Espumante brut');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Saquê', 'ml', 1000, 0.04 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Saquê');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Limão tahiti', 'un', 100, 0.35 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Limão tahiti');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Limão siciliano', 'un', 30, 1 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Limão siciliano');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Maracujá', 'un', 30, 1.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Maracujá');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Laranja', 'un', 40, 0.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Laranja');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Frutas vermelhas', 'g', 1500, 0.04 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Frutas vermelhas');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Polpa de fruta', 'g', 2000, 0.02 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Polpa de fruta');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Manjericão', 'g', 200, 0.1 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Manjericão');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Açúcar', 'g', 3000, 0.005 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Açúcar');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Xarope de gengibre', 'ml', 700, 0.03 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Xarope de gengibre');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Soda limonada lata', 'un', 24, 3 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Soda limonada lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Suco de laranja (caixa 1 L)', 'ml', 6000, 0.008 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Suco de laranja (caixa 1 L)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Heineken 600 ml', 'un', 48, 9.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Heineken 600 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Original 600 ml', 'un', 36, 8.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Original 600 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Spaten 600 ml', 'un', 24, 8.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Spaten 600 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Stella 600 ml', 'un', 24, 8.4 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Stella 600 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Chopp Heineken (barril)', 'l', 30, 15 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Chopp Heineken (barril)');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Red Bull lata 269ml', 'un', 24, 7.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Red Bull lata 269ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Monster lata 269ml', 'un', 24, 7 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Monster lata 269ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Xeque Mate lata', 'un', 24, 7.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Xeque Mate lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Xeque Mate sabor lata', 'un', 24, 8 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Xeque Mate sabor lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Smirnoff Ice 275 ml', 'un', 24, 5.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Smirnoff Ice 275 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Skol Beats 269 ml', 'un', 24, 5.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Skol Beats 269 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Heineken long neck 330 ml', 'un', 48, 5.8 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Heineken long neck 330 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Heineken 0.0 long neck', 'un', 24, 5.8 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Heineken 0.0 long neck');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Corona long neck 330 ml', 'un', 36, 6 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Corona long neck 330 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vinho Cousiño Macul Merlot', 'un', 3, 52 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vinho Cousiño Macul Merlot');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vinho Viento del Mar Malbec', 'un', 3, 50 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vinho Viento del Mar Malbec');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vinho Viento Sweet Cabernet', 'un', 4, 24 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vinho Viento Sweet Cabernet');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vinho Viento Sweet Moscato', 'un', 4, 24 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vinho Viento Sweet Moscato');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Água mineral 500 ml', 'un', 48, 1.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Água mineral 500 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Água com gás 500 ml', 'un', 24, 1.5 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Água com gás 500 ml');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Coca-Cola lata', 'un', 48, 3.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Coca-Cola lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Coca-Cola Zero lata', 'un', 24, 3.2 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Coca-Cola Zero lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Fanta Laranja lata', 'un', 24, 3 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Fanta Laranja lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Fanta Uva lata', 'un', 24, 3 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Fanta Uva lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Sprite lata', 'un', 24, 3 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Sprite lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Guaraná lata', 'un', 36, 2.9 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Guaraná lata');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Whisky Old Par', 'ml', 1500, 0.138 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Whisky Old Par');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Jack Daniel''s Apple', 'ml', 1500, 0.108 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Jack Daniel''s Apple');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Jack Daniel''s Nº 7', 'ml', 1500, 0.098 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Jack Daniel''s Nº 7');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Jack Daniel''s Honey', 'ml', 1500, 0.104 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Jack Daniel''s Honey');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Whisky Chivas 12', 'ml', 1500, 0.104 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Whisky Chivas 12');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Johnnie Walker Black', 'ml', 1500, 0.104 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Johnnie Walker Black');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vodka Belvedere', 'ml', 1500, 0.108 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vodka Belvedere');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vodka Cîroc', 'ml', 1500, 0.108 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vodka Cîroc');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Gin Tanqueray', 'ml', 1500, 0.092 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Gin Tanqueray');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Jägermeister', 'ml', 1500, 0.096 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Jägermeister');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Whisky Ballantine''s', 'ml', 1500, 0.08 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Whisky Ballantine''s');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Tequila José Cuervo Ouro', 'ml', 1500, 0.076 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Tequila José Cuervo Ouro');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vodka Absolut', 'ml', 1500, 0.072 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vodka Absolut');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Johnnie Walker Red', 'ml', 1500, 0.06 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Johnnie Walker Red');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Whisky White Horse', 'ml', 1500, 0.054 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Whisky White Horse');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Whisky Passport', 'ml', 1500, 0.042 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Whisky Passport');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Vodka Smirnoff', 'ml', 1500, 0.032 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Vodka Smirnoff');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Cachaça Salinas Amburana', 'ml', 1500, 0.112 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Cachaça Salinas Amburana');
  insert into insumos (bar_id, nome, unidade, estoque_minimo, custo_unitario)
    select v_bar, 'Gin Rocks', 'ml', 1500, 0.02 where not exists (select 1 from insumos where bar_id = v_bar and nome = 'Gin Rocks');

  -- produtos + ficha técnica
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Tábua Contra Filé - Fritas cortesia') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Tábua Contra Filé - Fritas cortesia', 'Tábua de contra filé. Fritas de cortesia. Acompanha cebola, vinagrete, farofa e pão francês.', 82, 32.54, 'img/marujo/tabua-contra-file-fritas-cortesia.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Contra filé', 400), ('Batata palito congelada', 300), ('Cebola', 1), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Bolinho de Carne seca com Mussarela') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Bolinho de Carne seca com Mussarela', '8 bolinhos de carne seca tamanho família recheados com mussarela. Acompanha maionese artesanal de alho.', 64, 22.94, 'img/marujo/bolinho-de-carne-seca-com-mussarela.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Bolinho de carne seca (congelado)', 8), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Coxinha do Pirata') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Coxinha do Pirata', 'Coxinha de churrasco muito bem temperada e crocante! É de dar água na boca! 10 unidades, acompanha maionese de alho artesanal.', 52, 16.54, 'img/marujo/coxinha-do-pirata.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Coxinha do Pirata (congelada)', 1), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Mini pastéis') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Mini pastéis', '8 unidades de pastéis tamanho médio (12x12) de carne, queijo e shimeji. Podendo escolher dois sabores na porção. ex: 4 carne / 4 queijo. Acompanha Vinagrete. Opção de dois sabores por porção.', 50, 13.34, 'img/marujo/mini-pasteis.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Mini pastel (congelado)', 8), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Tábua de calabresa com fritas') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Tábua de calabresa com fritas', 'Tábua de calabresa frita com batata frita. Acompanha vinagrete, torradas e farofa temperada.', 48, 20.54, 'img/marujo/tabua-de-calabresa-com-fritas.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Calabresa', 400), ('Batata palito congelada', 300), ('Cebola', 1), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Batata frita Mussarela e bacon') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Batata frita Mussarela e bacon', 'Porção de batata frita palito com queijo mussarela derretido e bacon picadinho. Acompanha maionese de alho artesanal.', 42, 19.49, 'img/marujo/batata-frita-mussarela-e-bacon.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Batata palito congelada', 400), ('Mussarela', 150), ('Bacon', 100), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Batata frita tradicional') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Batata frita tradicional', 'Batata frita palito tradicional.', 36, 7.74, 'img/marujo/batata-frita-tradicional.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Batata palito congelada', 400), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dadinho de tapioca com provolone') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dadinho de tapioca com provolone', 'Dadinho de tapioca com provolone, crocante por fora e macio por dentro! Acompanha geléia de pimenta. 14 unidades.', 42.9, 16.54, 'img/marujo/dadinho-de-tapioca-com-provolone.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Dadinho de tapioca (congelado)', 400), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Coxinha - Frango') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Coxinha - Frango', '12 coxinhas de frango empanadas com farinha Panko. Acompanha maionese artesanal de alho.', 42, 11.34, 'img/marujo/coxinha-frango.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Coxinha de frango (congelada)', 12), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Torresmo') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Torresmo', 'Porção generosa de torresmos crocantes e saborosos! Acompanha limão para deixar tudo ainda melhor!', 40, 16.54, 'img/marujo/torresmo.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Torresmo pré-frito', 400), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Mandioca frita') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Mandioca frita', 'Porção de mandioca frita com queijo parmesão ralado. Acompanha maionese de alho.', 38, 8.94, 'img/marujo/mandioca-frita.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Mandioca congelada', 500), ('Parmesão ralado', 30), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Marujo Burger') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Marujo Burger', '3 suculentos mini hambúrgueres feitos com carne bovina que desmancham na boca! Um clássico dividido em 3, com burgers de 70g somando 210g de carne, recheando um pão macio, queijo mussarela, alface e tomate. Acompanha Maionese da casa.', 36.9, 12.9, 'img/marujo/marujo-burger.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Hambúrguer mini', 3), ('Pão mini', 3), ('Mussarela', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Escondidinho de carne seca') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Escondidinho de carne seca', 'Escondidinho de carne seca desfiada com massa de mandioca cremosa e catupiry original. Porção de 310g. Apenas porção individual.', 36, 26.1, 'img/marujo/escondidinho-de-carne-seca.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Carne seca desfiada', 200), ('Mandioca congelada', 300), ('Mussarela', 100)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Escondidinho de frango') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções de Buteco' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Escondidinho de frango', 'Escondidinho de frango desfiado com massa de mandioca cremosa e catupiry original. Porção de 310g. Apenas porção individual.', 36, 14.1, 'img/marujo/escondidinho-de-frango.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Frango desfiado', 200), ('Mandioca congelada', 300), ('Mussarela', 100)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Porção de Tilápia') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções do Mar' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Porção de Tilápia', 'Tilápia empanada, crocante e macia. Acompanha maionese artesanal de alho. Porção de aproximadamente 450g.', 76, 28.22, 'img/marujo/porcao-de-tilapia.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Tilápia (filé)', 500), ('Óleo de soja', 80)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Bolinho de Bacalhau') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções do Mar' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Bolinho de Bacalhau', '12 bolinhos de bacalhau fritos com um toque de limão. Acompanha maionese artesanal de alho.', 75, 26.94, 'img/marujo/bolinho-de-bacalhau.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Bolinho de bacalhau (congelado)', 12), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Coxinha de camarão') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Porções do Mar' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Coxinha de camarão', '12 Coxinhas recheadas com camarão e catupiry original, empanadas com farinha Panko. Acompanha maionese artesanal de alho.', 74, 28.14, 'img/marujo/coxinha-de-camarao.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Coxinha de camarão (congelada)', 12), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jagerbomb') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jagerbomb', 'Drink de Jägermeister, Redbull e gelo.', 40, 12, 'img/marujo/jagerbomb.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jägermeister', 50), ('Red Bull lata 269ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Gin de Frutas - Beefeter') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Gin de Frutas - Beefeter', 'Sabores: limão, kiwi, morango, maracujá ou uva. Gin Tanqueray.', 40, 8.9, 'img/marujo/gin-de-frutas-beefeter.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Beefeater', 60), ('Polpa de fruta', 80), ('Açúcar', 20)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Gin Melão e Maracujá') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Gin Melão e Maracujá', 'Gin Beefeter.', 40, 9.4, 'img/marujo/gin-melao-e-maracuja.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Beefeater', 60), ('Maracujá', 1), ('Polpa de fruta', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Maracujack') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Maracujack', 'Jack Daniel''s, maracujá, suco de limão, soda.', 38, 9.45, 'img/marujo/maracujack.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Nº 7', 50), ('Maracujá', 1), ('Limão tahiti', 1), ('Soda limonada lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jack Passion') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jack Passion', 'Jack Daniel''s Honey, suco de limão siciliano, suco de maracujá, mel.', 38, 7.48, 'img/marujo/jack-passion.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Honey', 50), ('Limão siciliano', 1), ('Maracujá', 1), ('Açúcar', 15)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Vodkilla') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Vodkilla', 'Vodka Absolut Vanilla, Gin Beefeter, suco de limão, xarope de maçã verde, maçã verde.', 38, 7.6, 'img/marujo/vodkilla.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Absolut Vanilla', 40), ('Gin Beefeater', 20), ('Limão tahiti', 1), ('Xarope de gengibre', 15)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jack Honey Lemonade') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jack Honey Lemonade', 'Jack Daniel''s Honey, suco de limão siciliano, soda.', 38, 9.2, null, true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Honey', 50), ('Limão siciliano', 1), ('Soda limonada lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Capitão Gancho') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Capitão Gancho', 'Vodka Baunilha, frutas vermelhas, suco de limão e soda.', 36, 11.25, 'img/marujo/capitao-gancho.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Absolut Vanilla', 50), ('Frutas vermelhas', 60), ('Limão tahiti', 1), ('Soda limonada lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Pérola Negra') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Pérola Negra', 'Whisky Chivas, suco de limão, suco de maracujá, xarope de gengibre, hortelã.', 36, 7.35, 'img/marujo/perola-negra.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Chivas 12', 50), ('Limão tahiti', 1), ('Maracujá', 1), ('Xarope de gengibre', 20)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Gin Manji') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Gin Manji', 'Gin Beefeter, suco de limão, Aperol e manjericão. Gin Rocks.', 36, 8.65, 'img/marujo/gin-manji.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Beefeater', 50), ('Limão tahiti', 1), ('Aperol', 20), ('Manjericão', 5)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Negroni') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Negroni', 'Campari, Vermouth, Gin Beefeter. Meia lua de laranja.', 35, 7.75, 'img/marujo/negroni.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Campari', 30), ('Vermouth rosso', 30), ('Gin Beefeater', 30), ('Laranja', 0.5)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Caipirinha: Vodka/Cachaça/Saquê') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Caipirinha: Vodka/Cachaça/Saquê', 'Sabores: limão, kiwi, morango, maracujá ou uva.', 35, 2.75, 'img/marujo/caipirinha-vodkacachacasaque.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Smirnoff', 60), ('Limão tahiti', 2), ('Açúcar', 25)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Aperol Spritz') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Aperol Spritz', 'Aperol, espumante brut e gelo.', 34, 9.45, 'img/marujo/aperol-spritz.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Aperol', 60), ('Espumante brut', 90)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'HEXA') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'HEXA', 'Drink feito com Vodka Smirnoff, suco de laranja e xarope de fruta.', 25, 3.01, 'img/marujo/hexa.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Smirnoff', 50), ('Suco de laranja (caixa 1 L)', 120), ('Xarope de gengibre', 15)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Campari com laranja') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Drinks' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Campari com laranja', 'Campari com rodela de laranja.', 24, 4.7, 'img/marujo/campari-com-laranja.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Campari', 60), ('Laranja', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Heineken 600 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Cervejas 600ml' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Heineken 600 ml', '', 23.9, 9.5, 'img/marujo/heineken-600-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Heineken 600 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Original 600 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Cervejas 600ml' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Original 600 ml', '', 22.9, 8.2, 'img/marujo/original-600-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Original 600 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Spaten 600 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Cervejas 600ml' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Spaten 600 ml', '', 22.9, 8.2, 'img/marujo/spaten-600-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Spaten 600 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Stella 600 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Cervejas 600ml' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Stella 600 ml', '', 22.9, 8.4, 'img/marujo/stella-600-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Stella 600 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Chopp Heineken 350 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Cervejas 600ml' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Chopp Heineken 350 ml', '', 16.5, 5.25, 'img/marujo/chopp-heineken-350-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Chopp Heineken (barril)', 0.35)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Redbull lata 269ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Redbull lata 269ml', 'Consultar sabores.', 18.5, 7.2, 'img/marujo/redbull-lata-269ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Red Bull lata 269ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Monster lata 269ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Monster lata 269ml', 'Consultar sabores.', 18.5, 7, 'img/marujo/monster-lata-269ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Monster lata 269ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Xeque Mate copão tradicional') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Xeque Mate copão tradicional', 'Bebida Xeque Mate Lata. Servida com muito gelo, rodelas de limão ou laranja e hortelã.', 22, 7.85, 'img/marujo/xeque-mate-copao-tradicional.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Xeque Mate lata', 1), ('Limão tahiti', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Xeque Mate copão sabor') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Xeque Mate copão sabor', 'Xeque Mate de Maracujá ou Melancia 355 ml, servido com gelo, hortelã e rodela de laranja ou limão.', 24, 8.35, 'img/marujo/xeque-mate-copao-sabor.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Xeque Mate sabor lata', 1), ('Limão tahiti', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Smirnoff Ice 275 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Smirnoff Ice 275 ml', '', 16.5, 5.5, 'img/marujo/smirnoff-ice-275-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Smirnoff Ice 275 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Skol Beats Senses 269 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Skol Beats Senses 269 ml', '', 16.5, 5.5, 'img/marujo/skol-beats-senses-269-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Skol Beats 269 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Heineken Long Neck 330 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Heineken Long Neck 330 ml', '', 16, 5.8, 'img/marujo/heineken-long-neck-330-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Heineken long neck 330 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Heineken Long sem álcool 330 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Heineken Long sem álcool 330 ml', '', 16, 5.8, 'img/marujo/heineken-long-sem-alcool-330-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Heineken 0.0 long neck', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Corona Long Neck 330 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Long neck e prontos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Corona Long Neck 330 ml', '', 16, 6, 'img/marujo/corona-long-neck-330-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Corona long neck 330 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Old Par (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Old Par (garrafa)', 'Whisky 12 anos.', 345, 138, 'img/marujo/old-par.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Old Par', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Old Par') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Old Par', '50 ml · Whisky 12 anos.', 30, 6.9, 'img/marujo/old-par.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Old Par', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jack Daniel''s Apple (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jack Daniel''s Apple (garrafa)', 'Whisky.', 270, 108, 'img/marujo/jack-daniels-apple.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Apple', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Jack Daniel''s Apple') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Jack Daniel''s Apple', '50 ml · Whisky.', 34, 5.4, 'img/marujo/jack-daniels-apple.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Apple', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jack Daniel''s N⁰ 7 (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jack Daniel''s N⁰ 7 (garrafa)', 'Garrafa fechada, servida na mesa.', 245, 98, 'img/marujo/jack-daniels-n0-7.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Nº 7', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Jack Daniel''s N⁰ 7') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Jack Daniel''s N⁰ 7', '50 ml', 34, 4.9, 'img/marujo/jack-daniels-n0-7.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Nº 7', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jack Daniel''s Honey (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jack Daniel''s Honey (garrafa)', 'Garrafa fechada, servida na mesa.', 260, 104, 'img/marujo/jack-daniels-honey.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Honey', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Jack Daniel''s Honey') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Jack Daniel''s Honey', '50 ml', 34, 5.2, 'img/marujo/jack-daniels-honey.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jack Daniel''s Honey', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Chivas (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Chivas (garrafa)', 'Whisky 12 anos.', 260, 104, 'img/marujo/chivas.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Chivas 12', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Chivas') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Chivas', '50 ml · Whisky 12 anos.', 32, 5.2, 'img/marujo/chivas.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Chivas 12', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Johnnie Walker Black Label (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Johnnie Walker Black Label (garrafa)', 'Whisky 12 anos.', 260, 104, 'img/marujo/johnnie-walker-black-label.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Johnnie Walker Black', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Johnnie Walker Black Label') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Johnnie Walker Black Label', '50 ml · Whisky 12 anos.', 28, 5.2, 'img/marujo/johnnie-walker-black-label.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Johnnie Walker Black', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Vodka Belvedere (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Vodka Belvedere (garrafa)', 'Garrafa fechada, servida na mesa.', 270, 108, 'img/marujo/vodka-belvedere.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Belvedere', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Vodka Belvedere') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Vodka Belvedere', '50 ml', 26, 5.4, 'img/marujo/vodka-belvedere.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Belvedere', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Vodka Ciroc Tradicional ou Redberry (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Vodka Ciroc Tradicional ou Redberry (garrafa)', 'Garrafa fechada, servida na mesa.', 270, 108, 'img/marujo/vodka-ciroc-tradicional-ou-redberry.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Cîroc', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Vodka Ciroc Tradicional ou Redberry') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Vodka Ciroc Tradicional ou Redberry', '50 ml', 26, 5.4, 'img/marujo/vodka-ciroc-tradicional-ou-redberry.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Cîroc', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Gin Tanqueray (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Gin Tanqueray (garrafa)', 'Garrafa fechada, servida na mesa.', 230, 92, 'img/marujo/gin-tanqueray.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Tanqueray', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Gin Tanqueray') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Gin Tanqueray', '50 ml', 28, 4.6, 'img/marujo/gin-tanqueray.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Tanqueray', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jägermeister (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jägermeister (garrafa)', 'Garrafa fechada, servida na mesa.', 240, 96, 'img/marujo/jagermeister.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jägermeister', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Jägermeister') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Jägermeister', '50 ml', 30, 4.8, 'img/marujo/jagermeister.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Jägermeister', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Ballantine''s (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Ballantine''s (garrafa)', 'Whisky 12 anos.', 200, 80, 'img/marujo/ballantines.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Ballantine''s', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Ballantine''s') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Ballantine''s', '50 ml · Whisky 12 anos.', 28, 4, 'img/marujo/ballantines.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Ballantine''s', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Tequila José Cuervo Ouro (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Tequila José Cuervo Ouro (garrafa)', 'Tequila Ouro.', 190, 76, 'img/marujo/tequila-jose-cuervo-ouro.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Tequila José Cuervo Ouro', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Tequila José Cuervo Ouro') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Tequila José Cuervo Ouro', '50 ml · Tequila Ouro.', 25, 3.8, 'img/marujo/tequila-jose-cuervo-ouro.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Tequila José Cuervo Ouro', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Vodka Absolut (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Vodka Absolut (garrafa)', 'Vodka Absolut tradicional.', 180, 72, 'img/marujo/vodka-absolut.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Absolut', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Vodka Absolut') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Vodka Absolut', '50 ml · Vodka Absolut tradicional.', 22, 3.6, 'img/marujo/vodka-absolut.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Absolut', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Johnnie Walker Red Label (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Johnnie Walker Red Label (garrafa)', 'Whisky 8 anos.', 150, 60, 'img/marujo/johnnie-walker-red-label.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Johnnie Walker Red', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Johnnie Walker Red Label') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Johnnie Walker Red Label', '50 ml · Whisky 8 anos.', 20, 3, 'img/marujo/johnnie-walker-red-label.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Johnnie Walker Red', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'White Horse (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'White Horse (garrafa)', 'Whisky 8 anos.', 135, 54, 'img/marujo/white-horse.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky White Horse', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose White Horse') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose White Horse', '50 ml · Whisky 8 anos.', 17, 2.7, 'img/marujo/white-horse.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky White Horse', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Passport (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Passport (garrafa)', 'Whisky 8 anos.', 105, 42, 'img/marujo/passport.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Passport', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Passport') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Passport', '50 ml · Whisky 8 anos.', 16, 2.1, 'img/marujo/passport.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Whisky Passport', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Vodka Smirnoff 998 ml (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Vodka Smirnoff 998 ml (garrafa)', 'Garrafa fechada, servida na mesa.', 80, 32, 'img/marujo/vodka-smirnoff-998-ml.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Smirnoff', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Vodka Smirnoff 998 ml') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Vodka Smirnoff 998 ml', '50 ml', 14, 1.6, 'img/marujo/vodka-smirnoff-998-ml.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vodka Smirnoff', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Cachaça Salinas Amburana') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Cachaça Salinas Amburana', '50 ml', 14, 5.6, 'img/marujo/cachaca-salinas-amburana.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Cachaça Salinas Amburana', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Gin Rocks (garrafa)') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Garrafas' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Gin Rocks (garrafa)', 'Garrafa fechada, servida na mesa.', 50, 20, 'img/marujo/gin-rocks.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Rocks', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Dose Gin Rocks') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Doses' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Dose Gin Rocks', '50 ml', 12, 1, 'img/marujo/gin-rocks.jpg', true)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Gin Rocks', 50)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Cousiño Macul - Merlot') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Vinhos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Cousiño Macul - Merlot', 'O Cousino Macul Merlot é um vinho tinto seco chileno, elaborado a partir da variedade de uva Merlot. Este vinho apresenta um aroma intenso com notas de frutas vermelhas maduras, como ameixas e cerejas, e toques de especiarias e baunilha. No paladar, oferece uma experiência suave e equilibrada, com taninos macios e uma longa persistência.', 125, 52, 'img/marujo/cousino-macul-merlot.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vinho Cousiño Macul Merlot', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Viento Del Mar - Malbec') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Vinhos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Viento Del Mar - Malbec', 'O Vinho Viento del Mar Malbec é um vinho tinto seco suave chileno produzido na região do Valle Central, conhecida pela qualidade de seus vinhos.', 125, 50, 'img/marujo/viento-del-mar-malbec.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vinho Viento del Mar Malbec', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Viento Del Mar Sweet - Cabernet') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Vinhos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Viento Del Mar Sweet - Cabernet', 'O Vinho Viento del Mar Sweet Cabernet Sauvignon é um vinho tinto chileno suave e frutado, ideal para quem aprecia sabores adocicados. Produzido a partir de uvas Cabernet Sauvignon.', 60, 24, 'img/marujo/viento-del-mar-sweet-cabernet.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vinho Viento Sweet Cabernet', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Viento Del Mar Sweet - Moscato') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Vinhos' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Viento Del Mar Sweet - Moscato', 'Viento Del Mar é um vinho delicado e cativante. Produzido no Vale Central do Chile, entre a Cordilheira dos Andes e a Cordilheira da Costa.', 60, 24, 'img/marujo/viento-del-mar-sweet-moscato.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Vinho Viento Sweet Moscato', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Jarra - Suco de Laranja') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Jarra - Suco de Laranja', 'Jarra de suco de laranja não natural. 1 litro.', 32, 8, 'img/marujo/jarra-suco-de-laranja.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Suco de laranja (caixa 1 L)', 1000)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Suco Natural - Laranja') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Suco Natural - Laranja', 'Suco de laranja sem açúcar.', 14, 2, 'img/marujo/suco-natural-laranja.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Laranja', 4)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Sucos diversos - Polpa') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Sucos diversos - Polpa', 'Conferir sabores de polpas disponíveis no dia.', 14, 2.1, 'img/marujo/sucos-diversos-polpa.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Polpa de fruta', 100), ('Açúcar', 20)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Água garrafa') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Água garrafa', 'Garrafa de água mineral. 500 ml.', 6.5, 1.2, 'img/marujo/agua-garrafa.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Água mineral 500 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Água garrafa com gás') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Água garrafa com gás', 'Garrafa de água com gás. 500 ml.', 7, 1.5, 'img/marujo/agua-garrafa-com-gas.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Água com gás 500 ml', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Coca-Cola lata') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Coca-Cola lata', 'Coca-cola em lata de 350 ml.', 8.5, 3.2, 'img/marujo/coca-cola-lata.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Coca-Cola lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Coca Cola zero lata') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Coca Cola zero lata', 'Coca-cola Zero em lata de 350 ml.', 8.5, 3.2, 'img/marujo/coca-cola-zero-lata.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Coca-Cola Zero lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Fanta Laranja lata') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Fanta Laranja lata', 'Fanta laranja em lata de 350 ml.', 8.5, 3, 'img/marujo/fanta-laranja-lata.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Fanta Laranja lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Fanta Uva') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Fanta Uva', 'Fanta Uva em lata de 350 ml.', 8.5, 3, 'img/marujo/fanta-uva.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Fanta Uva lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Sprite lata') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Sprite lata', 'Sprite em lata de 350 ml.', 8.5, 3, 'img/marujo/sprite-lata.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Sprite lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Guaraná') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sucos e refrigerantes' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Guaraná', '', 8.5, 2.9, 'img/marujo/guarana.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Guaraná lata', 1)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
  if not exists (select 1 from produtos where bar_id = v_bar and nome = 'Porção de Mini Churros') then
    select id into v_cat from categorias where bar_id = v_bar and nome = 'Sobremesa' limit 1;
    insert into produtos (bar_id, categoria_id, nome, descricao, preco, custo, foto_url, vai_pro_bar)
      values (v_bar, v_cat, 'Porção de Mini Churros', '8 unidades de mini churros recheados com doce de leite, cobertos com açúcar e canela em pó. Acompanha doce de leite a parte.', 24, 12.14, 'img/marujo/porcao-de-mini-churros.jpg', false)
      returning id into v_prod;
    insert into ficha_tecnica (bar_id, produto_id, insumo_id, quantidade)
      select v_bar, v_prod, i.id, f.q from (values ('Mini churros (congelado)', 8), ('Doce de leite', 80), ('Óleo de soja', 60)) f(nome, q)
      join insumos i on i.bar_id = v_bar and i.nome = f.nome;
  end if;
end $$;
