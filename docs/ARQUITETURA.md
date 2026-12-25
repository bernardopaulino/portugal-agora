# Arquitetura

Como o Portugal Agora está organizado por dentro. Para começar a desenvolver, ver o [README](../README.md#desenvolvimento); para pôr em produção, [OPERACAO.md](OPERACAO.md).

## Stack

Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, Base UI (grupos de escolha), Zod 4, SWR, MapLibre GL 6, three e @react-three/fiber 9 (cena da página inicial e dos distritos, carregada depois do primeiro desenho, e vista 3D dos sismos; sem descodificadores em WebAssembly), letras Geist e Atkinson Hyperlegible Next, Upstash Redis, Vitest, Playwright + axe-core. Alojamento na Vercel (região `cdg1`, Paris).

## Fluxo dos dados

```
Browser ──(SWR, 60 s)──▶ CDN (30 s) ──▶ /api/state ──▶ getState()
                                                          │ 1 MGET ao Redis
                                                          ▼
                                    src:<fonte> (dados) + meta:<fonte> (horas, ETag)
                                                          │
                       responde logo ◀────────────────────┤
                                                          │ depois de responder (after()),
                                                          ▼ só as fontes em atraso
                                   refreshSource: cadeado lock:<fonte> (SET NX)
                                     ├─ fetchJsonIfChanged: If-None-Match / If-Modified-Since,
                                     │  timeout de 3 a 6 s, User-Agent identificável
                                     ├─ 304 ou igual → só meta:<fonte> (a hora da verificação)
                                     └─ novo → validação Zod, normalização, src:<fonte>

Agendador externo (QStash, 4 min) ──▶ /api/cron/tick: verifica as fontes em atraso, notificações, histórico
```

- **O Redis é a única cache de dados do servidor** (`lib/cache/source-store.ts`, `lib/sources/registry.ts`). Cada fonte é verificada ao seu ritmo (`every` em `lib/sources/loaders.ts`: 2 min para avisos, sismos e incêndios, até 1 h para o mar e as previsões), seja quantas forem as pessoas no site. Um pedido só espera pela fonte quando não há dados, ou quando são mais antigos do que `staleAfterMinutes`.
- **Não se usa `"use cache"` para os dados**: na Vercel essa cache vive na memória de cada instância e quase nunca é reaproveitada entre pedidos (medido em novembro de 2026: cada pedido voltava a ir às 8 fontes).
- **Se uma fonte falhar**, ficam os últimos dados, marcados "stale"; sem dados, "unavailable". Volta-se a tentar ao fim de 1 min.
- **Filtros que dependem da hora** (avisos terminados, sismos com mais de 7 dias) correm a cada leitura (`prune`), porque os dados ficam guardados até a fonte mudar.

- **As páginas são estáticas e não levam dados** (inicial, 4 temas, 3 páginas de texto, as 5 páginas de cada distrito e as dos concelhos, em cada idioma): são geradas no deploy e nunca renovadas. O browser vai buscar o estado ao `/api/state` (`useLiveState`, null até chegar; os mapas ficam a cinzento com `PENDING_STATE`) e renova-o a cada minuto. O pedido começa logo no `<head>` (`lib/state/early-fetch.ts`), em paralelo com o JavaScript. Entre páginas, o browser usa a cópia pedida de antemão (prefetch) durante 30 min (`staleTimes.static`), e um traço no topo (`NavigationProgress`) mostra que a página está a mudar. As imagens de partilha são geradas a pedido e ficam 15 min na CDN. Ver "ISR writes" em [OPERACAO.md](OPERACAO.md).
- **As APIs externas nunca são chamadas pelo browser.** O servidor agrega tudo, o que respeita os limites de cada fonte (uma verificação por período, não uma por visitante; a maioria é um 304 sem corpo). A exceção são as imagens dos mapas: OpenFreeMap, Mapterhorn (relevo) e RainViewer (radar), e só quando se veem.
- **Radar de chuva** (`lib/radar/`): o RainViewer só dá imagens já pintadas. Como cada intensidade tem a sua cor, lê-se cada píxel (`scale.ts`), tiram-se os ecos dos parques eólicos (`clutter.ts`) e pinta-se com as cores do site. O mesmo código corre no servidor, que lê quatro imagens e resume a chuva por distrito, e no browser, que as desenha (`components/map/radar-tiles.ts`, um protocolo do MapLibre): o mapa e o texto nunca se contradizem. O PNG é lido à mão (`png.ts`) porque alguns browsers alteram de propósito os píxeis lidos de um canvas.
- **As horas do IPMA são UTC sem sufixo** (confirmado no código do próprio site do IPMA) e são mostradas na hora local de cada região.

## Idiomas

Todas as páginas vivem em `app/[lang]/`, com um layout raiz por idioma. As regras de endereços do `next.config.ts` (`lib/page-rules.ts`, sem proxy: resolvem-se no encaminhamento da Vercel, sem gastar CPU) reescrevem os endereços sem prefixo para `/pt` (sem mudar o endereço no browser) e redirecionam `/pt/...` para o endereço sem prefixo, para cada página ter um só endereço público.

- Todo o texto do site está em `lib/i18n/dictionaries/` (`pt.ts` e `en.ts`); as frases com números são funções.
- `lib/i18n/terms.ts` traduz o vocabulário fixo que vem das fontes.
- O botão PT | EN é um `<a>` e não um `<Link>`: mudar de layout raiz obriga a carregar a página de novo.

## Camadas

```
data  ←  lib  ←  components  ←  app
```

Cada camada só importa das que estão à sua esquerda, e o ESLint (`eslint.config.mjs`) falha se não for assim:

- **`data/`**: tabelas estáticas, sem lógica do site.
- **`lib/`**: lógica sem interface, em funções puras sempre que possível: o que se calcula a partir do estado (níveis, marcadores, temas, frases), as contas dos mapas e da cena 3D (só números, sem three nem MapLibre), as fontes, a cache e os hooks do browser. As cores vêm dos componentes e entram como parâmetro.
- **`components/`**: a interface. Os componentes grandes são pastas (`map/live-map/`, `map/quake-depth/`, `scene/portugal-scene/`) com um `index.tsx` que só compõe e um ficheiro por peça ou por hook.
- **`app/`**: só rotas. Cada página lê os parâmetros, gera os metadados e monta uma vista de `components/views/`.

Entre pastas importa-se sempre com o alias `@/` (nunca `../`), para um ficheiro poder mudar de sítio sem partir os imports.

## Estrutura

```
app/                      só rotas: páginas finas que montam uma vista, APIs, sitemap, robots, manifest, ícones
  globals.css             importa styles/: tokens (cores, letras, nos dois temas), base, utilitários, movimento
  [lang]/                 todas as páginas, em pt e en
    avisos/ incendios/ sismos/ risco/      páginas nacionais de cada tema (+ rss/)
    [distrito]/           resumo do distrito (generateStaticParams)
      avisos/ incendios/ sismos/ risco/    páginas do tema no distrito (+ rss/)
      [concelho]/         página de cada concelho
    emergencia/ fontes/ privacidade/ sobre/
    error.tsx             quando uma página falha (global-error.tsx, se falhar o layout)
  api/
    state/                estado agregado do país
    sources/[id]/         dados normalizados de uma fonte (transparência/depuração)
    weather/ forecast/ clima/ hotspots/ radar/ rivers/    tempo, previsões, clima, satélite, radar
                          e rios, à parte
    history/              histórico de avisos e incêndios
    push/                 subscrições das notificações
    client-error/         regista os erros das páginas (sem dados de quem os viu)
    cron/tick/            chamado pelo agendador externo (QStash)
    health/               estado do serviço; health/sources/ dá 200 ou 503 para a monitorização
lib/page-rules.ts         idioma na raiz (pt) ou em /en e 404 em cache (regras do next.config)

components/
  views/                  uma vista por página: home, topic, district, district-topic, concelho,
                          sources/ (pt e en), emergency, privacy, about
  boletim/                boletim nacional e do distrito, mapa SVG, previsão, cabeçalho das páginas
  cards/                  listas de avisos, incêndios, sismos, risco, ar e UV, chuva e seca, rios
  concelho/               peças só da página do concelho (mapa, resumo)
  home/                   página inicial imersiva, painéis de cada tema e "o meu sítio"
  history/                histórico do último ano
  map/                    painel do mapa (detalhe, legenda, controlos) e as duas vistas:
    live-map/             mapa MapLibre: instância, camadas, vista 3D, enquadramento
    quake-depth/          sismos em 3D por profundidade: câmara, crosta, marcas, etiquetas
  scene/portugal-scene/   cena three.js de Portugal: distritos, incêndios, sismos, câmara por secção
  layout/                 cabeçalho e menu, seletor, pesquisa, logótipo, rodapé, tema, "perto de mim", offline
  status/                 secções, severidade, atribuição de fontes, hora relativa
  push/ motion/ seo/      botão das notificações, transições, JSON-LD

lib/                      lógica sem interface (ver "Camadas")
  config/                 site.ts (URL e nome), env.ts (variáveis validadas com Zod), fonts.ts (next/font)
  sources/                um adaptador por fonte + loaders com cache + registry
  state/                  o estado do país e o que se calcula dele:
                          aggregate (agregação), levels (o nível mostrado), markers (pictogramas),
                          warnings (agrupar avisos), topics (linhas de cada tema),
                          bulletin (títulos e legendas), timing (em vigor ou previsto),
                          health (fontes em baixo ou paradas), district, concelho
  map/                    contas do mapa: dados, camadas, cores, seleção, câmara, e as da vista
                          3D dos sismos (quake-depth-*)
  radar/                  radar de chuva: ler as imagens, tirar ecos falsos, resumir por distrito
  rivers/                 rios: quão raro é um caudal e que rios passam em cada sítio
  scene/                  contas da cena 3D: planos de câmara por secção, relevo, camadas, temas
  cache/                  armazém das fontes no Redis e verificação do Redis para o /api/health
  cron/                   o que corre a cada tick: fontes em atraso, notificações, histórico
  history/ push/          histórico no Redis; deteção de mudanças e envio das notificações
  search/ errors/         pesquisa de sítios pelo nome; registo dos erros do browser
  feeds/                  RSS de cada tema
  hooks/                  hooks do browser (estado ao vivo, tempo, previsão do concelho,
                          histórico, WebGL)
  i18n/                   idiomas, dicionários (dictionaries/pt.ts e en.ts), termos, metadados
  og/                     imagens de partilha (opengraph-image)
  geo/ time/ http/        geometria e projeção, datas em pt-PT e en-GB, fetch robusto
  motion/                 animações de entrada
  routes.ts               distrito e tema a partir do endereço; página de cada tema
  selection.ts            o que está selecionado num mapa ou numa lista
  utils.ts                cn(): junta classes do Tailwind sem conflitos

data/                     tabelas estáticas: distritos, concelhos (DICO), locais de previsão,
                          áreas de aviso das ilhas, sedes e altitudes, tipos de tempo, rios,
                          formas do mapa (alguns gerados por scripts/data/)
assets/fonts/             letras das imagens de partilha (Barlow Semi Condensed, Atkinson Hyperlegible Next; OFL)
public/                   sw.js (service worker), geo/ (CAOP 2025, GeoJSON; nomes da pesquisa),
                          icons/, fontes/ (logótipos)

scripts/
  data/                   geradores de data/ e public/geo/ (correr à mão quando muda a CAOP ou o IPMA)
  ci/                     chamados pelo GitHub Actions: check-sources, warm-cache
  install/                postinstall: copia o worker do MapLibre para public/maplibre

tests/
  unit/                   Vitest, uma pasta por pasta de lib/ (sources/, state/, map/, scene/, ...)
  fixtures/               respostas reais das APIs, usadas pelos testes
  e2e/                    Playwright + auditoria de acessibilidade, em computador e telemóvel,
                          um ficheiro por funcionalidade (E2E_PORT muda a porta, 3100 por omissão)

docs/                     arquitetura, funcionalidades, operação e capturas de ecrã
```

### Onde pôr código novo

- **Uma página nova**: a rota em `app/[lang]/...` só lê os parâmetros, gera os metadados e monta uma vista; a vista vai para `components/views/`.
- **Uma peça usada em várias páginas** vai para a pasta do seu domínio (`cards/`, `boletim/`, `map/`...). Uma peça de uma só página fica junto das outras dessa página (como `components/concelho/`).
- **Um componente que cresce** (mais de ~300 linhas) passa a pasta: `index.tsx` só compõe, cada peça e cada hook no seu ficheiro, e as contas vão para `lib/`.
- **Lógica sem interface** vai para `lib/`, na pasta do domínio, com o teste em `tests/unit/` na pasta com o mesmo nome. Se um componente precisa de uma regra (o nível de um distrito, os marcadores do mapa…), procura-a primeiro em `lib/state/` em vez de a escrever de novo.
- **Efeitos do React**: sem `eslint-disable` para as dependências; o que um efeito lê sem dever reagir a isso vai num `useEffectEvent`.
- **Uma fonte de dados nova**: o adaptador em `lib/sources/`, o loader em `lib/sources/loaders.ts`, o registo em `lib/sources/registry.ts` e o teste em `tests/unit/sources/` com uma resposta real em `tests/fixtures/`.
- **Imports**: `@/...` entre pastas, `./...` só dentro da mesma pasta.

## Acrescentar ou mudar texto

Todo o texto do site está em `lib/i18n/dictionaries/`: `pt.ts` (a referência), `en.ts` e as ajudas de gramática em `grammar.ts`. Ao acrescentar uma frase, acrescenta-a nos dois idiomas: o tipo do dicionário inglês é o do português, por isso o TypeScript avisa se faltar alguma.

## Regenerar os limites administrativos

Os ficheiros em `public/geo/` foram gerados a partir dos GeoPackages oficiais da CAOP 2025 (DGT), simplificados com `geopandas` (tolerância de 400 m para os distritos, 150 m para as ilhas e 250 m para os concelhos). Quando sair uma nova CAOP, basta repetir o processo com os ficheiros novos e depois correr `node scripts/data/build-map-shapes.mjs`, que gera as formas do mapa do boletim e do logótipo (`data/map-shapes.ts`). Nos Açores, o script aproxima os três grupos de ilhas (encolhe o mar entre eles) para as ilhas caberem maiores na caixa; a mesma conversão é usada para pôr os sismos no sítio certo.

## Regenerar os nomes da pesquisa

`public/geo/localidades.json` tem as freguesias e localidades de cada concelho, do [GeoNames](https://www.geonames.org) (CC BY 4.0). O script deixa de fora os sítios que o GeoNames põe no concelho errado (confirma com os contornos da CAOP) e junta uns quantos que lhe faltam. Quando mudarem as freguesias, descarregar e abrir https://download.geonames.org/export/dump/PT.zip e correr:

```bash
node scripts/data/build-localities.mjs caminho/para/PT.txt
```

## Regenerar as tabelas do radar

O resumo da chuva por distrito precisa de saber a que distrito pertence cada píxel das imagens (`data/radar-grid.ts`, a partir de `public/geo/distritos.json`; refazer com uma CAOP nova), e o filtro dos ecos falsos, de onde há turbinas eólicas (`data/wind-farms.ts`, do OpenStreetMap; refazer de tempos a tempos, quando houver parques novos). O pedido a fazer ao Overpass está no início do segundo script:

```bash
node scripts/data/build-radar-grid.mjs
node scripts/data/build-wind-farms.mjs caminho/para/turbinas.json
```

## Regenerar os limites dos rios

`data/rivers.ts` tem os pontos onde a Agência Portuguesa do Ambiente mede o caudal, os concelhos ribeirinhos de cada um e os caudais a partir dos quais está acima do normal, calculados com o histórico do próprio ponto. Correr uma vez por ano, em outubro, quando acaba o ano hidrológico. Um ponto com menos de 15 anos completos, ou com falhas no último ano, faz o script parar sem escrever nada:

```bash
node scripts/data/build-rivers.mjs
```

## Regenerar o índice do relevo

A Mapterhorn responde 404 aos tiles só de mar, e o browser mostra cada 404 como um erro na consola. Por isso o mapa só pede os tiles que existem, segundo `public/geo/relief-tiles.json` (os tiles com relevo à volta de Portugal, ao zoom 12, gerados a partir do índice de cobertura público da Mapterhorn), e usa um tile plano para o resto. Quando a Mapterhorn acrescentar fontes:

```bash
npm install --no-save pmtiles && node scripts/data/build-relief-index.mjs
```
