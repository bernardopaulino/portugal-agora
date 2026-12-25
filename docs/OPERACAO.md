# Operação

Pôr o site em produção na Vercel e as tarefas que o mantêm vivo.

## Deploy (Vercel)

1. Importar o repositório na Vercel (deteta Next.js automaticamente).
2. Adicionar **Upstash Redis** a partir do Vercel Marketplace (cria `KV_REST_API_URL` e `KV_REST_API_TOKEN`).
3. Variáveis de ambiente: `NEXT_PUBLIC_SITE_URL`, `CONTACT_EMAIL` e, quando chegar, `FOGOS_API_KEY`. Opcional: `FIRMS_MAP_KEY` (chave gratuita da NASA FIRMS), para as deteções de satélite incluírem os Açores e a Madeira.
4. Em _Settings → Domains_, adicionar `portugalagora.pt` e `www.portugalagora.pt` e seguir as instruções de DNS no registo do domínio. Escolher um como principal (o outro redireciona) e usar **esse mesmo endereço** em `NEXT_PUBLIC_SITE_URL`: é o que aparece nos endereços canónicos, no sitemap e no `robots.txt`.
5. Confirmar em `https://portugalagora.pt/api/health` e `https://portugalagora.pt/api/health/sources`.
6. Notificações e histórico: gerar as chaves com `npx web-push generate-vapid-keys` e um segredo longo; na Vercel, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `CRON_SECRET` (produção) e um novo deploy; no GitHub, o secret `CRON_SECRET` (o mesmo valor) e a variável `TICK_ENABLED=true`.
7. Vigiar as fontes: criar um monitor externo sobre `/api/health/sources` (ver [Vigiar as fontes](#vigiar-as-fontes)). O GitHub Actions também o faz, mas só de tantas em tantas horas.
8. No [Google Search Console](https://search.google.com/search-console), validar o domínio e submeter o `sitemap.xml`.

## Tarefas agendadas (GitHub Actions)

**ISR writes (limite do plano Hobby).** A Vercel conta cada página guardada ou renovada pelo servidor em unidades de 8 KB. O site gasta zero no dia a dia:

- **Nenhuma página leva dados no HTML** nem usa `"use cache"` no servidor: as ~840 páginas são geradas no deploy com `revalidate: false` e nunca se renovam. Os dados chegam pelo browser (`useLiveState`).
- **As rotas com dados** (`/api/state`, `/api/weather`, `/api/forecast`, os feeds RSS e as imagens de partilha `opengraph-image`) usam `connection()` e guardam-se na CDN com `Cache-Control: s-maxage`, que não é ISR.
- **Endereços que não existem** (/wp-login.php, /lisboa/xyz…) vão todos para a mesma página 404 em cache (`/pt/404` ou `/en/404`), por regras de `rewrites` no `next.config.ts` (`lib/page-rules.ts`). Não há `proxy.ts`: corria em cada pedido de página e era ~2/3 do "Fluid Active CPU" do plano Hobby; as regras resolvem-se no encaminhamento da Vercel, sem função. O `tests/unit/page-rules.test.ts` confirma que as regras batem com `isKnownPage`. Com o Cache Components não há `dynamicParams = false`, e cada endereço inventado por um bot era gerado e guardado como ISR. Uma página nova tem de entrar em `isKnownPage` (`lib/routes.ts`).

**ISR reads (limite do plano Hobby: 1 milhão por mês).** Cada página servida da cache ISR conta em unidades de 8 KB, por isso o que pesa é o tamanho do HTML. O mapa plano aparece uma só vez em cada página (na inicial e nas dos distritos havia dois, um deles escondido por CSS: ~53 KB a mais por página). Para o mudar de sítio entre ecrãs usa-se CSS (`lg:contents` no espaço da cena), não uma segunda cópia.

Para confirmar depois de mexer nas páginas: `npm run build` e, no `.next/prerender-manifest.json`, todas as rotas devem ter `initialRevalidateSeconds: false`.

O repositório é público, por isso os workflows agendados não têm custo. Os cron da Vercel no plano Hobby só correm uma vez por dia.

- **Tick** (`lib/cron/tick.ts`, em `/api/cron/tick`): verifica as fontes em atraso, envia as notificações quando um tipo de aviso sobe de nível numa área do IPMA e junta um ponto ao histórico quando passaram 9 min desde o anterior (com o QStash de 4 em 4 min, um ponto a cada ~12 min; guardam-se 7 dias). Corre de três maneiras:
  - **Agendador externo, de 4 em 4 min** (o principal): mantém os dados frescos e as notificações a tempo mesmo com o site fechado. Os cron da Vercel no Hobby só correm uma vez por dia, por isso usa-se um serviço de fora, com o cabeçalho `Authorization: Bearer <CRON_SECRET>`:
    - **Upstash QStash** (o que está em uso): produto `portugal-agora-tick` na integração Upstash da Vercel (plano Free, região UE, sem conta nova). O plano grátis anunciado na Vercel é de 500 mensagens/dia, por isso o cron é `*/4 * * * *` (360/dia). Destino `https://portugalagora.pt/api/cron/tick`, cabeçalhos `Upstash-Method: GET`, `Upstash-Retries: 0` (a chamada seguinte vem 4 min depois) e `Upstash-Forward-Authorization: Bearer <CRON_SECRET>` (o QStash envia-o como `Authorization`). As chamadas veem-se em Logs; 401 = segredo diferente do da Vercel;
    - ou **cron-job.org**: um trabalho com o mesmo endereço e o cabeçalho `Authorization`.
  - O `CRON_SECRET` está marcado como sensível na Vercel e não se consegue ler. Para o trocar: gerar um novo e pô-lo na Vercel (com redeploy), no GitHub (`gh secret set CRON_SECRET`) e no _schedule_ do QStash.
  - **O próprio site**, depois de responder a `/api/state`, quando ninguém correu o tick nos últimos 9 min (o cadeado `tick:lock` é lido no mesmo MGET das fontes, sem comandos extra).
  - **`.github/workflows/tick.yml`** (de 10 em 10 min, com o `CRON_SECRET` e `TICK_ENABLED=true`), só como reforço: os agendamentos do GitHub atrasam ou nem correm.
- **Quota do Upstash** (500 mil comandos/mês no plano grátis): cada pedido a `/api/state` que passa a CDN é 1 comando (MGET); cada verificação de uma fonte são 2 (cadeado e metadados), mais 1 quando os dados mudam. Com o agendador de 4 em 4 min e o site sempre aberto numa região, são ~10 mil por dia (~300 mil por mês).
- **Vigiar as fontes** (`.github/workflows/sources.yml`): ver a secção seguinte.
- **Aquecer a cache** (`.github/workflows/warm-cache.yml`, só à mão): visita as páginas do sitemap e as imagens de partilha. Já quase não é preciso: as páginas não têm dados e as imagens renovam-se sozinhas na CDN ao fim de 15 min.

## Vigiar as fontes

`/api/health/sources` responde 200 quando está tudo bem e 503 quando uma fonte tem um problema. São dois casos diferentes (`lib/state/health.ts`):

- **o site não consegue ler a fonte** (`checkedAt` antigo): a fonte está em baixo ou o tick parou;
- **a fonte responde, mas parou de atualizar** (`frozen: true`): o ficheiro continua a chegar com 200 ou 304, mas a data dos dados (`dataAt`, do `Last-Modified`) passou o limite `maxDataAgeHours`. O Fogos.pt não envia essa data, por isso só conta o primeiro caso.

Quem avisa:

1. **Um monitor externo, de 5 em 5 min** (recomendado; por criar). Qualquer serviço que verifique um endereço e mande email serve, por exemplo o UptimeRobot, o Better Stack ou o cron-job.org. Configurar:
   - endereço `https://portugalagora.pt/api/health/sources`, método GET, sem cabeçalhos nem segredos;
   - avaria = qualquer resposta que não seja 200, em **duas verificações seguidas** (uma fonte pode falhar um minuto);
   - alerta por email, também quando recupera.
2. **O GitHub Actions** (`sources.yml`), como reforço: abre uma issue com a etiqueta `fonte-em-baixo` ao fim de duas falhas com 10 min de intervalo, e fecha-a quando tudo volta ao normal. O cron pede de 15 em 15 min, mas o GitHub adia muito os agendamentos: em dezembro de 2026 correu de 4 em 4 a 8 em 8 horas. Sozinho, não chega.

## Radar de chuva (RainViewer)

- **Condições.** A API gratuita é para projetos pessoais, educativos e comunitários pequenos, sem garantia de funcionar sempre, e pede uma ligação ao RainViewer junto do mapa (está nos créditos do mapa e por baixo dele). Se o site deixar de caber nisto, é preciso falar com eles.
- **Limite: 100 pedidos por minuto por endereço.** Cada pessoa pede as suas imagens: 2 a 4 ao abrir o radar e 14 a 28 para ver as 2 horas (medido de 360 a 2560 px de largura). O servidor faz no máximo 5 pedidos de 3 em 3 min, e só quando alguém tem o radar aberto.
- **Redis:** no máximo ~2 mil comandos por dia, com o radar sempre aberto em algum lado.
- **Não conta para o `/api/health/sources`:** é um extra. Quando falha, a página diz.
- **Se as cores mudarem**, a leitura falha de propósito (`Cor desconhecida no radar` nos logs) em vez de mostrar chuva errada: a tabela está em `lib/radar/scale.ts`.

## Rios (SNIRH)

- **Condições.** No rodapé do SNIRH: "É permitido o uso dos conteúdos deste site, desde que mencionada a sua fonte" (lido em dezembro de 2026). A fonte está em cada cartão e em `/fontes`.
- **Não é uma API documentada:** é o ficheiro CSV que o próprio site oferece. Um só pedido, de ~2 KB, traz todos os pontos, de 3 em 3 horas e só quando alguém abre uma página com rios. Pedir muitas estações em paralelo faz o servidor falhar (503).
- **As colunas vêm pela ordem do pedido, sem os nomes das estações.** Se o cabeçalho não for o esperado, a leitura falha de propósito (`O SNIRH não devolveu as colunas pedidas` nos logs) em vez de trocar dois rios.
- **O servidor recusa alguns clientes automáticos** (403). A 25 de dezembro de 2026 recusou os servidores da Vercel, na pré-visualização; de um computador em Portugal, respondia. O site identifica-se com o nome e o contacto (`lib/http/user-agent.ts`): o caminho é pedir acesso à APA, não mudar de nome nem de rede. Enquanto recusar, o cartão diz que não há medições.
- **Não conta para o `/api/health/sources`:** é um extra, como o radar.
- **InfoÁgua**, da mesma agência, tem os níveis à hora e os alertas de cheia em vigor, mas sem API nem condições de reutilização publicadas: por agora só há uma ligação para lá.
- **Porque não o GloFAS** (Copernicus, pelo Open-Meteo), que tem previsão: passou para a versão 5 a 9 de dezembro de 2026 e o Open-Meteo continuou a chamar-lhe versão 4. Os caudais mudaram de um dia para o outro (438 → 190 m³/s no Douro) e deixaram de se poder comparar com o histórico, que é da 4. Só volta a servir quando houver histórico da mesma versão.

## Erros no browser

Quando uma página falha a desenhar-se (`app/[lang]/error.tsx`, `app/global-error.tsx`), o browser envia a `/api/client-error` a mensagem, o caminho da página (sem a parte da pesquisa) e o `digest` do Next, e mais nada. Veem-se nos logs da Vercel, procurando `[erro no browser]`. O pedido é público: só aceita esses três campos, curtos e vindos do próprio site, e no máximo 20 por minuto em cada instância.
