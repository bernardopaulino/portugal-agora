# Arquitetura

Como o Portugal Agora está organizado por dentro. Para começar a desenvolver, ver o [README](../README.md#desenvolvimento); para pôr em produção, [OPERACAO.md](OPERACAO.md).

## Stack

Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Zod 4, SWR, MapLibre GL 6, three e @react-three/fiber 9 (cena da página inicial e dos distritos, carregada depois do primeiro desenho, e vista 3D dos sismos; sem descodificadores em WebAssembly), letras Geist e Atkinson Hyperlegible Next, Upstash Redis, Vitest, Playwright + axe-core. Alojamento na Vercel (região `cdg1`, Paris).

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
- **As APIs externas nunca são chamadas pelo browser.** O servidor agrega tudo, o que respeita os limites de cada fonte (uma verificação por período, não uma por visitante; a maioria é um 304 sem corpo).
- **As horas do IPMA são UTC sem sufixo** (confirmado no código do próprio site do IPMA) e são mostradas na hora local de cada região.

## Idiomas

Todas as páginas vivem em `app/[lang]/`, com um layout raiz por idioma. O `proxy.ts` reescreve os endereços sem prefixo para `/pt` (sem mudar o endereço no browser) e redireciona `/pt/...` para o endereço sem prefixo, para cada página ter um só endereço público.

- Todo o texto do site está em `lib/i18n/dictionaries/` (`pt.ts` e `en.ts`); as frases com números são funções.
- `lib/i18n/terms.ts` traduz o vocabulário fixo que vem das fontes.
- O botão PT | EN é um `<a>` e não um `<Link>`: mudar de layout raiz obriga a carregar a página de novo.

## Estrutura

```
app/                      só rotas: páginas finas que montam uma vista, APIs, sitemap, robots, manifest, ícones
  [lang]/                 todas as páginas, em pt e en
    avisos/ incendios/ sismos/ risco/      páginas nacionais de cada tema (+ rss/)
    [distrito]/           resumo do distrito (generateStaticParams)
      avisos/ incendios/ sismos/ risco/    páginas do tema no distrito (+ rss/)
      [concelho]/         página de cada concelho
    emergencia/ fontes/ privacidade/ sobre/
  api/
    state/                estado agregado do país
    sources/[id]/         dados normalizados de uma fonte (transparência/depuração)
    weather/ forecast/ clima/ hotspots/    tempo, previsões, clima e satélite, pedidos à parte
    history/              histórico de avisos e incêndios
    push/                 subscrições das notificações
    cron/tick/            chamado pelo agendador externo (QStash)
    health/               estado do serviço; health/sources/ dá 200 ou 503 para a monitorização
proxy.ts                  idioma na raiz (pt) ou em /en

components/
  views/                  uma vista por tipo de página: home, topic, district, district-topic, concelho
  boletim/                boletim nacional e do distrito, mapa SVG, previsão, cabeçalho das páginas
  cards/                  listas de avisos, incêndios, sismos, risco, ar e UV, chuva e seca
  concelho/               peças só da página do concelho (mapa, resumo)
  home/                   página inicial imersiva e "o meu sítio"
  history/                histórico do último ano
  map/                    mapa MapLibre, camadas e vista 3D dos sismos
  scene/                  cena three.js de Portugal
  layout/                 cabeçalho e menu, seletor, logótipo, rodapé, tema, "perto de mim", offline
  status/                 secções, severidade, atribuição de fontes, hora relativa
  push/ motion/ seo/      botão das notificações, transições, JSON-LD
  ui/                     primitivas do shadcn/ui

lib/                      lógica sem interface (os componentes importam daqui, nunca o contrário)
  config/                 site.ts (URL e nome), env.ts (variáveis validadas com Zod), fonts.ts (next/font)
  sources/                um adaptador por fonte + loaders com cache + registry
  state/                  agregação, boletim e frases ("no Porto e em Viana do Castelo")
  cache/                  armazém das fontes no Redis e verificação do Redis para o /api/health
  cron/                   o que corre a cada tick: fontes em atraso, notificações, histórico
  history/ push/          histórico no Redis; deteção de mudanças e envio das notificações
  feeds/                  RSS de cada tema
  hooks/                  hooks do browser (estado ao vivo, tempo, WebGL)
  i18n/                   idiomas, dicionários, tradução de termos, metadados
  og/                     imagens de partilha (opengraph-image)
  geo/ time/ http/        geometria e projeção, datas em pt-PT e en-GB, fetch robusto
  motion/                 animações de entrada
  routes.ts               distrito e tema a partir do endereço
  utils.ts                cn() (caminho exigido pelo shadcn, ver components.json)

data/                     tabelas estáticas: distritos, concelhos (DICO), locais de previsão,
                          tipos de tempo, formas do mapa (alguns gerados por scripts/data/)
assets/fonts/             letras das imagens de partilha (Barlow Semi Condensed, Atkinson Hyperlegible Next; OFL)
public/                   sw.js (service worker), geo/ (CAOP 2025, GeoJSON), icons/, fontes/ (logótipos)

scripts/
  data/                   geradores de data/ e public/geo/ (correr à mão quando muda a CAOP ou o IPMA)
  ci/                     chamados pelo GitHub Actions: check-sources, warm-cache
  install/                postinstall: copia o worker do MapLibre para public/maplibre

tests/
  unit/                   Vitest, uma pasta por pasta de lib/ (sources/, state/, geo/, ...)
  fixtures/               respostas reais das APIs, usadas pelos testes
  e2e/                    Playwright + auditoria de acessibilidade, em computador e telemóvel

docs/                     arquitetura, funcionalidades, operação e capturas de ecrã
```

### Onde pôr código novo

- **Uma página nova**: a rota em `app/[lang]/...` só lê os parâmetros, gera os metadados e monta uma vista; a vista vai para `components/views/`.
- **Uma peça usada em várias páginas** vai para a pasta do seu domínio (`cards/`, `boletim/`, `map/`...). Uma peça de uma só página fica junto das outras dessa página (como `components/concelho/`).
- **Lógica sem interface** vai para `lib/`, na pasta do domínio; `lib/` não importa de `components/`.
- **Uma fonte de dados nova**: o adaptador em `lib/sources/`, o loader em `lib/sources/loaders.ts`, o registo em `lib/sources/registry.ts` e o teste em `tests/unit/sources/` com uma resposta real em `tests/fixtures/`.
- **Imports**: `@/...` entre pastas, `./...` só dentro da mesma pasta.

## Acrescentar ou mudar texto

Todo o texto do site está em `lib/i18n/dictionaries/`: `pt.ts` (a referência), `en.ts` e as ajudas de gramática em `grammar.ts`. Ao acrescentar uma frase, acrescenta-a nos dois idiomas: o tipo do dicionário inglês é o do português, por isso o TypeScript avisa se faltar alguma.

## Regenerar os limites administrativos

Os ficheiros em `public/geo/` foram gerados a partir dos GeoPackages oficiais da CAOP 2025 (DGT), simplificados com `geopandas` (tolerância de 400 m para os distritos, 150 m para as ilhas e 250 m para os concelhos). Quando sair uma nova CAOP, basta repetir o processo com os ficheiros novos e depois correr `node scripts/data/build-map-shapes.mjs`, que gera as formas do mapa do boletim e do logótipo (`data/map-shapes.ts`). Nos Açores, o script aproxima os três grupos de ilhas (encolhe o mar entre eles) para as ilhas caberem maiores na caixa; a mesma conversão é usada para pôr os sismos no sítio certo.

## Regenerar o índice do relevo

A Mapterhorn responde 404 aos tiles só de mar, e o browser mostra cada 404 como um erro na consola. Por isso o mapa só pede os tiles que existem, segundo `public/geo/relief-tiles.json` (os tiles com relevo à volta de Portugal, ao zoom 12, gerados a partir do índice de cobertura público da Mapterhorn), e usa um tile plano para o resto. Quando a Mapterhorn acrescentar fontes:

```bash
npm install --no-save pmtiles && node scripts/data/build-relief-index.mjs
```
