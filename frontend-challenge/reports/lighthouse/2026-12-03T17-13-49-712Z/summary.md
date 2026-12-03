# Auditoria Lighthouse

Medições concluídas em 03/12/2026, 14:15:41 BRT.

- Build de produção servido pelo Vite 8.4.1, com os mocks padrão do MSW.
- Node v26.14.0, Lighthouse 13.7.0, Playwright 1.65.2.
- Chromium 159.0.8154.6 em modo headless, em win32 10.0.19045 (x64).
- AMD Ryzen 5 3600 6-Core Processor              , 16 GiB de RAM.
- Três navegações sequenciais por página e perfil. Cada medição usou uma instância nova do Chromium e a simulação padrão do Lighthouse para o perfil.

## Medianas

| Página | Perfil | Performance ≥ 90 | Acessibilidade ≥ 95 | Boas práticas ≥ 95 | SEO ≥ 90 | LCP (ms) | CLS | TBT (ms) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| home | mobile | 96 | 100 | 100 | 100 | 2624 | 0.005 | 109 |
| nft | mobile | 95 | 100 | 100 | 100 | 2652 | 0.000 | 135 |
| home | desktop | 100 | 100 | 100 | 100 | 635 | 0.003 | 0 |
| nft | desktop | 100 | 100 | 100 | 100 | 647 | 0.005 | 0 |

## Relatórios por execução

- home mobile · [1 HTML](home-mobile-1.html) / [1 JSON](home-mobile-1.json) · [2 HTML](home-mobile-2.html) / [2 JSON](home-mobile-2.json) · [3 HTML](home-mobile-3.html) / [3 JSON](home-mobile-3.json)
- nft mobile · [1 HTML](nft-mobile-1.html) / [1 JSON](nft-mobile-1.json) · [2 HTML](nft-mobile-2.html) / [2 JSON](nft-mobile-2.json) · [3 HTML](nft-mobile-3.html) / [3 JSON](nft-mobile-3.json)
- home desktop · [1 HTML](home-desktop-1.html) / [1 JSON](home-desktop-1.json) · [2 HTML](home-desktop-2.html) / [2 JSON](home-desktop-2.json) · [3 HTML](home-desktop-3.html) / [3 JSON](home-desktop-3.json)
- nft desktop · [1 HTML](nft-desktop-1.html) / [1 JSON](nft-desktop-1.json) · [2 HTML](nft-desktop-2.html) / [2 JSON](nft-desktop-2.json) · [3 HTML](nft-desktop-3.html) / [3 JSON](nft-desktop-3.json)

## Resultados abaixo da meta

As quatro categorias atingiram as metas nas quatro combinações de página e perfil.

## Condições da demonstração

- home carregou a Roboto Mono local e o worker do MSW. Imagens carregadas: 16.
- nft carregou a Roboto Mono local e o worker do MSW. Imagens carregadas: 10.
