# Arquitetura do Kurio

O código da aplicação está em `frontend-challenge/`. O [README da aplicação](frontend-challenge/README.md) concentra os comandos, as credenciais de demonstração e os passos para reproduzir falhas.

## Responsabilidades

- `src/pages` e `src/components` reúnem as telas e os componentes, com Tailwind e primitives do shadcn/ui. As páginas secundárias são carregadas sob demanda.
- `src/routers` define as rotas, os parâmetros de catálogo e o acesso às telas privadas. Busca, filtros, ordenação e paginação ficam na URL para preservar o histórico.
- `src/models` define os contratos compartilhados por `src/adapters`, que usa Axios para REST, e `src/mocks`, que implementa os mesmos contratos na rede com MSW. `src/state` e `src/hooks` coordenam cache, sessão e assinaturas.

## REST

Os caminhos abaixo são relativos a `/api`. Identificadores de NFT, edição, conta e pedido são strings. Quantidades são inteiras. Valores monetários trafegam como strings decimais em ETH. A simulação converte para wei e usa `bigint` nos cálculos.

| Caminhos | Operações e resultados |
| --- | --- |
| `/session`, `/session/login`, `/session/register`, `/session/logout` | GET consulta a sessão. POST inicia ou encerra uma sessão e cria a conta no cadastro. |
| `/nfts`, `/nfts/featured`, `/nfts/:id` | GET retorna a página `{ items, total, pages }`, os destaques ou o detalhe. A listagem aceita `q`, `collection`, `network`, `rarity`, `available`, `minPrice`, `maxPrice`, `sort`, `view` e `page`. |
| `/nfts/facets` | GET retorna as contagens de NFTs por coleção e rede e os limites de preço em ETH. |
| `/favorites`, `/favorites/:id` | GET retorna os IDs favoritos do usuário. PUT recebe `{ selected }` e aplica a preferência. |
| `/cart`, `/cart/items`, `/cart/items/:nftId/:editionId` | GET consulta itens. POST adiciona e PATCH define a quantidade com `{ nftId, editionId, quantity }`. DELETE remove a edição. |
| `/cart/quote`, `/cart/coupon` | GET calcula a cotação com disponibilidade e versão. PUT recebe `{ coupon }` e devolve a cotação recalculada. |
| `/orders`, `/orders/:id` | POST revalida versão da cotação, dados do coletor e conexão da carteira. Exige o cabeçalho `Idempotency-Key`. GET consulta estado e snapshot do pedido da conta atual. |
| `/profile`, `/profile/password` | GET retorna o perfil. PATCH altera nome, e-mail ou avatar e, no caminho de senha, confirma a senha atual antes da troca. |
| `/wallets`, `/wallets/:slot`, `/wallets/connect`, `/wallets/disconnect` | GET lista carteiras, PUT grava os dados de um slot e POST conecta ou desconecta a carteira simulada. Alterações na carteira exigem nova conexão. |

Os handlers representam entrada inválida com 400 ou 422, sessão inválida com 401, conflitos com 409 e falhas transitórias com 503 ou timeout. Pedidos de outra conta retornam 404, assim como recursos inexistentes. Os erros de formulário associam mensagens aos campos quando possível.

## Sessão, carrinho e pedidos

A sessão simulada dura uma hora e é recuperada após refresh. As rotas privadas validam a sessão antes de carregar e preservam o destino interno ao redirecionar para o login. Logout e troca de conta removem as consultas privadas e encerram a assinatura do usuário anterior. O mock guarda hashes das senhas e usa PBKDF2 com salt nas contas cadastradas e nas trocas de senha.

O carrinho do visitante e os carrinhos das contas têm armazenamento próprio. Na autenticação, a migração respeita o estoque e mantém o excedente no carrinho do visitante. A cotação REST é a referência para exibir totais e autorizar a revisão. Mudanças nos valores ou no estoque exigem que o usuário revise os dados atualizados.

Ao enviar o checkout, o cliente persiste a tentativa na aba por conta. Um timeout permite recuperar o mesmo pedido com a mesma chave e os mesmos dados. Reutilizar a chave com um conteúdo diferente retorna 409. Pedidos pendentes são acompanhados por REST e por eventos. Ao confirmar, o mock desconta as quantidades do snapshot do carrinho e conserva as demais. A confirmação usa os itens e valores congelados no pedido.

## Cache e eventos

O TanStack Query usa chaves com os parâmetros de catálogo, o recurso e, para dados privados, o identificador da conta. Por padrão, consultas ficam recentes por 30 segundos e falhas transitórias têm uma repetição. Uma consulta privada que recebe 401 durante uma sessão ativa encerra a sessão no `QueryCache` (`src/state/queryClient.ts`), limpando os dados da conta em um único ponto. Carrinho, cotação e carteiras usam as mesmas definições de consulta em `src/state/queries.ts`. O Axios recebe o sinal de cancelamento nas leituras de recursos. A leitura compartilhada de sessão pode ser reutilizada pelo roteador e pelos componentes durante a montagem. Mutations de favoritos alteram o cache de imediato e restauram o estado anterior caso a API falhe. Reenvios de pedidos usam a tentativa persistida.

| Evento | Efeito |
| --- | --- |
| `nft.updated` | Evento público. Invalida o catálogo, o detalhe afetado e a cotação ativa. O carrinho informa a alteração ao usuário. |
| `order.subscribe` | O cliente envia o ID do pedido ao mock. A inscrição é vinculada à conta e à validade da sessão. |
| `order.updated` | Evento privado. O cliente consulta o pedido correspondente por REST. Confirmação e recusa são estados terminais. |

`nft.updated` e `order.updated` carregam `id`, `resource` e `version`. O cliente descarta duplicatas e versões anteriores. Na reconexão, os recursos ativos são reconciliados com REST e os pedidos pendentes recuperam a inscrição. Enquanto a conexão estiver interrompida, o checkout informa o estado e usa consultas periódicas. Os listeners são liberados quando o efeito ou a sessão termina.

## Demonstração e interface

O MSW intercepta REST com Service Worker e WebSocket com `@mswjs/socket.io-binding`. A simulação Socket.IO usa o namespace padrão e transporte WebSocket. Cada aba tem seus próprios sockets e controles de latência e falha. O estado de contas e compras persiste no armazenamento do navegador. O mock foi feito para demonstração local ou em hospedagem estática por HTTPS. Carteiras, referências de transação e permissões são simuladas.

Em telas menores, filtros e navegação recolhem em painéis e o resumo de compra ocupa a largura disponível. A interface informa erros e mudanças em tempo real por texto. Skeletons reservam espaço enquanto os dados carregam e respeitam a preferência por movimento reduzido.

No celular, a ordenação fica junto dos filtros para liberar espaço entre o destaque e os cards. A tela de detalhe mantém as miniaturas da galeria acessíveis por teclado. No carrinho, a remoção tem um botão próprio e o pagamento mostra a carteira simulada, os dados do comprador e a etapa de revisão exigida pelo enunciado.

A fonte e as artes exportadas do Figma são empacotadas com o build. Os quatro retratos são reutilizados nos destaques, no catálogo e nas miniaturas. A galeria também usa os recortes horizontais exportados e oferece duas aproximações do retrato via CSS. O espaço reservado aparece quando o arquivo está indisponível.

Header e rodapé são compartilhados por todas as rotas. Itens do Figma fora do escopo (Criadores, Aprenda, links de ajuda e redes sociais) aparecem esmaecidos e marcados como "em breve". A newsletter informa que não está disponível na demonstração. Abaixo de 640px o rodapé mostra só a linha de direitos, como nos frames mobile.

Login e cadastro são modais sobre o catálogo, como no Figma. As rotas `/login` e `/register` são filhas de um layout sem path que mantém a Home montada ao fundo. Fechar com o X, o Esc ou o fundo volta ao catálogo. No celular o modal ocupa a tela inteira, seguindo os frames mobile. Desvios em relação ao layout:

- Os campos usam rótulos visualmente ocultos além do placeholder, para manter nomes acessíveis.
- No cadastro, "Nome de usuário" virou "Nome completo", porque o valor é o nome do colecionador exibido no perfil e no checkout.
- O botão do cadastro diz "Criar conta" em todos os tamanhos. O título mobile segue o Figma ("Criar perfil de colecionador").
- Google, Facebook e "Esqueceu a senha?" exibem um aviso de indisponibilidade em vez de simular sucesso.

A confirmação de pedido é um diálogo sobre fundo opaco, como no Figma. O recibo vem do snapshot salvo no pedido, inclusive a data (`createdAt`, adicionada ao contrato de `Order`). Os estados pendente, recusado, inexistente e de erro usam o mesmo diálogo. Fechar volta ao catálogo. Desvios em relação ao layout:

- O título "Pedido confirmado" fica visualmente oculto. O texto visível segue o Figma ("Seus NFTs agora estão na sua carteira").
- A coluna "Edições" mostra a edição junto da quantidade (`1/50 (x 1)`).
- O resumo inclui subtotal e desconto, além de taxa e total, para bater com a cotação da API.
- O ID da transação aparece abreviado, com o valor completo disponível para leitores de tela.
- "Ver no Etherscan" (ou Polygonscan) abre um painel de explorador simulado em vez de um link externo, porque a transação não existe na rede real.
- Os links "Continuar explorando" e "Voltar ao carrinho" foram acrescentados para dar saída ao fluxo.
- No celular o diálogo ocupa a tela inteira, já que não há frame mobile.

O carrinho segue o Figma: tabela no desktop, cartões e folha de resumo no celular. Desvios em relação ao layout:

- O título "Carrinho de NFTs" fica visualmente oculto no desktop, onde o Figma mostra só a trilha.
- Cada linha mostra o ID do token e também a edição, porque o mesmo NFT pode estar no carrinho em edições diferentes.
- "Desconto do lançamento" virou "Desconto", com o código do cupom aplicado, já que o desconto vem do cupom.
- No celular, a lixeira aparece em todos os itens, no canto superior direito.
- "Colecionadores também viram" lista os NFTs mais populares que não estão no carrinho, em um carrossel com rolagem nativa e indicadores de página.

O pagamento segue o Figma: formulário "Perfil do colecionador" em duas colunas e, à direita, "Seus NFTs", valores, "Carteira e rede" e a ação final. O pedido passou a registrar o aplicativo da carteira (`provider`: WalletConnect, MetaMask ou Coinbase Wallet) e os dados do colecionador (`collector`). O formulário e o mock de `POST /orders` usam a mesma validação (`utils/checkoutValidation.ts`). Desvios em relação ao layout:

- Código de indicação e Nome ENS têm asterisco no Figma, mas são opcionais: torná-los obrigatórios travaria a compra de quem não tem um. Quando preenchidos, são validados (4 a 12 letras ou números; 3 a 63 caracteres sem ".eth").
- Nome de usuário e nome do perfil vêm preenchidos a partir da conta, para o formulário abrir válido.
- "Endereço da carteira" é só leitura: o endereço vem da carteira cadastrada escolhida em "Tipo de carteira" (no celular, nos cartões de "Carteira conectada"). "Usar outra carteira?" e "Trocar carteira" levam à tela de carteiras.
- A conexão da carteira continua explícita ("Conectar carteira"), porque o enunciado pede a simulação de conexão, recusa e desconexão.
- O botão final diz "Revisar pagamento" e abre a etapa de revisão exigida pelo enunciado; a compra só é enviada em "Confirmar pagamento".
- O cupom é aplicado no carrinho; "Aplique aqui" leva até ele.
- No celular aparecem também os campos do perfil, ausentes no frame mobile, porque são obrigatórios. O total aparece uma vez por tamanho de tela (variante escolhida por media query), para não repetir o valor para leitores de tela.

O perfil segue o Figma: barra lateral "Meu perfil" (compartilhada com Carteiras) e um formulário único com dados, avatar e troca de senha. O contrato do perfil ganhou `username`, `ensName` e `walletNickname`; contas antigas recebem nome de usuário e apelido padrão. Nome de usuário em uso por outra conta retorna conflito (409), como o e-mail. Desvios em relação ao layout:

- Nome ENS tem asterisco no Figma, mas é opcional (como no pagamento) e só é validado quando preenchido. A caixa ".eth" é um sufixo fixo, sem menu, porque só existe uma opção.
- Um só botão "Salvar", como no Figma: ele salva os dados e, se algum campo de senha foi preenchido, também troca a senha. Uma nota explica que a senha fica como está quando os campos ficam vazios.
- Atividade, Lista de interesse, Ofertas, Arquivos baixados e Suporte aparecem esmaecidos e marcados como "em breve". No celular, a barra lateral vira uma faixa rolável acima do formulário.
- O avatar mostra a dica de formato e tamanho (PNG, JPEG ou WebP até 512 KB), ausente no layout.

Carteiras segue o Figma: mesma barra lateral do perfil e as seções "Carteira principal" e "Carteira secundária". A carteira ganhou `provider` ("Tipo de carteira", que vira o aplicativo padrão no pagamento) e `alias` ("ENS ou carteira secundária", opcional). Carteiras antigas recebem MetaMask e alias vazio. `DELETE /api/wallets/reserve` remove a secundária e desfaz a conexão simulada. Desvios em relação ao layout:

- O frame repete cinco campos do perfil (Nome de exibição, Nome do perfil, E-mail, Código de indicação, Nome ENS). Eles ficam só no Perfil, para cada dado ter uma única tela de edição.
- "ENS ou carteira secundária (opcional)" tem rótulo visível, além do placeholder do Figma.
- Sem carteira cadastrada, cada seção mostra o texto vazio do Figma e "Adicionar". "Igual à carteira principal" fica marcado quando não há secundária; quando há, ele pede confirmação antes de removê-la.
