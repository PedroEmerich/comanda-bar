// Catálogo do sistema montado a partir do cardápio do Marujo (js/marujo.js).
// Preço e foto vêm do cardápio. Custo, ficha técnica e insumos são ESTIMATIVAS para a demonstração:
// o dono troca pelos valores reais na tela de Gestão.
import { MARUJO } from '../../js/marujo.js';

// categorias do sistema, na ordem do cardápio (garrafa e dose viram duas categorias)
export const CATEGORIAS = ['Porções de Buteco', 'Porções do Mar', 'Drinks', 'Cervejas 600ml', 'Long neck e prontos',
  'Garrafas', 'Doses', 'Vinhos', 'Sucos e refrigerantes', 'Sobremesa'];
const CAT_SISTEMA = { buteco: 'Porções de Buteco', mar: 'Porções do Mar', drinks: 'Drinks', cervejas: 'Cervejas 600ml',
  'long-neck': 'Long neck e prontos', garrafas: 'Garrafas', vinhos: 'Vinhos', 'sem-alcool': 'Sucos e refrigerantes', sobremesa: 'Sobremesa' };

// destilados: nome do insumo (ml) e custo por ml (garrafa de 1 litro ≈ 40% do preço de venda da garrafa)
const DESTILADO = {
  'old-par': 'Whisky Old Par', 'jack-daniels-apple': "Jack Daniel's Apple", 'jack-daniels-n0-7': "Jack Daniel's Nº 7",
  'jack-daniels-honey': "Jack Daniel's Honey", chivas: 'Whisky Chivas 12', 'johnnie-walker-black-label': 'Johnnie Walker Black',
  'vodka-belvedere': 'Vodka Belvedere', 'vodka-ciroc-tradicional-ou-redberry': 'Vodka Cîroc', 'gin-tanqueray': 'Gin Tanqueray',
  jagermeister: 'Jägermeister', ballantines: "Whisky Ballantine's", 'tequila-jose-cuervo-ouro': 'Tequila José Cuervo Ouro',
  'vodka-absolut': 'Vodka Absolut', 'johnnie-walker-red-label': 'Johnnie Walker Red', 'white-horse': 'Whisky White Horse',
  passport: 'Whisky Passport', 'vodka-smirnoff-998-ml': 'Vodka Smirnoff', 'cachaca-salinas-amburana': 'Cachaça Salinas Amburana',
  'gin-rocks': 'Gin Rocks',
};

// insumos: nome, unidade, estoque mínimo, custo unitário
const BASE = [
  // cozinha
  ['Contra filé', 'g', 4000, 0.065], ['Calabresa', 'g', 3000, 0.035], ['Carne seca desfiada', 'g', 2000, 0.090],
  ['Frango desfiado', 'g', 2000, 0.030], ['Tilápia (filé)', 'g', 3000, 0.055], ['Hambúrguer mini', 'un', 30, 2.50],
  ['Pão mini', 'un', 30, 0.90], ['Bolinho de carne seca (congelado)', 'un', 48, 2.80], ['Coxinha do Pirata (congelada)', 'un', 15, 16.00],
  ['Mini pastel (congelado)', 'un', 64, 1.60], ['Coxinha de frango (congelada)', 'un', 72, 0.90],
  ['Coxinha de camarão (congelada)', 'un', 48, 2.30], ['Bolinho de bacalhau (congelado)', 'un', 48, 2.20],
  ['Dadinho de tapioca (congelado)', 'g', 2000, 0.040], ['Torresmo pré-frito', 'g', 2000, 0.040],
  ['Batata palito congelada', 'g', 8000, 0.018], ['Mandioca congelada', 'g', 5000, 0.012], ['Mussarela', 'g', 3000, 0.045],
  ['Bacon', 'g', 1500, 0.050], ['Parmesão ralado', 'g', 500, 0.080], ['Cebola', 'un', 20, 0.60], ['Óleo de soja', 'ml', 5000, 0.009],
  ['Mini churros (congelado)', 'un', 48, 1.20], ['Doce de leite', 'g', 1000, 0.025],
  // bar
  ['Gin Beefeater', 'ml', 2000, 0.120], ['Vodka Absolut Vanilla', 'ml', 1000, 0.110], ['Campari', 'ml', 1000, 0.070],
  ['Vermouth rosso', 'ml', 1000, 0.060], ['Aperol', 'ml', 1500, 0.090], ['Espumante brut', 'ml', 1500, 0.045],
  ['Saquê', 'ml', 1000, 0.040], ['Limão tahiti', 'un', 100, 0.35], ['Limão siciliano', 'un', 30, 1.00], ['Maracujá', 'un', 30, 1.20],
  ['Laranja', 'un', 40, 0.50], ['Frutas vermelhas', 'g', 1500, 0.040], ['Polpa de fruta', 'g', 2000, 0.020],
  ['Manjericão', 'g', 200, 0.10], ['Açúcar', 'g', 3000, 0.005], ['Xarope de gengibre', 'ml', 700, 0.030],
  ['Soda limonada lata', 'un', 24, 3.00], ['Suco de laranja (caixa 1 L)', 'ml', 6000, 0.008],
  // geladeira e adega (revenda: 1 un sai a cada venda)
  ['Heineken 600 ml', 'un', 48, 9.50], ['Original 600 ml', 'un', 36, 8.20], ['Spaten 600 ml', 'un', 24, 8.20],
  ['Stella 600 ml', 'un', 24, 8.40], ['Chopp Heineken (barril)', 'l', 30, 15.00], ['Red Bull lata 269ml', 'un', 24, 7.20],
  ['Monster lata 269ml', 'un', 24, 7.00], ['Xeque Mate lata', 'un', 24, 7.50], ['Xeque Mate sabor lata', 'un', 24, 8.00],
  ['Smirnoff Ice 275 ml', 'un', 24, 5.50], ['Skol Beats 269 ml', 'un', 24, 5.50], ['Heineken long neck 330 ml', 'un', 48, 5.80],
  ['Heineken 0.0 long neck', 'un', 24, 5.80], ['Corona long neck 330 ml', 'un', 36, 6.00],
  ['Vinho Cousiño Macul Merlot', 'un', 3, 52.00], ['Vinho Viento del Mar Malbec', 'un', 3, 50.00],
  ['Vinho Viento Sweet Cabernet', 'un', 4, 24.00], ['Vinho Viento Sweet Moscato', 'un', 4, 24.00],
  ['Água mineral 500 ml', 'un', 48, 1.20], ['Água com gás 500 ml', 'un', 24, 1.50], ['Coca-Cola lata', 'un', 48, 3.20],
  ['Coca-Cola Zero lata', 'un', 24, 3.20], ['Fanta Laranja lata', 'un', 24, 3.00], ['Fanta Uva lata', 'un', 24, 3.00],
  ['Sprite lata', 'un', 24, 3.00], ['Guaraná lata', 'un', 36, 2.90],
];

const OLEO = { 'Óleo de soja': 60 };
// ficha técnica por item do cardápio (id do marujo.js)
const FICHA = {
  'tabua-contra-file-fritas-cortesia': { 'Contra filé': 400, 'Batata palito congelada': 300, Cebola: 1, ...OLEO },
  'bolinho-de-carne-seca-com-mussarela': { 'Bolinho de carne seca (congelado)': 8, ...OLEO },
  'coxinha-do-pirata': { 'Coxinha do Pirata (congelada)': 1, ...OLEO },
  'mini-pasteis': { 'Mini pastel (congelado)': 8, ...OLEO },
  'tabua-de-calabresa-com-fritas': { Calabresa: 400, 'Batata palito congelada': 300, Cebola: 1, ...OLEO },
  'batata-frita-mussarela-e-bacon': { 'Batata palito congelada': 400, Mussarela: 150, Bacon: 100, ...OLEO },
  'batata-frita-tradicional': { 'Batata palito congelada': 400, ...OLEO },
  'dadinho-de-tapioca-com-provolone': { 'Dadinho de tapioca (congelado)': 400, ...OLEO },
  'coxinha-frango': { 'Coxinha de frango (congelada)': 12, ...OLEO },
  torresmo: { 'Torresmo pré-frito': 400, ...OLEO },
  'mandioca-frita': { 'Mandioca congelada': 500, 'Parmesão ralado': 30, ...OLEO },
  'marujo-burger': { 'Hambúrguer mini': 3, 'Pão mini': 3, Mussarela: 60 },
  'escondidinho-de-carne-seca': { 'Carne seca desfiada': 200, 'Mandioca congelada': 300, Mussarela: 100 },
  'escondidinho-de-frango': { 'Frango desfiado': 200, 'Mandioca congelada': 300, Mussarela: 100 },
  'porcao-de-tilapia': { 'Tilápia (filé)': 500, 'Óleo de soja': 80 },
  'bolinho-de-bacalhau': { 'Bolinho de bacalhau (congelado)': 12, ...OLEO },
  'coxinha-de-camarao': { 'Coxinha de camarão (congelada)': 12, ...OLEO },
  'porcao-de-mini-churros': { 'Mini churros (congelado)': 8, 'Doce de leite': 80, ...OLEO },
  jagerbomb: { Jägermeister: 50, 'Red Bull lata 269ml': 1 },
  'gin-de-frutas-beefeter': { 'Gin Beefeater': 60, 'Polpa de fruta': 80, Açúcar: 20 },
  'gin-melao-e-maracuja': { 'Gin Beefeater': 60, Maracujá: 1, 'Polpa de fruta': 50 },
  maracujack: { "Jack Daniel's Nº 7": 50, Maracujá: 1, 'Limão tahiti': 1, 'Soda limonada lata': 1 },
  'jack-passion': { "Jack Daniel's Honey": 50, 'Limão siciliano': 1, Maracujá: 1, Açúcar: 15 },
  vodkilla: { 'Vodka Absolut Vanilla': 40, 'Gin Beefeater': 20, 'Limão tahiti': 1, 'Xarope de gengibre': 15 },
  'jack-honey-lemonade': { "Jack Daniel's Honey": 50, 'Limão siciliano': 1, 'Soda limonada lata': 1 },
  'capitao-gancho': { 'Vodka Absolut Vanilla': 50, 'Frutas vermelhas': 60, 'Limão tahiti': 1, 'Soda limonada lata': 1 },
  'perola-negra': { 'Whisky Chivas 12': 50, 'Limão tahiti': 1, Maracujá: 1, 'Xarope de gengibre': 20 },
  'gin-manji': { 'Gin Beefeater': 50, 'Limão tahiti': 1, Aperol: 20, Manjericão: 5 },
  negroni: { Campari: 30, 'Vermouth rosso': 30, 'Gin Beefeater': 30, Laranja: 0.5 },
  'caipirinha-vodkacachacasaque': { 'Vodka Smirnoff': 60, 'Limão tahiti': 2, Açúcar: 25 },
  'aperol-spritz': { Aperol: 60, 'Espumante brut': 90 },
  hexa: { 'Vodka Smirnoff': 50, 'Suco de laranja (caixa 1 L)': 120, 'Xarope de gengibre': 15 },
  'campari-com-laranja': { Campari: 60, Laranja: 1 },
  'heineken-600-ml': { 'Heineken 600 ml': 1 }, 'original-600-ml': { 'Original 600 ml': 1 }, 'spaten-600-ml': { 'Spaten 600 ml': 1 },
  'stella-600-ml': { 'Stella 600 ml': 1 }, 'chopp-heineken-350-ml': { 'Chopp Heineken (barril)': 0.35 },
  'redbull-lata-269ml': { 'Red Bull lata 269ml': 1 }, 'monster-lata-269ml': { 'Monster lata 269ml': 1 },
  'xeque-mate-copao-tradicional': { 'Xeque Mate lata': 1, 'Limão tahiti': 1 },
  'xeque-mate-copao-sabor': { 'Xeque Mate sabor lata': 1, 'Limão tahiti': 1 },
  'smirnoff-ice-275-ml': { 'Smirnoff Ice 275 ml': 1 }, 'skol-beats-senses-269-ml': { 'Skol Beats 269 ml': 1 },
  'heineken-long-neck-330-ml': { 'Heineken long neck 330 ml': 1 }, 'heineken-long-sem-alcool-330-ml': { 'Heineken 0.0 long neck': 1 },
  'corona-long-neck-330-ml': { 'Corona long neck 330 ml': 1 },
  'cousino-macul-merlot': { 'Vinho Cousiño Macul Merlot': 1 }, 'viento-del-mar-malbec': { 'Vinho Viento del Mar Malbec': 1 },
  'viento-del-mar-sweet-cabernet': { 'Vinho Viento Sweet Cabernet': 1 }, 'viento-del-mar-sweet-moscato': { 'Vinho Viento Sweet Moscato': 1 },
  'jarra-suco-de-laranja': { 'Suco de laranja (caixa 1 L)': 1000 }, 'suco-natural-laranja': { Laranja: 4 },
  'sucos-diversos-polpa': { 'Polpa de fruta': 100, Açúcar: 20 },
  'agua-garrafa': { 'Água mineral 500 ml': 1 }, 'agua-garrafa-com-gas': { 'Água com gás 500 ml': 1 },
  'coca-cola-lata': { 'Coca-Cola lata': 1 }, 'coca-cola-zero-lata': { 'Coca-Cola Zero lata': 1 },
  'fanta-laranja-lata': { 'Fanta Laranja lata': 1 }, 'fanta-uva': { 'Fanta Uva lata': 1 }, 'sprite-lata': { 'Sprite lata': 1 },
  guarana: { 'Guaraná lata': 1 },
};

// pronto na geladeira/adega: o garçom pega, não vai pra tela do bar
const GELADEIRA = new Set(['heineken-600-ml', 'original-600-ml', 'spaten-600-ml', 'stella-600-ml', 'redbull-lata-269ml',
  'monster-lata-269ml', 'smirnoff-ice-275-ml', 'skol-beats-senses-269-ml', 'heineken-long-neck-330-ml',
  'heineken-long-sem-alcool-330-ml', 'corona-long-neck-330-ml', 'cousino-macul-merlot', 'viento-del-mar-malbec',
  'viento-del-mar-sweet-cabernet', 'viento-del-mar-sweet-moscato', 'agua-garrafa', 'agua-garrafa-com-gas', 'coca-cola-lata',
  'coca-cola-zero-lata', 'fanta-laranja-lata', 'fanta-uva', 'sprite-lata', 'guarana']);

// quanto cada item sai (peso no sorteio das vendas da demo)
const PESO_CAT = { buteco: 16, mar: 8, drinks: 12, cervejas: 30, 'long-neck': 12, vinhos: 2, 'sem-alcool': 10, sobremesa: 6 };
const PESO = { 'heineken-600-ml': 55, 'original-600-ml': 40, 'chopp-heineken-350-ml': 60, 'heineken-long-neck-330-ml': 35,
  'corona-long-neck-330-ml': 22, 'coca-cola-lata': 24, 'batata-frita-tradicional': 26, 'caipirinha-vodkacachacasaque': 30,
  'gin-de-frutas-beefeter': 22, 'aperol-spritz': 18 };

const r4 = (v) => Math.round(v * 10000) / 10000;
const r2 = (v) => Math.round(v * 100) / 100;

// insumos dos destilados: custo por ml a partir do preço da garrafa
const garrafas = MARUJO.categorias.find((c) => c.id === 'garrafas').itens;
const custoMl = (it) => r4((it.soDose ? it.preco * 20 : it.preco) * 0.4 / 1000);
export const INSUMOS = [
  ...BASE,
  ...garrafas.map((it) => [DESTILADO[it.id], 'ml', 1500, custoMl(it)]),
];
const custoInsumo = Object.fromEntries(INSUMOS.map(([n, , , c]) => [n, c]));
const custoFicha = (ficha) => r2(Object.entries(ficha).reduce((s, [n, q]) => s + q * custoInsumo[n], 0));

// produtos do sistema: { categoria, nome, descricao, preco, custo, peso, foto, ficha, vaiProBar, slug }
export const PRODUTOS = [];
for (const c of MARUJO.categorias) {
  for (const it of c.itens) {
    const foto = it.foto ? `img/marujo/${it.foto}` : null;
    const destaque = it.tags?.includes('destaque') ? 1.6 : 1;
    if (c.id === 'garrafas') {
      const ins = DESTILADO[it.id];
      const dose = it.soDose ? it.preco : it.dose;
      if (!it.soDose) {
        const ficha = { [ins]: 1000 };
        PRODUTOS.push({ categoria: 'Garrafas', nome: `${it.nome} (garrafa)`, descricao: it.descricao || 'Garrafa fechada, servida na mesa.',
          preco: it.preco, custo: custoFicha(ficha), peso: 1.2, foto, ficha, vaiProBar: true, slug: it.id });
      }
      const ficha = { [ins]: 50 };
      PRODUTOS.push({ categoria: 'Doses', nome: `Dose ${it.nome}`, descricao: `50 ml${it.descricao ? ' · ' + it.descricao : ''}`,
        preco: dose, custo: custoFicha(ficha), peso: dose >= 25 ? 7 : 11, foto, ficha, vaiProBar: true, slug: it.id + '-dose' });
      continue;
    }
    const ficha = FICHA[it.id];
    if (!ficha) throw new Error('Sem ficha técnica: ' + it.id);
    PRODUTOS.push({ categoria: CAT_SISTEMA[c.id], nome: it.nome, descricao: it.descricao || '', preco: it.preco,
      custo: custoFicha(ficha), peso: (PESO[it.id] ?? PESO_CAT[c.id]) * destaque, foto, ficha,
      vaiProBar: !GELADEIRA.has(it.id), slug: it.id });
  }
}

// observação que combina com o produto (nada de "pouco açúcar" na cerveja)
export const OBS = {
  'Porções de Buteco': ['capricha', 'molho à parte', 'sem cebola'],
  'Porções do Mar': ['molho à parte', 'capricha no limão'],
  Drinks: ['pouco gelo', 'pouco açúcar', 'sem canudo'],
  'Cervejas 600ml': ['bem gelada', 'trazer 2 copos'],
  'Long neck e prontos': ['bem gelada', 'com copo e gelo'],
  Garrafas: ['balde de gelo', 'trazer 4 copos'],
  Doses: ['com gelo', 'sem gelo'],
  Vinhos: ['trazer 2 taças'],
  'Sucos e refrigerantes': ['com gelo e limão', 'sem gelo'],
  Sobremesa: ['trazer junto com a conta'],
};
