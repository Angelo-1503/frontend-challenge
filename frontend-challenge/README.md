# Kurio Marketplace

Implementação do desafio em React, TypeScript e Vite. Consulte o [enunciado](../README.md) e a [arquitetura](../ARCHITECTURE.md) na raiz do repositório.

## Executar

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm run build
npm run preview
```

O build demonstra o catálogo com MSW por padrão. Use `VITE_ENABLE_MOCKS=false` no ambiente do Vite para desativar o worker se houver um backend REST disponível no mesmo domínio, sob `/api`.

## Catálogo e cenários

- `GET /api/nfts` aceita `q`, `collection`, `network`, `rarity`, `available`, `minPrice`, `maxPrice`, `sort`, `view` e `page`. Retorna `{ items, total, pages }`. Os limites em ETH aceitam duas casas decimais e incluem os extremos.
- `GET /api/nfts/featured` retorna os destaques em uma consulta independente.
- `GET /api/nfts/facets` retorna as contagens por coleção e rede, além dos limites de preço em ETH do catálogo simulado.
- `GET /api/nfts/:id` retorna o NFT ou um erro 404.
- `/?scenario=slow` introduz latência e usa tempos diferentes de acordo com a busca.
- `/?scenario=empty` retorna um catálogo vazio.
- `/?scenario=error` retorna 503 nas duas primeiras tentativas de cada consulta. Depois que a interface exibir o erro, use **Tentar novamente**.
- `/?scenario=offline` mantém o catálogo indisponível. Remova o parâmetro para voltar ao cenário padrão.

O TanStack Query usa chaves por consulta, considera os dados recentes por 30 segundos e repete erros transitórios uma vez. O Axios recebe o sinal de cancelamento do Query. Busca, filtros, ordenação e paginação ficam na URL. Preços de NFTs são strings decimais em ETH. Os mocks ordenam e comparam valores em wei com `bigint`.

## Detalhes, favoritos e carrinho

- A rota `/nfts/emerald-042` demonstra galeria, atributos, edições esgotadas e limite de estoque. Comprar adiciona a edição e a quantidade ao carrinho simulado.
- O login de demonstração aceita `ana@kurio.example` ou `rui@kurio.example` com a senha fictícia `KurioDemo2026!`. O mock persiste o identificador da sessão e valida as credenciais contra um hash.
- `GET /api/session`, `POST /api/session/login` e `POST /api/session/logout` consultam, iniciam e encerram a sessão.
- Em `/register`, `POST /api/session/register` recebe `{ name, email, password, confirmPassword }`. A API devolve 201 com a nova sessão, 422 com os campos inválidos ou 409 para e-mail já utilizado. O e-mail é normalizado, e a senha cadastrada é persistida como hash PBKDF2 com salt. Os itens do visitante migram para a nova conta.
- `GET /api/favorites` e `PUT /api/favorites/:id` exigem sessão e isolam os favoritos por coletor. A alteração usa cache otimista com rollback.
- `GET /api/cart` consulta os itens da sessão ou do visitante. `POST /api/cart/items` recebe `{ nftId, editionId, quantity }` e retorna os itens atualizados ou 409 quando a soma ultrapassa o estoque. Ao entrar, as unidades que cabem no carrinho são migradas e o excedente permanece no carrinho visitante.
- Para reiniciar a demonstração, abra o painel de armazenamento do navegador, remova as chaves com prefixo `kurio:` de Local Storage e Session Storage e recarregue a aba. Isso restaura as contas e o mercado iniciais.
- Com sessão ativa, envie `POST /api/mock/favorites/fail-next` na aba em que o detalhe está aberto. A próxima alteração de favorito devolve 503. A interface restaura a seleção anterior e permite tentar de novo.

## Perfil do colecionador

- A rota privada `/profile` consulta `GET /api/profile`. `PATCH /api/profile` atualiza nome, e-mail e avatar. Um e-mail já utilizado retorna 409 com erro associado ao campo.
- O avatar é uma imagem PNG, JPEG ou WebP de até 512 KB. O mock valida o tipo e a assinatura do arquivo e mantém a imagem no armazenamento local da demonstração.
- `PATCH /api/profile/password` recebe a senha atual, a nova senha e a confirmação. O mock valida a senha atual, grava o novo hash PBKDF2 com salt e mantém a sessão atual.

## Cotação e tempo real

- Em `/cart`, o resumo usa a resposta de `GET /api/cart/quote`. A API devolve preços e totais em ETH como strings decimais, calculados em wei.
- `PATCH /api/cart/items` define a quantidade de um item existente. `DELETE /api/cart/items/:nftId/:editionId` remove a edição. Ambos retornam a cotação atualizada.
- `PUT /api/cart/coupon` recebe `{ coupon }`. Use `KURIO10` para 10% de desconto, `EXPIRADO` para simular vencimento e `null` para remover o cupom. A taxa da simulação é 0.016 ETH para carrinhos com itens.
- O cliente Socket.IO usa WebSocket com o namespace padrão. O MSW intercepta a conexão via `@mswjs/socket.io-binding`. O evento público `nft.updated` traz `{ id, resource, version }`. Eventos antigos ou duplicados são ignorados, e a conexão ou reconexão reconcilia os recursos ativos por REST.
- Para simular alteração, abra o carrinho com Emerald Ape na edição 1/50 e envie `PATCH /api/mock/nfts/emerald-042/editions/limited-50` com `{ "price": "2", "available": 0 }`. O mock altera a mesma fonte usada pela cotação e publica o evento pelo socket. A simulação é local à aba e usa `sessionStorage` para manter essas alterações ao recarregar. Remova `kurio:market` desse armazenamento para restaurar o mercado.
- O PATCH retorna o ID do evento. Use `POST /api/mock/events/nft/:id/replay` na mesma aba para reenviar um evento recente. Para simular um evento antigo, faça duas alterações e reenvie o ID da primeira.

## Pagamento simulado

- A rota `/login` recebe `returnTo` com uma rota interna e retoma checkout, favoritos ou recibo depois da autenticação. A sessão de demonstração expira após uma hora. Sair limpa o cache privado, e o rascunho do checkout permanece na aba por conta para retomada após expiração.

- `/checkout` exige sessão. As contas de demonstração têm carteiras Principal e Reserva para Ethereum e Polygon. Contas novas podem cadastrar as próprias em **Gerenciar carteiras** e voltar ao rascunho do checkout.
- A rota privada `/wallets` consulta `GET /api/wallets`. `PUT /api/wallets/:slot` cria ou edita o respectivo slot (`primary` ou `reserve`) com `{ label, address, network }`. O mock aceita endereço EVM ou nome `.eth`, mantém os dados por conta e retorna 409 se o mesmo endereço já estiver cadastrado na mesma rede.
- `POST /api/wallets/connect` e `POST /api/wallets/disconnect` simulam a conexão. Se a carteira mudar, a validação do pedido exige uma nova conexão. Os endereços são tratados apenas como dados de demonstração.
- `POST /api/orders` exige `Idempotency-Key`, revalida a cotação e registra um snapshot do pedido. `GET /api/orders/:id` é privado e acompanha o processamento até confirmar ou recusar.
- `/checkout?scenario=connection-refused` recusa a conexão da carteira. `?scenario=declined` recusa o pedido após a revisão. `?scenario=timeout` simula perda da resposta do primeiro envio com o pedido já criado.
- A tentativa é preservada em `sessionStorage` por conta. **Recuperar pedido** repete a chave e os dados do envio original. O mock entrega o mesmo pedido e só remove do carrinho as quantidades do snapshot se a simulação confirmar.
- Pedidos confirmados abrem o recibo privado em `/orders/:orderId`. O recibo é carregado pelo identificador e mantém os valores do snapshot mesmo após alterações no mercado. Pedidos pendentes ou recusados exibem o estado correspondente.
- Durante o processamento, o cliente envia `order.subscribe` com o identificador do pedido. O mock vincula a inscrição à sessão e publica `order.updated` somente para a conta e o pedido correspondentes. O evento versionado dispara uma nova consulta REST. Na reconexão o cliente refaz a inscrição e consulta o pedido, com polling de contingência enquanto estiver pendente.
- Para interromper a conexão na aba do checkout, envie `PUT /api/mock/realtime` com `{ "paused": true }` enquanto o pedido estiver pendente. Use `{ "paused": false }` para permitir a reconexão. O pedido pode concluir pela consulta de contingência durante a pausa.

## Artes

Os arquivos em `src/assets/nfts/` são exportações do Figma convertidas para WebP. Cada personagem tem um retrato quadrado para a Home, os cards e as miniaturas. A galeria também usa os recortes horizontais e controla as aproximações via CSS. Os destaques têm até 450 px, a imagem principal da galeria tem até 404 px e as miniaturas mantêm suas dimensões em cada tela.

## Testes

```bash
npx playwright install chromium
npm run test:e2e
npm run test:visual
```

Os testes usam o build de demonstração com MSW. Os fluxos principais rodam no Chromium desktop e mobile. Uma verificação adicional percorre as nove telas em 768 px. O [relatório Playwright da entrega](reports/playwright/index.html) registra a execução validada. Novas execuções geram o relatório HTML em `playwright-report/` e os traces de falhas em `test-results/`.

As referências em `tests/baselines/` cobrem Home, detalhe de NFT, carrinho com cupom e pagamento com carteira conectada. As capturas usam Chromium em Windows, com 1440 × 900 no desktop e 390 × 844 no mobile. Após uma mudança visual intencional, rode `npm run test:visual -- --update-snapshots` e revise os PNGs antes do commit.

Para reproduzir a navegação protegida no Vite, execute no PowerShell `$env:PLAYWRIGHT_DEV_SERVER = '1'` e depois `npx playwright test tests/login.spec.ts tests/wallets.spec.ts`. O Playwright reutiliza o Vite na porta 5173 se ele já estiver aberto. Remova a variável com `Remove-Item Env:PLAYWRIGHT_DEV_SERVER` para voltar a testar o build de produção.

## Auditoria Lighthouse

Com o Chromium instalado por `npx playwright install chromium`, execute `npm run audit:lighthouse`. O comando usa o build de produção com o MSW padrão e abre um preview temporário na porta 4175.

A configuração fica em `scripts/lighthouse.config.mjs`. Cada lote registra três navegações por página e perfil e grava os relatórios HTML e JSON em `reports/lighthouse/<data>`. O `summary.md` reúne as medianas de Performance, Acessibilidade, Boas Práticas, SEO, LCP, CLS e TBT, além do ambiente e dos motivos apontados pelo Lighthouse para notas abaixo da meta.

Consulte o [resumo das 12 medições da entrega](reports/lighthouse/2026-12-03T17-13-49-712Z/summary.md).

## Deploy na Vercel

Importe o repositório na Vercel e selecione `frontend-challenge` como Root Directory. O preset é Vite, o comando de build é `npm run build` e o diretório de saída é `dist`. Os mocks são ativados por padrão. A configuração em `vercel.json` redireciona navegações para o ponto de entrada da aplicação ao abrir ou recarregar rotas internas. [Guia oficial para Vite](https://vercel.com/docs/frameworks/frontend/vite)

