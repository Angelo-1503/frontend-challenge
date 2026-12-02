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

## Artes

Os nomes e os retratos seguem o Figma. Enquanto os originais estiverem pendentes, o componente de imagem usa um espaço reservado com as proporções da arte. O mapeamento aceita `src/assets/nfts/emerald.webp`, `sage.webp`, `noir.webp` e `golden.webp`.

## Testes

```bash
npx playwright install chromium
npm run test:e2e
```

Os testes usam o build de demonstração com MSW, nos perfis Chromium desktop e mobile. O relatório HTML é gerado em `playwright-report/` e os traces de falhas ficam em `test-results/`.

