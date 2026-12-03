# Kurio Marketplace

Implementação do desafio em React, TypeScript e Vite. O enunciado está no README da raiz do repositório.

## Executar

```bash
npm ci
npm run dev
npm run lint
npm run build
npm run preview
```

O build demonstra o catálogo com MSW por padrão. Use `VITE_ENABLE_MOCKS=false` no ambiente do Vite para desativar o worker se houver um backend REST disponível no mesmo domínio, sob `/api`.

## Catálogo e cenários

- `GET /api/nfts` aceita `q`, `collection`, `rarity`, `available`, `maxPrice`, `sort`, `view` e `page`. Retorna `{ items, total, pages }`.
- `GET /api/nfts/featured` retorna os destaques em uma consulta independente.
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
- `GET /api/favorites` e `PUT /api/favorites/:id` exigem sessão e isolam os favoritos por coletor. A alteração usa cache otimista com rollback.
- `GET /api/cart` consulta os itens da sessão ou do visitante. `POST /api/cart/items` recebe `{ nftId, editionId, quantity }` e retorna os itens atualizados ou 409 quando a soma ultrapassa o estoque. Ao entrar, as unidades que cabem no carrinho são migradas e o excedente permanece no carrinho visitante.
- Para reiniciar os mocks locais, remova as chaves com prefixo `kurio:` do armazenamento da aplicação.

## Cotação e tempo real

- Em `/cart`, o resumo usa a resposta de `GET /api/cart/quote`. A API devolve preços e totais em ETH como strings decimais, calculados em wei.
- `PATCH /api/cart/items` define a quantidade de um item existente. `DELETE /api/cart/items/:nftId/:editionId` remove a edição. Ambos retornam a cotação atualizada.
- `PUT /api/cart/coupon` recebe `{ coupon }`. Use `KURIO10` para 10% de desconto, `EXPIRADO` para simular vencimento e `null` para remover o cupom. A taxa da simulação é 0.016 ETH para carrinhos com itens.
- O cliente Socket.IO usa WebSocket com o namespace padrão. O MSW intercepta a conexão via `@mswjs/socket.io-binding`. O evento público `nft.updated` traz `{ id, resource, version }`. Eventos antigos ou duplicados são ignorados, e a conexão ou reconexão reconcilia os recursos ativos por REST.
- Para simular alteração, abra o carrinho com Emerald Ape na edição 1/50 e envie `PATCH /api/mock/nfts/emerald-042/editions/limited-50` com `{ "price": "2", "available": 0 }`. O mock altera a mesma fonte usada pela cotação e publica o evento pelo socket. A simulação é local à aba e usa `sessionStorage` para manter essas alterações ao recarregar. Remova `kurio:market` desse armazenamento para restaurar o mercado.

## Pagamento simulado

- A rota `/login` recebe `returnTo` com uma rota interna e retoma checkout, favoritos ou recibo depois da autenticação. A sessão de demonstração expira após uma hora. Sair limpa o cache privado, e o rascunho do checkout permanece na aba por conta para retomada após expiração.

- `/checkout` exige sessão. As carteiras Principal e Reserva são fixtures da conta e oferecem as redes Ethereum e Polygon.
- `GET /api/wallets`, `POST /api/wallets/connect` e `POST /api/wallets/disconnect` simulam a consulta e a conexão da carteira, sem rede blockchain.
- `POST /api/orders` exige `Idempotency-Key`, revalida a cotação e registra um snapshot do pedido. `GET /api/orders/:id` é privado e acompanha o processamento até confirmar ou recusar.
- `/checkout?scenario=connection-refused` recusa a conexão da carteira. `?scenario=declined` recusa o pedido após a revisão. `?scenario=timeout` simula perda da resposta do primeiro envio com o pedido já criado.
- A tentativa é preservada em `sessionStorage` por conta. **Recuperar pedido** repete a chave e os dados do envio original. O mock entrega o mesmo pedido e só remove do carrinho as quantidades do snapshot se a simulação confirmar.
- Pedidos confirmados abrem o recibo privado em `/orders/:orderId`. O recibo é carregado pelo identificador e mantém os valores do snapshot mesmo após alterações no mercado. Pedidos pendentes ou recusados exibem o estado correspondente.
- Durante o processamento, o cliente envia `order.subscribe` com o identificador do pedido. O mock vincula a inscrição à sessão e publica `order.updated` somente para a conta e o pedido correspondentes. O evento versionado dispara uma nova consulta REST. Na reconexão o cliente refaz a inscrição e consulta o pedido, com polling de contingência enquanto estiver pendente.

## Artes

Os nomes e os retratos seguem o Figma. Enquanto os originais estiverem pendentes, o componente de imagem usa um espaço reservado com as proporções da arte. O mapeamento aceita `src/assets/nfts/emerald.webp`, `sage.webp`, `noir.webp` e `golden.webp`.

## Testes

```bash
npx playwright install chromium
npm run test:e2e
```

Os testes usam o build de demonstração com MSW, nos perfis Chromium desktop e mobile. O relatório HTML é gerado em `playwright-report/` e os traces de falhas ficam em `test-results/`.

