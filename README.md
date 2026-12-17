# Comanda Digital para Bar

Garçom anota no celular → pedido aparece na hora na tela do bar → estoque baixa sozinho → dono vê o faturamento.

**Stack:** HTML/CSS/JS puro (sem build) na **Vercel** + **Supabase** (Postgres, Auth, Realtime).

```
comanda-bar/
├── supabase/schema.sql     ← banco inteiro (tabelas, segurança, regras, relatórios)
├── supabase/seed_demo.sql  ← dados de demonstração (opcional)
├── supabase/atualizacao_v2.sql ← rode se já tinha o banco antigo
├── supabase/atualizacao_v3.sql ← geladeira fora da tela do bar + sem cancelar depois de pronto
├── supabase/fotos_produtos.sql ← liga as fotos de web/img/produtos aos produtos
├── supabase/cardapio_marujo.sql ← cardápio do Marujo (99 produtos, fotos, insumos, ficha técnica) num bar
└── web/                    ← site (sobe na Vercel)
    ├── index.html          login (layout do Figma), botão Demo e botão Cardápio, criar bar / entrar com código
    ├── cardapio.html       cardápio digital público do Marujo (sem login): busca, destaques, lista para mostrar ao garçom
    ├── garcom.html         mesas, comandas, cardápio, fechar conta
    ├── bar.html            tela do bar: cards lado a lado, do mais antigo ao mais novo; histórico no relógio (bartender e admin)
    ├── historico.html      todas as comandas (mesa e balcão), com detalhes
    ├── admin.html          cardápio, ficha técnica, estoque, mesas, equipe
    ├── painel.html         painel do dono (abre no login): ao vivo, mês x anterior, custo/lucro, avisos, reposição
    ├── relatorios.html     faturamento, CMV, lucro, top produtos, pagamentos, garçons
    ├── demo/               demonstração sem cadastro e sem Supabase (veja abaixo)
    └── js/config.js        ← COLOCAR URL E CHAVE DO SUPABASE AQUI
```

## 1. Supabase (5 min)

1. Crie um projeto em supabase.com (região São Paulo).
2. **SQL Editor → New query** → cole todo o `supabase/schema.sql` → **Run**.
3. **Authentication → Sign In / Providers → Email**: para testar rápido, desligue *Confirm email*.
   (Em produção pode deixar ligado; o usuário confirma pelo e-mail.)
4. **Authentication → URL Configuration → Site URL**: coloque a URL da Vercel depois do deploy.
5. **Project Settings → API**: copie a *Project URL* e a chave *anon public*.

## 2. Configurar o site

Edite `web/js/config.js`:

```js
export const SUPABASE_URL = 'https://xxxx.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJ...';
```

A chave anon é pública por natureza. Quem protege os dados é o RLS do banco (cada bar só vê o que é dele).

Testar local: `cd web && python -m http.server 8080` → abra http://localhost:8080

## 3. Vercel

1. Suba a pasta no GitHub.
2. Vercel → **Add New → Project** → importe o repositório.
3. **Root Directory: `web`** · Framework Preset: **Other** · sem build command.
4. Deploy.

## Já usava a versão anterior?

Rode `supabase/atualizacao_v2.sql` no SQL Editor (uma vez). Ele adiciona:
custo do produto (você informa), foto do produto e o histórico de comandas.

Depois rode `supabase/atualizacao_v3.sql` (uma vez). Ele adiciona:
- **Geladeira**: produto marcado como "de geladeira" (Gestão → Cardápio → editar) não vai para a tela do bar.
  O garçom pega. Pedido só com geladeira já nasce "Entregue".
- Pedido **pronto ou entregue** não pode mais ser cancelado (o X some). Só o admin ainda consegue.

## Dados de demonstração (opcional)

Para ver o app cheio de dados (30 dias de vendas, estoque, equipe, pedidos na tela do bar):

1. Supabase → **SQL Editor → New query** → cole `supabase/seed_demo.sql` → **Run**.
2. Na tela de login, toque em **Demo** (embaixo, à direita) e escolha um perfil: entra direto, sem digitar.
   O botão volta para **E-mail e senha**, e o login lembra qual dos dois você usou por último
   (o link `seu-site.vercel.app/#demo` já abre no modo Demo).
   Quando o bar for usar o app de verdade, desligue o botão em `web/js/config.js` (`LOGIN_DEMO = false`).

   Ou entre digitando um destes logins (senha `demo1234`):

| E-mail | Função |
|---|---|
| `dono@demo.comanda` | Administrador (vê tudo) |
| `ana@demo.comanda` | Garçom |
| `diego@demo.comanda` | Bartender (tela do bar) |
| `elisa@demo.comanda` | Caixa |

O demo cria um bar **separado** ("Boteco da Esquina"). Seu bar real não é alterado.
Rodar de novo apaga o demo e recria com datas atualizadas.

Só quer as fotos? Rode `supabase/fotos_produtos.sql`. Ele coloca a foto pelo nome do produto
(Heineken long neck, Mojito, Batata frita...) e não troca foto que você já colocou.

## Demonstração sem cadastro (`/demo/`)

Quer mostrar o app para alguém sem criar conta? Abra **`seu-site.vercel.app/demo/`**.

- Escolha um perfil (Dono, Garçom, Bartender, Caixa) e use à vontade: abrir mesa, lançar pedido,
  tela do bar, fechar conta, estoque, relatórios.
- É o Marujo Bar e Adega com o cardápio real (preços e fotos) e 62 dias de vendas fictícias.
  Custos, insumos e fichas técnicas são estimativas. Tudo fica **só no navegador** de quem testa
  (nada vai para o Supabase). Abas abertas conversam entre si: lance um pedido como garçom
  e veja o card chegar na tela do bar em outra aba. Na tela do bar há **Simular pedido**.
- **Recomeçar** (na faixa do topo) apaga o que foi feito. Depois de 3 h parado, ou no dia seguinte, os dados são gerados de novo.

Como funciona: as páginas de `web/demo/` usam os mesmos `js/*.js` do app. Um *import map* troca o
Supabase por `demo/js/supabase-mock.js`, que imita as tabelas e as funções do `schema.sql` em JavaScript.
Mudou o HTML de uma tela (ex: `garcom.html`)? Copie a mudança para `demo/garcom.html`.

## Cardápio digital (`/cardapio.html`)

Página pública para o cliente, aberta pelo botão **Cardápio** do login (ou por um QR Code na mesa).
Os dados ficam em `web/js/marujo.js` e as fotos em `web/img/marujo/`, tirados do cardápio atual do bar.
O cliente busca, vê destaques, abre o item (garrafa ou dose), monta uma lista no celular e toca
**Mostrar ao garçom**: tela clara com letra grande. A lista não vira pedido sozinha: o garçom lança.

Para ter o mesmo cardápio no sistema (Gestão, garçom, estoque): troque `TROQUE` pelo código do bar em
`supabase/cardapio_marujo.sql` e rode no SQL Editor. Custos, mínimos e fichas são estimativas: confira na Gestão.

## 4. Primeiro uso

1. Dono abre o site → **Criar conta** → **Criar meu bar** (já vem com 10 mesas).
2. **Gestão → Estoque**: cadastre insumos (Cachaça em ml, Limão em un...) e lance a **Entrada** com quantidade e valor pago.
3. **Gestão → Cardápio**: crie categorias e produtos.
   - Revenda (cerveja, refri): marque *"É revenda"* → cria insumo e ficha sozinho.
   - Informe o **custo** de cada produto (usado no lucro e na margem) e, se quiser, o link de uma **foto**.
   - Drinks: clique em **Ficha** e diga quanto de cada insumo sai por dose (só para baixar estoque).
4. **Gestão → Equipe**: passe o código (ex: `A1B2C3`) aos funcionários. Eles criam conta, digitam o código, e você escolhe a função:
   - **Garçom** → abre comanda, lança pedido, fecha conta
   - **Bartender** → só a tela do bar
   - **Caixa** → igual garçom, mas pode cancelar item já em preparo
   - **Admin** → tudo; entra pelo **Painel** (ao vivo, números do mês, avisos e o que repor)
5. No tablet do balcão: login com usuário *Bartender* → **Ativar som** → adicione à tela inicial.

## Regras de negócio (no banco, não dá pra burlar pelo navegador)

| Regra | Onde |
|---|---|
| Preço e custo (informado no produto) copiados na hora do pedido | `criar_pedido` |
| Estoque baixa pela ficha técnica ao enviar pedido | `criar_pedido` |
| Cancelou item → estoque volta exatamente o que saiu | `_estornar_item` |
| Garçom só cancela item se o pedido ainda está "novo" | `cancelar_item` |
| Custo médio ponderado a cada compra | trigger `aplicar_movimento` |
| Saldo de estoque só muda por movimento (entrada/perda/contagem/venda) | permissões + RPC |
| Fechar conta só se pagamentos = total (troco sai do dinheiro, não entra no faturamento) | `fechar_comanda` |
| Nº do pedido reinicia todo dia (#1, #2...) | `criar_pedido` |
| Relatórios por dia no fuso de São Paulo | `data_br()` |

## Relatórios

Faturamento, comandas, ticket médio, CMV, lucro bruto e margem, faturamento por dia,
movimento por hora (picos), produtos mais vendidos (com lucro), formas de pagamento,
vendas por garçom, consumo de estoque. Toda tabela exporta CSV (abre no Excel).

## Próximos passos sugeridos

- Fila offline no garçom (Wi-Fi ruim): guardar pedido no `localStorage` e reenviar.
- QR Code na mesa para o cliente pedir sozinho.
- Impressora térmica no bar como reserva (via app ponte ou impressora de rede).
- Cobrança: um projeto Supabase serve todos os bares (multi-cliente por `bar_id`).
