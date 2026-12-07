-- Coloca as fotos (web/img/produtos) nos produtos pelo nome.
-- Vale para qualquer bar. Não troca foto que você já colocou.
-- Rode no SQL Editor do Supabase.

update produtos pr set foto_url = v.url
from (values
    ('Heineken long neck', 'img/produtos/heineken.jpg'),
    ('Stella Artois long neck', 'img/produtos/stella.jpg'),
    ('Original 600ml', 'img/produtos/original-600.jpg'),
    ('Chopp Brahma 300ml', 'img/produtos/chopp.jpg'),
    ('Balde 5 Heineken', 'img/produtos/balde-heineken.jpg'),
    ('Caipirinha de limão', 'img/produtos/caipirinha-limao.jpg'),
    ('Caipirinha de maracujá', 'img/produtos/caipirinha-maracuja.jpg'),
    ('Caipiroska de morango', 'img/produtos/caipiroska-morango.jpg'),
    ('Gin tônica', 'img/produtos/gin-tonica.jpg'),
    ('Mojito', 'img/produtos/mojito.jpg'),
    ('Aperol Spritz', 'img/produtos/aperol.jpg'),
    ('Dose Jack Daniel''s', 'img/produtos/jack.jpg'),
    ('Dose de tequila', 'img/produtos/tequila.jpg'),
    ('Dose de cachaça', 'img/produtos/cachaca.jpg'),
    ('Refrigerante lata', 'img/produtos/refri-lata.jpg'),
    ('Água mineral', 'img/produtos/agua.jpg'),
    ('Água com gás', 'img/produtos/agua-gas.jpg'),
    ('Red Bull', 'img/produtos/redbull.jpg'),
    ('Batata frita', 'img/produtos/batata.jpg'),
    ('Calabresa acebolada', 'img/produtos/calabresa.jpg'),
    ('Frango a passarinho', 'img/produtos/frango-passarinho.jpg'),
    ('Espeto de queijo coalho', 'img/produtos/queijo-coalho.jpg'),
    ('Negroni', 'img/produtos/negroni.jpg')) as v(nome, url)
where lower(pr.nome) = lower(v.nome)
  and (pr.foto_url is null or pr.foto_url = '' or pr.foto_url like 'https://upload.wikimedia.org/%');
