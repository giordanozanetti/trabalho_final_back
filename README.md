# Planta's Clothing

> Loja online de roupas desenvolvida para a disciplina de Backend do IFRS - Campus Rio Grande.
> A aplicação permite gerenciar peças (produtos e variações de tamanho/cor), estoque, clientes,
> funcionários e pedidos, utilizando NestJS, Prisma ORM e PostgreSQL (Neon).

## Tecnologias utilizadas
- Node.js, NestJS 11, Prisma ORM 7.10.0 (`@prisma/adapter-neon`), PostgreSQL (Neon)
- JWT (`@nestjs/jwt`), Bcrypt, class-validator / class-transformer
- Front-end (bônus): HTML, CSS e JavaScript servidos pela própria API (pasta `web/`)
- Testes: Jest + Supertest (e2e contra um banco Neon separado)

## Pré-requisitos
Node.js 20+, npm, Git e conta no Neon.

## Instalação
```bash
git clone https://github.com/giordanozanetti/trabalho_final_back.git
cd trabalho_final_back
npm install          # também roda "prisma generate"
```

## Variáveis de ambiente
Crie um `.env` (modelo em `.env.example`):
```env
DATABASE_URL="postgresql://usuario:senha@host/database?sslmode=require"
JWT_SECRET="uma_chave_super_secreta"
PORT=3000
# Opcional, só para os testes automatizados (o banco é APAGADO a cada teste)
DATABASE_URL_TEST="postgresql://usuario:senha@host-teste/database?sslmode=require"
```

## Migrações
```bash
npx prisma migrate dev      # desenvolvimento (aplica as migrações no Neon)
npx prisma generate         # gera o Prisma Client em src/generated/prisma
npm run seed                # opcional: dados de exemplo
```
Em produção/CI: `npx prisma migrate deploy`.

Usuários do seed (senha `plantas123`): `dono@plantas.com`, `vendedor@plantas.com`, `ana@email.com` (cliente).

## Executando
```bash
npm run start:dev
```
A API fica em `http://localhost:3000/api` e o site (front-end) em `http://localhost:3000`.

## Modelagem de dados
| Tabela | Descrição |
|---|---|
| `Usuario` | clientes, vendedores e dono (enum `Perfil`), senha com bcrypt |
| `Contato` | telefone e endereço do usuário |
| `Produto` | peça do catálogo (nome, categoria, preço, foto) |
| `Variacao` | tamanho + cor de uma peça, com o estoque |
| `Pedido` | compra finalizada por um cliente |
| `PedidoItem` | itens do pedido (quantidade e preço no momento da compra) |

Relacionamentos:
- **1:1** — `Usuario` ↔ `Contato` (`usuarioId @unique`: um usuário tem no máximo um contato)
- **1:N** — `Usuario` → `Pedido`; `Produto` → `Variacao`
- **N:N** — `Pedido` ↔ `Variacao`, pela tabela associativa `PedidoItem` (com `quantidade` e `precoUnitario`)

## Estrutura do projeto
```
src/
├── auth/        (module, controller, service, guards, decorators @Public/@Perfis, dto)
├── prisma/      (module, service)
├── usuarios/    (module, controllers de clientes e funcionários, service, dto)
├── produtos/    (module, controllers de produtos e fotos, services, dto)
├── estoque/     (module, controller, service, dto)
├── carrinho/    (module, controller, service, dto)
├── pedidos/     (module, controller, service)
├── relatorios/  (module, controller, service, dto)
├── app.module.ts
├── app.setup.ts (prefixo /api, ValidationPipe global, CORS)
└── main.ts
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
prisma.config.ts
web/             (front-end)
test/            (testes e2e)
```

## Autenticação
Fluxo: registrar → logar → receber o token → enviar `Authorization: Bearer SEU_TOKEN`.

- `POST /api/auth/register` cria um cliente (senha com bcrypt) e `POST /api/auth/login` devolve o JWT (`access_token`).
- O `JwtAuthGuard` é registrado de forma **global** (`APP_GUARD`) e protege **todas** as rotas; as rotas
  livres são marcadas com o decorator `@Public()`. Sem token (ou com token inválido) a API responde **401**.
- Um segundo guard global (`PerfisGuard`) confere o perfil exigido pelo decorator `@Perfis(...)` e responde **403** quando o perfil não tem acesso.

## Rotas da API
Todas as rotas têm o prefixo `/api`.

| Método | Rota | Descrição | Pública? |
|---|---|---|---|
| POST | /auth/register | Cadastro de cliente | Sim |
| POST | /auth/login | Login (retorna JWT) | Sim |
| GET | /auth/me | Dados do usuário logado | Não |
| GET | /produtos?categoria=&tamanho= | Catálogo (com filtros) | Sim |
| GET | /produtos/categorias | Lista as categorias | Sim |
| GET | /produtos/:id | Busca peça com variações | Sim |
| POST | /produtos | Cria peça com variações | Não (vendedor, dono) |
| PATCH | /produtos/:id | Atualiza dados da peça | Não (vendedor, dono) |
| PUT | /produtos/:id | Edição completa (dados + variações) | Não (vendedor, dono) |
| DELETE | /produtos/:id | Remove peça do catálogo | Não (vendedor, dono) |
| POST | /produtos/fotos | Envia foto (multipart, campo `foto`) | Não (vendedor, dono) |
| PATCH | /variacoes/:id/estoque | Ajusta o estoque de uma variação | Não (vendedor, dono) |
| POST | /carrinho/cotacao | Recalcula preços, total e disponibilidade | Sim |
| POST | /pedidos | Finaliza a compra | Não (cliente) |
| GET | /pedidos/meus | Pedidos do cliente logado | Não (cliente) |
| GET | /pedidos/:numero | Detalhe do pedido | Não |
| GET | /clientes | Lista clientes | Não (vendedor, dono) |
| GET | /clientes/:id | Busca cliente | Não (vendedor, dono) |
| POST | /clientes | Cria cliente | Não (vendedor, dono) |
| PATCH | /clientes/:id | Atualiza cliente | Não (vendedor, dono) |
| DELETE | /clientes/:id | Desativa cliente | Não (vendedor, dono) |
| GET | /funcionarios | Lista funcionários | Não (dono) |
| GET | /funcionarios/:id | Busca funcionário | Não (dono) |
| POST | /funcionarios | Cria funcionário | Não (dono) |
| PATCH | /funcionarios/:id | Atualiza funcionário | Não (dono) |
| DELETE | /funcionarios/:id | Desativa funcionário | Não (dono) |
| GET | /relatorios/vendas-mensais?ano=&mes= | Estatísticas de vendas do mês | Não (dono) |

## Regras de negócio
- Não permite estoque negativo; a compra só é finalizada se houver estoque de **todos** os itens. A baixa
  acontece numa transação (`UPDATE ... WHERE estoque >= quantidade`), então duas compras simultâneas não
  vendem a mesma unidade. Faltando estoque, nada é gravado e a API responde **409** com os itens indisponíveis.
- E-mail único (**409**), um único contato por usuário (1:1), variação de tamanho/cor não pode se repetir na mesma peça,
  e variação que já tem pedidos não pode ser removida (**409**).
- Status usados: 400 (dados inválidos / `ParseIntPipe`), 401 (sem token), 403 (perfil sem acesso),
  404 (não encontrado), 409 (conflito) e 500 (erro interno).

## Consulta avançada
- `GET /api/relatorios/vendas-mensais?ano=2026&mes=11` combina `PedidoItem` + `Pedido` + `Variacao` + `Produto`
  para calcular quantidade de vendas, total faturado e as 5 peças mais vendidas do mês.
- `GET /api/pedidos/:numero` retorna o pedido com cliente (`Usuario` + `Contato`), itens, variações e produtos
  numa única consulta com `include` aninhado.

## Testando a API
Insomnia, Postman ou Thunder Client (VSCode). Testes automatizados:
```bash
npm test
```
Os testes usam `DATABASE_URL_TEST` e **apagam** os dados desse banco. Antes do primeiro uso, aplique as migrações nele:
`DATABASE_URL=$DATABASE_URL_TEST npx prisma migrate deploy`.

## Integrantes
- Giordano Zanetti
- Rafael Rosa
- Alisson de Andrade

## Licença
Projeto desenvolvido exclusivamente para fins acadêmicos na disciplina de Backend do IFRS.
