import { ipmaAreaLabel, type District } from "@/data/districts";
import type { RiverSite } from "@/data/rivers";
import { zonePhrase, zonePhrases } from "@/data/warning-areas";
import type { Locale } from "@/lib/i18n/locales";
import type { RainLevel } from "@/lib/radar/scale";
import type { RiverLevel } from "@/lib/rivers/level";

import { joinWith, ofPlace, plural, ptCapital, ptInArea } from "./grammar";

type LevelKey = "none" | "yellow" | "orange" | "red";
type BadgeKey = LevelKey | "info" | "unknown";

type RiverName = Pick<RiverSite, "river" | "riverEn" | "place" | "inPlace" | "dam">;

/**
 * O dicionário português. É a referência: o tipo `Dictionary` é o dele, e
 * o inglês (en.ts) tem de ter as mesmas frases, com os mesmos argumentos.
 */
export const pt = {
  locale: "pt" as Locale,
  site: {
    tagline: "O estado do país, agora.",
    description:
      "Avisos meteorológicos, sismos, incêndios e qualidade do ar em Portugal, num só sítio, a partir de fontes oficiais.",
    ogAlt: "Estado atual de Portugal: avisos, incêndios e sismos",
    wholeCountry: "Todo o país",
    /** Imagem de partilha: a hora dos dados e a linha das fontes. */
    ogDataFrom: (day: string, month: string, time: string) =>
      `Dados de ${day} de ${month}, às ${time}`,
    ogSources: "portugalagora.pt. Dados do IPMA, Fogos.pt e Open-Meteo.",
  },
  nav: {
    label: "Secções",
    overview: "Resumo",
    warnings: "Avisos",
    fires: "Incêndios",
    quakes: "Sismos",
    riskAir: "Risco e ar",
    /** Nomes curtos dos separadores em telemóveis, para os cinco caberem a 360 px. */
    short: {
      overview: "Resumo",
      warnings: "Avisos",
      fires: "Incêndios",
      quakes: "Sismos",
      riskAir: "Risco",
    },
    skip: "Saltar para o conteúdo",
    home: "Portugal Agora, página inicial",
    pageSections: "Secções da página",
  },
  header: {
    pickDistrict: "Escolher distrito ou região",
    wholeCountry: "Todo o país",
    mainland: "Continente",
    autonomous: "Regiões autónomas",
    concelhosOf: (inPlace: string) => `Concelhos ${inPlace}`,
    nearMe: "Perto de mim",
    /** Abaixo de 400 px, para a escolha do distrito caber ao lado. */
    nearMeShort: "Perto",
    locating: "A localizar…",
    geoUnsupported:
      "Este dispositivo não permite obter a localização. Escolha o distrito na lista.",
    geoOutside: "Parece estar fora de Portugal. Escolha o distrito na lista.",
    geoFailed: "Não foi possível identificar o distrito. Escolha-o na lista.",
    geoDenied: "Sem acesso à localização. Pode escolher o distrito na lista.",
    geoApprox: (km: number) =>
      `Este dispositivo só sabe a localização aproximada (cerca de ${km} km). Em que concelho está?`,
    geoCancel: "Fechar",
    nearCheckLabel: "Confirmar o concelho",
    nearCheck: (name: string) => `Pela localização deste dispositivo, está em ${name}. É aqui?`,
    nearCheckYes: "Sim, é aqui",
    nearCheckOther: "Não, estou em:",
    theme: "Tema",
    themeNames: { system: "automático", light: "claro", dark: "escuro" },
    themeButton: (current: string) => `Tema: ${current}. Mudar tema`,
    language: "Idioma",
    otherLanguage: "English",
    otherLanguageShort: "EN",
    offline: "Sem ligação à internet. Está a ver os últimos dados guardados.",
  },
  emergency: {
    badDay: "Hoje há aviso vermelho ou um incêndio importante.",
    whatToDo: "O que fazer",
    before: "Em emergência, ligue",
    after: ". Este site é informativo e não substitui as autoridades.",
  },
  footer: {
    about:
      "Informação oficial reunida num só sítio. Não é uma fonte oficial nem substitui a Proteção Civil. Em emergência, ligue 112.",
    data: "Dados",
    links: "Rodapé",
    emergency: "Em caso de emergência",
    sources: "Fontes e como lemos os dados",
    privacy: "Privacidade",
    project: "Sobre o projeto",
  },
  levels: {
    none: "Sem aviso",
    yellow: "Amarelo",
    orange: "Laranja",
    red: "Vermelho",
    info: "Informação",
    unknown: "Sem dados",
  } satisfies Record<BadgeKey, string>,
  levelAdjective: {
    none: "verde",
    yellow: "amarelo",
    orange: "laranja",
    red: "vermelho",
  } satisfies Record<LevelKey, string>,
  /** A pesquisa de sítios pelo nome (a lupa do cabeçalho). */
  search: {
    open: "Procurar um sítio",
    title: "Procurar um sítio",
    label: "Nome do concelho, da freguesia ou da localidade",
    placeholder: "Por exemplo, Ericeira",
    hint: "Escreva o nome de um distrito, concelho, freguesia ou localidade. As freguesias e localidades abrem a página do seu concelho.",
    loading: "A carregar a lista das localidades…",
    none: "Nenhum sítio com esse nome. Veja se está bem escrito ou procure pelo concelho.",
    noneYet:
      "Nenhum concelho ou distrito com esse nome, e não foi possível carregar a lista das localidades. Se procura uma freguesia ou localidade, escreva o nome do concelho.",
    /** Quando um nome se repete em muitos concelhos. */
    many: (count: number) =>
      `${count} resultados. Junte o nome do concelho para encontrar logo o seu.`,
    results: "Resultados",
    close: "Fechar a pesquisa",
    district: "Distrito",
    region: "Região autónoma",
    concelho: (district: string) => `Concelho, ${district}`,
    /** Onde fica uma freguesia ou localidade: "Mafra, Lisboa"; "Porto" quando os dois são iguais. */
    locality: (concelho: string, district: string) =>
      concelho === district ? concelho : `${concelho}, ${district}`,
  },
  /** Observações da estação do IPMA mais próxima da capital (página do distrito). */
  observed: {
    heading: "Tempo agora",
    station: (name: string, time: string) => `Estação ${name}, observado às ${time}.`,
    temperature: "Temperatura",
    wind: "Vento",
    humidity: "Humidade",
    rain: "Chuva na última hora",
    windFrom: (kmh: string, dir: string) => `${kmh}\u00a0km/h de ${dir}`,
    calm: "Calmo",
  },
  /** Previsão do estado do mar do IPMA (distritos com costa). */
  sea: {
    heading: "Estado do mar",
    day: "Dia",
    waves: "Ondas",
    swell: "Ondulação",
    water: (temperature: string) => `água a ${temperature}`,
    swellFrom: (dir: string) => `de ${dir}`,
    note: "Previsão do IPMA para a costa: altura significativa das ondas, direção e período da ondulação e temperatura da água do mar.",
  },
  /** Direções do IPMA (N, NE…) por extenso. */
  compass: {
    N: "norte",
    NE: "nordeste",
    E: "leste",
    SE: "sudeste",
    S: "sul",
    SW: "sudoeste",
    W: "oeste",
    NW: "noroeste",
  } as Record<string, string>,
  /** Notificações de avisos (web push) na página de cada distrito. */
  push: {
    title: (name: string, level: string) => `${name}: aviso ${level}`,
    /** Os termos do IPMA pedem que a fonte seja sempre referida, também nas notificações. */
    source: "Fonte: IPMA.",
    fireTitle: (place: string) => `Incêndio importante: ${place}`,
    fireBody: (status: string, operatives: number, inPlace: string) =>
      `${status.charAt(0).toUpperCase()}${status.slice(1)}, ${plural(operatives, "operacional", "operacionais")}, ${inPlace}.`,
    fireSource: "Fonte: Fogos.pt (ANEPC).",
    quakeTitle: (magnitude: string) => `Sismo sentido, magnitude ${magnitude}`,
    quakeBody: (place: string, time: string) => `${place}, às ${time}.`,
    extras: "Também",
    extraFires: "Incêndios importantes",
    extraQuakes: "Sismos sentidos",
    extrasNote:
      "Incêndios que a ANEPC assinala como importantes ou com 50 ou mais operacionais, e sismos sentidos no distrito. Uma notificação por ocorrência.",
    testTitle: "Portugal Agora: notificação de teste",
    testBody: (inPlace: string) =>
      `As notificações estão a funcionar. Quando o IPMA subir um aviso ${inPlace}, recebe uma assim.`,
    test: "Enviar notificação de teste",
    testSent: "Enviada. Deve chegar dentro de segundos.",
    testWait: "Já enviámos uma há pouco. Tente daqui a um minuto.",
    testFailed: "Não foi possível enviar. Desative e volte a ativar as notificações.",
    heading: "Notificações",
    intro: (inPlace: string) =>
      `Receba uma notificação neste dispositivo quando o IPMA emitir um aviso novo, ou subir um que já existe, ${inPlace}.`,
    /** As zonas de aviso das ilhas, para escolher só as que interessam. */
    zones: "Zonas",
    /** Junta-se ao aviso novo, porque a notificação nova substitui a anterior. */
    still: (warnings: string) => `Continua: ${warnings}`,
    enable: "Ativar notificações",
    disable: "Desativar notificações",
    on: (inPlace: string) => `Notificações ativas para os avisos ${inPlace}.`,
    threshold: "Avisar a partir de",
    working: "A tratar…",
    denied:
      "As notificações estão bloqueadas neste browser. Pode desbloqueá-las nas definições do site.",
    unsupported:
      "Este browser não suporta notificações. No iPhone e no iPad, adicione primeiro o site ao ecrã principal.",
    error: "Não foi possível guardar a escolha. Tente de novo daqui a pouco.",
    privacy:
      "Guardamos só o endereço técnico de notificação deste browser, os distritos (nas ilhas, também as zonas) escolhidos, o nível e se quer incêndios e sismos. Ao desativar, apagamos tudo.",
  },
  /** Histórico dos últimos 7 dias (avisos e incêndios). */
  history: {
    heading: "Últimos 7 dias",
    headingDay: "Últimas 24 horas",
    ranges: { day: "24 h", week: "7 dias" },
    range: "Período",
    starting:
      "O histórico começou a ser registado há pouco; fica mais completo com o passar das horas.",
    since: (when: string) => `Registado desde ${when}.`,
    calm: "sem aviso",
    noData: "sem dados",
    during: (level: string, time: string) => `${level} durante ${time}`,
    yearHeading: "Último ano",
    yearDistrict: "Distrito",
    yearCounts: (yellow: number, orange: number, red: number) =>
      `Dias com aviso: ${plural(yellow, "amarelo", "amarelos")}, ${plural(orange, "laranja", "laranja")}, ${plural(red, "vermelho", "vermelhos")}.`,
    yearAria: (yellow: number, orange: number, red: number, known: number) =>
      `Calendário dos avisos: em ${plural(known, "dia", "dias")} com dados, ${yellow} com aviso amarelo, ${orange} laranja e ${red} vermelho, como nível mais alto do dia.`,
    yearNote: (since: string, days: number) =>
      `Cada quadrado é um dia, com o aviso mais alto desse dia. Registado desde ${since} (${plural(days, "dia", "dias")}).`,
    firesHeading: "Incêndios ativos",
    firesSummary: (now: number, max: number, when: string) =>
      `Agora ${now}; no período, o máximo foi ${max} (${when}).`,
    firesAria: (n: number) => `${n} ${n === 1 ? "incêndio ativo" : "incêndios ativos"}`,
    days: (n: number) => `${n} d`,
    hours: (n: number) => `${n} h`,
    minutes: (n: number) => `${n} min`,
  },
  /** Pontos de calor por satélite (NASA FIRMS). */
  hotspots: {
    title: "Deteções de satélite (últimas 24 h)",
    intro:
      "Pontos de calor vistos pelos satélites da NASA. Não são incêndios confirmados: também aparecem queimadas, fábricas e outras fontes de calor.",
    count: (n: number) => `${n} ${n === 1 ? "deteção" : "deteções"}`,
    latest: (when: string) => `a última ${when}`,
    nearFire: "perto de uma ocorrência do Fogos.pt",
    unknownPlace: "Local por confirmar",
    none: "Sem deteções de calor por satélite nas últimas 24 horas.",
    down: "As deteções de satélite estão indisponíveis de momento.",
    islandsUncovered: "As deteções de satélite ainda não incluem os Açores e a Madeira.",
    note: "Fonte: NASA FIRMS (satélites NOAA-20 e NOAA-21, VIIRS). Cada passagem chega com cerca de 3 horas de atraso.",
  },
  /** Chuva e seca por concelho (IPMA, só continente). */
  climate: {
    title: "Chuva e seca",
    rainTotal: (total: string, days: number, wettest: string | null, when: string | null) =>
      `Nos últimos ${days} dias choveu ${total} mm.` +
      (wettest && when ? ` O dia mais chuvoso foi ${when}, com ${wettest} mm.` : ""),
    drought: (month: string, label: string, value: string) =>
      `Índice de seca em ${month}: ${label.toLowerCase()} (PDSI ${value}).`,
    note: "Chuva: estimativa do IPMA a partir das observações, em média no concelho. Seca: índice de Palmer (PDSI) mensal do IPMA, no centro do concelho; abaixo de −1 há seca.",
  },
  /** Caudal dos rios: avisos, distritos e concelhos. */
  rivers: {
    title: "Rios",
    titleOf: (river: string) => `Rio ${river}`,
    /** "Tejo em Almourol", "Douro na barragem de Crestuma". */
    site: ({ river, inPlace }: RiverName) => `${river} ${inPlace}`,
    riverName: ({ river }: RiverName) => river,
    levels: {
      0: "Normal",
      1: "Acima do normal",
      2: "Muito acima do normal",
      3: "Excecional",
    } satisfies Record<RiverLevel, string>,
    /** Quão raro é cada nível (os limites de data/rivers.ts), a seguir ao seu nome. */
    rarity: {
      1: "acontece, em média, em 18 dias por ano.",
      2: "acontece, em média, uma vez em cada 2 anos.",
      3: "acontece, em média, uma vez em cada 10 anos.",
    } satisfies Record<Exclude<RiverLevel, 0>, string>,
    /** `day`: "quarta-feira, 23 de dezembro". */
    measured: (day: string) => `Caudal médio de ${day}.`,
    /** `before`: o valor da véspera, só quando o rio está acima do normal. */
    flow: (value: string, before: string | null) =>
      `Cerca de ${value}\u00a0m³/s${before ? `; na véspera, ${before}` : ""}.`,
    /** Acontece nas barragens: não turbinaram nem descarregaram. */
    noFlow: "Não saiu água nesse dia.",
    allNormal: (rivers: string) => `Normal em todos os rios que seguimos: ${rivers}.`,
    othersNormal: (sites: string) => `Com caudal normal: ${sites}.`,
    missing: (sites: string) => `Sem medição nesse dia: ${sites}.`,
    down: "Sem medições recentes.",
    note: "O caudal é a quantidade de água que passa; nas barragens, a que sai. As medições chegam com um ou dois dias de atraso: não mostram como está o rio agora.",
    official: "Alertas de cheia em vigor:",
    officialName: "InfoÁgua, da Agência Portuguesa do Ambiente",
    officialUrl: "https://infoagua.apambiente.pt/pt/cheias",
    howWeRead: "Como lemos os rios",
  },
  /** Páginas dos concelhos (/lisboa/sintra). */
  concelho: {
    /** `region`: "continente", "acores" ou "madeira" (o código, não o nome traduzido). */
    kicker: (region: string, district: string) =>
      region === "continente"
        ? `Concelho do distrito de ${district}`
        : `Concelho da Região Autónoma ${region === "acores" ? "dos Açores" : "da Madeira"}`,
    intro: (region: string) =>
      `O que se passa agora no concelho: os avisos do IPMA para ${region === "continente" ? "o distrito" : region === "acores" ? "o grupo de ilhas" : "a zona"}, o risco de incêndio, os incêndios em curso, os sismos perto e o tempo na estação mais próxima.`,
    loading: "A carregar os dados…",
    warningsTitle: "Avisos meteorológicos",
    /** `inZone`: "em Lisboa", "no Grupo Central dos Açores". */
    warningsNote: (region: string, inZone: string) =>
      `O IPMA emite avisos ${region === "continente" ? "por distrito" : region === "acores" ? "por grupo de ilhas" : "por zona (costa norte, costa sul, regiões montanhosas e Porto Santo)"}, não por concelho. Estes são os avisos ${inZone}.`,
    warningsNone: (inPlace: string) => `Sem avisos meteorológicos ${inPlace}.`,
    riskTitle: "Risco de incêndio",
    riskMainlandOnly: "O IPMA só publica o risco de incêndio por concelho no continente.",
    firesNotCovered: "O Fogos.pt não tem dados dos Açores.",
    quakesTitle: (km: number) => `Sismos a menos de ${km} km`,
    /** `climb`: metros acima (ou abaixo, negativo) da sede; null se não for de assinalar. */
    stationDistance: (km: number, climb: number | null) =>
      `A estação fica a ${km} km da sede do concelho${climb === null ? "" : ` e ${Math.abs(climb)} m mais ${climb > 0 ? "acima, onde costuma estar mais frio" : "abaixo, onde costuma estar mais quente"}`}.`,
    forecastTitle: (name: string) => `Previsão para o concelho de ${name}`,
    hoursTitle: "Próximas horas",
    hoursNote: "Temperatura e probabilidade de chuva de 3 em 3 horas. Fonte: IPMA.",
    forecastPlace: (place: string) =>
      `Previsão do IPMA para ${place}, o local de previsão mais próximo do concelho.`,
    forecastNote: (capital: string) =>
      `A previsão do concelho não está disponível; esta é a da capital de distrito, ${capital}.`,
    listTitle: "Concelhos",
    listIntro: (inPlace: string) =>
      `Cada concelho ${inPlace}, com o risco de incêndio, os incêndios, os sismos perto e o tempo agora.`,
    metaTitle: (name: string) => `${name}: avisos, incêndios e sismos agora`,
    metaDescription: (name: string, inPlace: string) =>
      `O que se passa agora no concelho de ${name} (${inPlace.replace(/^(em|no|na|nos|nas) /, "")}): avisos do IPMA, risco de incêndio, incêndios, sismos perto e o tempo.`,
    seeConcelho: (name: string) => `Ver o concelho de ${name}`,
    mapTitle: "No mapa",
    summaryTitle: "Num relance",
    summaryWarnings: "Avisos do IPMA",
    summaryRisk: "Risco de incêndio hoje",
    summaryTomorrow: (label: string) => `Amanhã: ${label.toLowerCase()}`,
    summaryMainlandOnly: "Só no continente",
    summaryAir: "Qualidade do ar",
    summaryFires: (km: number) => `Incêndios até ${km} km`,
    summaryQuakes: (km: number) => `Sismos até ${km} km`,
    summaryFiresActive: (n: number): string =>
      n === 1 ? "Incêndio em curso ou em resolução" : "Incêndios em curso ou em resolução",
    summaryQuakesMax: (n: number, m: string) =>
      `${n === 1 ? "Sismo" : "Sismos"} nos últimos 7 dias; ${n === 1 ? "magnitude" : "o maior de magnitude"} ${m}`,
    summaryLast7: "Nos últimos 7 dias",
    summaryNone: "Nenhum",
    summaryUnavailable: "Dados indisponíveis",
    mapAria: (name: string, district: string) =>
      `Mapa dos concelhos de ${district}, com ${name} realçado. Cada concelho leva à sua página.`,
    mapCaption: "Toque num concelho para ver a sua página.",
    mapFires: "Incêndio",
    mapQuakes: "Sismo",
    firesNearTitle: (km: number) => `Incêndios no concelho e até ${km} km`,
    riskNeighbours: "Com os concelhos mais próximos, para comparar.",
    airTitle: "Ar e raios UV",
    seaTitle: "Estado do mar",
  },
  /** Feed RSS dos avisos (/avisos/rss, /lisboa/avisos/rss). */
  feed: {
    national: "em Portugal",
    title: (where: string) => `Avisos ${where} · Portugal Agora`,
    description: (where: string) =>
      `Avisos meteorológicos do IPMA ${where}. Informativo: não substitui as autoridades. Em emergência, ligue 112.`,
    item: (level: string, type: string) => `Aviso ${level} de ${type}`,
    range: (from: string, to: string) => `De ${from} a ${to}`,
    places: "Locais",
    subscribe: {
      avisos: "Subscrever estes avisos por RSS",
      incendios: "Subscrever estes incêndios por RSS",
      sismos: "Subscrever estes sismos por RSS",
    } as Record<"avisos" | "incendios" | "sismos", string>,
    firesTitle: (where: string) => `Incêndios ${where} · Portugal Agora`,
    firesDescription: (where: string) =>
      `Incêndios em curso ou em resolução ${where}, com dados do Fogos.pt (ANEPC). Informativo: não substitui as autoridades. Em emergência, ligue 112.`,
    fireStart: (when: string) => `Início: ${when}.`,
    quakesTitle: (where: string) => `Sismos ${where} · Portugal Agora`,
    quakesDescription: (where: string) =>
      `Sismos dos últimos 7 dias ${where}, com dados do IPMA. Informativo: não substitui as autoridades. Em emergência, ligue 112.`,
    felt: "sentido",
  },
  /** Nome de um distrito ou região, como aparece no texto. */
  districtName: (d: District) => d.name,
  /** "em Lisboa", "no Porto", "nos Açores". */
  inPlace: (d: District) => d.inName,
  /** Como inPlace, mas só as áreas de aviso indicadas: "no Grupo Central dos Açores". */
  inZone: (d: District, areas: readonly string[]) =>
    zonePhrase(d, areas, zonePhrases.pt, joinWith("e")) ?? d.inName,
  /** Capital do distrito (previsão, ar e UV). */
  capitalName: (d: District) => d.capital,
  /** Área de aviso do IPMA: o distrito, ou a zona das ilhas ("Açores, Grupo Central"). */
  areaName: (area: string) => ipmaAreaLabel(area),
  /** Nome de um concelho (tabela do risco de incêndio). */
  concelhoName: (_dico: string, name: string) => name,
  join: joinWith("e"),
  and: "e",
  plural,
  headline: {
    noData: "Não foi possível obter os avisos meteorológicos do IPMA.",
    calm: "Sem avisos meteorológicos em Portugal.",
    level: (level: LevelKey, places: string) => `Aviso ${pt.levelAdjective[level]} ${places}.`,
    inDistricts: (n: number) => `em ${n} distritos`,
    districtNoData: (name: string) => `Não foi possível obter os avisos do IPMA para ${name}.`,
    districtCalm: (inPlace: string) => `Sem avisos meteorológicos ${inPlace}.`,
    districtLevel: (level: LevelKey, types: string, inPlace: string) =>
      `Aviso ${pt.levelAdjective[level]} de ${types}${inPlace ? ` ${inPlace}` : ""}.`,
  },
  /** A linha por baixo do título: já em vigor ou só previsto. `when`: "hoje às 22:00". */
  timing: {
    until: (when: string) => `em vigor até ${when}`,
    from: (when: string) => `previsto a partir de ${when}`,
    again: (until: string, when: string) => `${until} e de novo a partir de ${when}`,
    /** `places`: onde já vigora ("no Porto e em Braga"). */
    partly: (places: string) => `em vigor ${places}, previsto nos restantes`,
  },
  topics: {
    warnings: "Avisos",
    fires: "Incêndios",
    quakesNational: "Sismos em Portugal (7 dias)",
    quakesDistrict: "Sismos (7 dias)",
    riskToday: "Risco de incêndio",
    riskTodayDistrict: "Risco de incêndio hoje",
    air: "Ar e raios UV",
    none: "Nenhum",
    noData: "Sem dados",
    ipmaDown: "IPMA indisponível",
    fogosDown: "consulte fogos.pt",
    wholeCountry: "em todo o país",
    nextDays: "nos próximos três dias",
    districts: (n: number) => plural(n, "distrito", "distritos"),
    alsoIn: (places: string) => `; também ${places}`,
    warningsCount: (n: number) => plural(n, "aviso", "avisos"),
    inProgress: (n: number) => `${n} em curso`,
    inProgressDetail: "em curso",
    andMore: (first: string, n: number) => `${first} e mais ${n}`,
    quakes: (n: number) => plural(n, "sismo", "sismos"),
    quakeDetail: (felt: number, magnitude: string) =>
      `${felt === 0 ? "nenhum sentido" : plural(felt, "sentido", "sentidos")}; o maior com magnitude ${magnitude}`,
    quakeNoneNational: "sentido ou em território português",
    quakeNoneDistrict: "de magnitude 2 ou superior",
    riskUpTo: (label: string) => `Até ${label.toLowerCase()}`,
    riskWhere: (n: number) => `hoje, em ${plural(n, "concelho", "concelhos")}`,
    riskWhereDistrict: (n: number) => `em ${plural(n, "concelho", "concelhos")}`,
    riskEverywhere: (n: number) => `hoje, em todos os ${n} concelhos`,
    riskEverywhereDistrict: (n: number) => `em todos os ${n} concelhos`,
    airValue: (label: string) => `Qualidade ${label.toLowerCase()}`,
    /** Linha dos incêndios num sítio sem dados do Fogos.pt. */
    firesNotCovered: (inPlace: string) => `o Fogos.pt não tem dados ${inPlace}`,
    uv: (index: string, label?: string) => `UV ${index}${label ? `, ${label.toLowerCase()}` : ""}`,
  },
  caption: {
    noWarningData: "Sem dados de avisos do IPMA",
    calm: "Sem avisos meteorológicos",
    level: (level: LevelKey, types: string) => `Aviso ${pt.levelAdjective[level]} de ${types}`,
    fires: (n: number) => `; ${plural(n, "incêndio", "incêndios")} em curso`,
    open: (name: string) => `Abrir ${name}`,
    country: "Portugal",
    nationalNoData: "Sem dados de avisos do IPMA. Consulte ipma.pt.",
    nationalCalmFires: (n: number) =>
      `Sem avisos meteorológicos; ${plural(n, "incêndio em curso", "incêndios em curso")}.`,
    nationalCalm: "Sem avisos meteorológicos nem incêndios em curso.",
    /** `places` vem de placesPhrase: "no Porto e em Braga", "em 6 distritos e nos Açores". */
    firstWindow: (when: string, places: string) => `${when} ${places}`,
    nextWindow: (when: string, places: string) => `${when}, ${places}`,
    others: (n: number) => ` Há mais ${plural(n, "aviso diferente", "avisos diferentes")}.`,
  },
  stage: {
    mapLabel: "Mapa de Portugal com o nível de aviso de cada distrito",
    acores: "Açores",
    madeira: "Madeira",
    howWeRead: "Como lemos os dados",
    levelRule: "O nível segue o aviso mais alto do IPMA em vigor ou previsto.",
    pickHint: "Escolha um distrito no mapa para o resumo.",
    dataFrom: "Dados do IPMA e do Fogos.pt.",
    updated: "atualizado",
    refreshing: "A atualizar os dados…",
    legendFire: "Incêndio em curso",
    legendQuake: "Sismo sentido",
    back: "Todo o país",
    forecastFor: (capital: string) => `Previsão ${ptCapital("para", capital)}`,
    forecastNote: "Máxima e mínima; percentagem é a probabilidade de chuva. Fonte: IPMA.",
    forecastNone: "Sem previsão de momento. Consulte",
    rainChance: "Probabilidade de chuva: ",
    today: "Hoje",
    tomorrow: "Amanhã",
    seeAll: "Ver tudo",
  },
  sections: {
    warnings: "Avisos meteorológicos",
    fires: "Incêndios",
    quakes: "Sismos nos últimos 7 dias",
    riskToday: "Risco de incêndio hoje",
    riskByConcelho: "Risco de incêndio",
    air: "Qualidade do ar",
    airUv: "Ar e raios UV",
    allDistricts: "Todos os distritos",
    map: "Mapa",
    mapOf: (d: District) => `Mapa ${ofPlace(d.inName)}`,
    mapIntro: "Aproxime e toque num evento para ver o detalhe.",
    mapIntroDistrict: (inPlace: string) =>
      `Só o que acontece ${inPlace}. Aproxime e toque num evento para ver o detalhe.`,
    skipMap: "Saltar o mapa",
  },
  pages: {
    warningsList: "Em vigor e previstos",
    firesList: "Ocorrências",
    quakesList: "Últimos 7 dias",
    warningsTitle: "Avisos meteorológicos",
    warningsIntro:
      "Os avisos do IPMA para os próximos três dias. Cada aviso aparece uma vez, com o horário e os locais.",
    firesTitle: "Incêndios",
    firesIntro:
      "Ocorrências no continente e na Madeira, registadas pela Proteção Civil e publicadas no Fogos.pt.",
    quakesTitle: "Sismos",
    quakesIntro: "Sismos registados pelo IPMA nos últimos 7 dias, em Portugal e perto da costa.",
    riskTitle: "Risco de incêndio e qualidade do ar",
    riskIntro:
      "O risco de incêndio rural por concelho (IPMA) e a qualidade do ar estimada para as capitais de distrito.",
  },
  /** Páginas de cada tema dentro de um distrito (/lisboa/avisos…). */
  districtPages: {
    menu: (name: string) => `Temas: ${name}`,
    warningsTitle: (inPlace: string) => `Avisos ${inPlace}`,
    warningsIntro: (inPlace: string) =>
      `Os avisos do IPMA ${inPlace} para os próximos três dias, com o horário de cada um.`,
    firesTitle: (inPlace: string) => `Incêndios ${inPlace}`,
    firesIntro: (d: District) =>
      d.region === "continente"
        ? `Ocorrências registadas pela Proteção Civil (ANEPC) ${d.inName}, via Fogos.pt.`
        : d.region === "madeira"
          ? `Ocorrências registadas pela proteção civil regional ${d.inName}, via Fogos.pt.`
          : `O Fogos.pt não tem dados de incêndios ${d.inName}.`,
    quakesTitle: (inPlace: string) => `Sismos ${inPlace}`,
    quakesIntro: (inPlace: string) =>
      `Sismos de magnitude 2 ou superior, e os que foram sentidos, registados pelo IPMA ${inPlace} nos últimos 7 dias.`,
    riskTitle: (inPlace: string) => `Risco de incêndio, ar e UV ${inPlace}`,
    airTitle: (inPlace: string) => `Ar e raios UV ${inPlace}`,
    riskIntro: (capital: string) =>
      `O risco de incêndio rural por concelho, hoje e amanhã (IPMA), e a qualidade do ar e o índice UV ${ptCapital("em", capital)}.`,
    airIntro: (capital: string) => `A qualidade do ar e o índice UV ${ptCapital("em", capital)}.`,
  },
  empty: {
    warnings: "Não há avisos meteorológicos em vigor nem previstos para os próximos três dias.",
    warningsDistrict: (inPlace: string) =>
      `Não há avisos meteorológicos ${inPlace} para os próximos três dias.`,
    warningsDown: "Consulte os avisos em ipma.pt enquanto a ligação ao IPMA não é restabelecida.",
    firesDown:
      "Informação sobre incêndios indisponível neste momento. Consulte os incêndios ativos em",
    firesNone: "Não há incêndios registados neste momento.",
    /** Nos Açores: o Fogos.pt não cobre a região; a proteção civil regional sim. */
    firesNotCovered: (inPlace: string) =>
      `O Fogos.pt só tem dados do continente e da Madeira; não há informação de incêndios ${inPlace}. Consulte`,
    firesRegional: "o Serviço Regional de Proteção Civil",
    firesNoneActive: "Nenhum incêndio em curso ou em resolução.",
    quakesDown: "Sem dados de sismos de momento.",
    quakesNone: "Nenhum sismo de magnitude 2 ou superior nos últimos 7 dias.",
    quakesNoneDistrict: (inPlace: string) =>
      `Nenhum sismo de magnitude 2 ou superior ${inPlace} nos últimos 7 dias.`,
    quakesNoneNotable: "Nenhum sismo sentido nem em território português nos últimos 7 dias.",
    riskDown: "Sem previsão de risco de incêndio de momento.",
    riskLow: "Risco reduzido em todos os concelhos, hoje e amanhã.",
    airDown: "Sem dados de qualidade do ar de momento.",
    airNone: "Sem leituras de qualidade do ar de momento.",
    airAllGood: (n: number) =>
      `Qualidade do ar boa ou razoável em todas as ${n} capitais de distrito e regiões.`,
  },
  lists: {
    showMap: "Ver no mapa",
    windowPlaces: (n: number, first = "") => (n === 1 ? ptInArea(first) : `${n} locais: `),
    azoresTime: " (hora dos Açores)",
    mainlandTime: " (hora do continente)",
    fireMeta: (nature: string, start: string) => `${nature}. Início ${start}.`,
    fireMeans: (people: number, ground: number, air: number) =>
      `${plural(people, "operacional", "operacionais")}, ${plural(ground, "meio terrestre", "meios terrestres")}, ${plural(air, "meio aéreo", "meios aéreos")}.`,
    showActiveOnly: "Mostrar só os ativos",
    showOthers: (n: number) => `Mostrar também ${n} em conclusão ou vigilância`,
    magnitude: (m: string) => `Magnitude ${m}`,
    felt: "Sentido pela população. ",
    quakeMeta: (when: string, depth: number | null, intensity?: string) =>
      `${when}, ${depth === null ? "profundidade não indicada" : `a ${depth} km de profundidade`}${intensity ? `, intensidade ${intensity}` : ""}.`,
    showLess: "Mostrar menos",
    showAllQuakes: (n: number) => `Mostrar os ${n} sismos dos últimos 7 dias`,
    showAllWarnings: (n: number) => `Mostrar os ${n} avisos`,
    riskOnMap: "Ver por concelho no mapa",
    riskLevels: (label: string, n: number) => [label, plural(n, "concelho", "concelhos")] as const,
    riskOnlyNotable: "Mostrar só risco moderado ou superior",
    riskAll: (n: number) => `Mostrar os ${n} concelhos`,
    concelho: "Concelho",
    today: "Hoje",
    tomorrow: "Amanhã",
    riskTable: "Risco de incêndio por concelho, hoje e amanhã",
    airIndex: (eaqi: number, pollutant: string) =>
      `Índice ${eaqi}${pollutant ? `, sobretudo ${pollutant}` : ""}.`,
    airNow: "Qualidade do ar agora",
    airEuropean: (eaqi: number, pollutant: string) =>
      `Índice europeu ${eaqi}${pollutant ? `, sobretudo ${pollutant}` : ""}.`,
    noReading: "Sem leitura de momento.",
    uvToday: "Índice UV máximo hoje",
    pollenToday: "Pólen hoje (máximo previsto)",
    pollenType: (type: string, grains: number) =>
      `${type.charAt(0).toUpperCase()}${type.slice(1)}: ${grains} grãos/m³`,
    pollenNone: "Sem pólen relevante no ar.",
    pollenNotCovered: "Sem previsão de pólen para os Açores.",
    uvAdvice: ". Use proteção solar entre as 11h e as 17h.",
    noForecast: "Sem previsão de momento.",
    airNote:
      "Estimativa de modelo (Copernicus CAMS) para as capitais de distrito, não medição de estação.",
    airNoteDistrict: (capital: string) =>
      `Qualidade do ar e pólen: estimativa de modelo (Copernicus CAMS via Open-Meteo) ${ptCapital("para", capital)}. Índice UV: previsão do IPMA.`,
  },
  source: {
    source: "Fonte",
    updated: "Atualizado",
    ipmaLogo: "IPMA (abre o site do IPMA)",
  },
  map: {
    loading: "A carregar o mapa…",
    failed: "O mapa não abriu. A mesma informação está nas listas desta página.",
    noWebgl:
      "Este browser não consegue mostrar o mapa (não tem WebGL 2). A mesma informação está nas listas desta página.",
    zone: "Zona do mapa",
    riskDay: "Dia do risco de incêndio",
    show: "Mostrar no mapa",
    layers: {
      warnings: "Avisos",
      fires: "Incêndios",
      quakes: "Sismos",
      risk: "Risco de incêndio",
      air: "Qualidade do ar",
      radar: "Radar de chuva",
      observed: "Tempo agora",
      sea: "Mar",
    },
    observedLegend:
      "Temperatura agora na estação do IPMA mais próxima da capital de cada distrito. Toque numa estação para o resto.",
    seaLegend:
      "Altura das ondas hoje, previsão do IPMA para a costa. Toque num ponto para os próximos dias.",
    risk: "Risco:",
    quakeLegend: "Círculo maior, magnitude maior; mais transparente, mais antigo.",
    fireLegend: {
      red: "Importante",
      orange: "Em curso",
      yellow: "Em resolução",
      none: "Em vigilância ou concluído",
    },
    quakeLevels: {
      red: "Magnitude 5,5 ou mais",
      orange: "4,5 a 5,4",
      yellow: "3,5 a 4,4 ou sentido",
      none: "Abaixo de 3,5",
    },
    airLegend: {
      none: "Boa ou razoável",
      yellow: "Moderada",
      orange: "Fraca",
      red: "Muito fraca",
    },
    riskMainlandOnly:
      "O risco de incêndio do IPMA só existe para o continente. Veja a qualidade do ar nas ilhas.",
    seeCountry: {
      warnings: "Ver os avisos em todo o país",
      fires: "Ver os incêndios em todo o país",
      quakes: "Ver os sismos em todo o país",
      risk: "Ver o risco de incêndio em todo o país",
      air: "Ver a qualidade do ar em todo o país",
      radar: "Ver os avisos e o radar em todo o país",
      observed: "Ver o tempo em todo o país",
      sea: "Ver o mar em todo o país",
    },
    close: "Fechar detalhe",
    noWarnings: "Sem avisos meteorológicos.",
    firesInProgress: (n: number) => ` ${plural(n, "incêndio", "incêndios")} em curso.`,
    airShort: (label: string) => ` Qualidade do ar: ${label.toLowerCase()}.`,
    seeAllAbout: (name: string) => `Ver tudo sobre ${name}`,
    fireDetail: (nature: string, start: string, people: number, air: number) =>
      `${nature}. Início ${start}. ${people} operacionais, ${air} meios aéreos.`,
    quakeDetail: (when: string, depth: number | null) =>
      `${when}, ${depth === null ? "profundidade não indicada" : `a ${depth} km de profundidade`}.`,
    regions: { continente: "Continente", acores: "Açores", madeira: "Madeira" },
    zoomIn: "Aproximar",
    zoomOut: "Afastar",
    resetBearing: "Repor orientação",
    attribution: "Mostrar créditos",
    ctrlScroll: "Use Ctrl + roda do rato para ampliar o mapa",
    cmdScroll: "Use ⌘ + roda do rato para ampliar o mapa",
    twoFingers: "Use dois dedos para mover o mapa",
    ariaLabel: "Mapa interativo. A mesma informação está nas listas desta página.",
    boundaries: "Limites",
  },
  /** O radar de chuva, por baixo do mapa dos avisos. */
  radar: {
    image: (time: string) => `Imagem das ${time}`,
    play: "Ver as últimas 2 horas",
    stop: "Parar",
    slider: "Hora da imagem do radar",
    see: "Ver a chuva no radar",
    intro: "Onde choveu nas últimas 2 horas, visto pelos radares meteorológicos.",
    loading: "A carregar o radar…",
    loadingImage: "a carregar…",
    down: "O radar de chuva não está disponível de momento. Tente daqui a pouco.",
    partial: "incompleta: pode faltar chuva no mapa",
    levels: { 1: "Fraca", 2: "Moderada", 3: "Forte", 4: "Muito forte" } as Record<
      RainLevel,
      string
    >,
    where: (time: string) => `Às ${time}, o radar mostra chuva em terra:`,
    nowhere: (time: string) =>
      `Às ${time}, o radar não mostra chuva em terra, ou só aguaceiros isolados.`,
    noSummary: "Não foi possível dizer em palavras onde chove nesta imagem.",
    district: (time: string, level: RainLevel, share: number, islands: boolean) => {
      const part =
        share >= 0.95
          ? `em quase ${islands ? "toda a região" : "todo o distrito"}`
          : `${share < 0.15 ? "numa pequena parte" : `em cerca de ${Math.round(share * 10) * 10}%`} ${islands ? "da região" : "do distrito"}`;
      const strongest = { 1: "", 2: "moderada", 3: "forte", 4: "muito forte" }[level];
      return `Às ${time}, o radar mostra chuva ${strongest ? "" : "fraca "}${part}${strongest ? `, ${strongest} nos pontos mais intensos` : ""}.`;
    },
    districtNone: (time: string, inPlace: string) =>
      `Às ${time}, o radar não mostra chuva ${inPlace}, ou só aguaceiros isolados.`,
    note: "Mostra a chuva que já caiu, não é uma previsão. É uma estimativa: pode falhar chuva muito fraca e mostrar ecos que não são chuva (os dos parques eólicos são retirados).",
  },
  /** A página inicial imersiva: o país em 3D e um painel por tema, ao longo do scroll. */
  home: {
    myConcelho: "O seu concelho:",
    myDistrict: "O seu distrito:",
    kicker: "Boletim nacional · ao vivo",
    scroll: "Desça para percorrer o país",
    step: (i: number, n: number) => `${String(i).padStart(2, "0")} / ${String(n).padStart(2, "0")}`,
    cta: {
      avisos: "Abrir os avisos",
      incendios: "Abrir os incêndios",
      sismos: "Abrir os sismos",
      risco: "Abrir o risco de incêndio",
      ar: "Abrir a qualidade do ar",
    },
    legend: {
      avisos: "No mapa, a cor e a altura de cada distrito repetem o nível do aviso.",
      incendios: "Cada coluna de luz é um incêndio em curso: quanto mais alta, mais operacionais.",
      sismos: "Cada anel é um sismo sentido nos últimos 7 dias: quanto maior, maior a magnitude.",
      risco:
        "No mapa, cada distrito do continente toma a cor e a altura do risco de incêndio mais alto de hoje num dos seus concelhos; as ilhas ficam apagadas, porque o IPMA não publica este risco para elas.",
      ar: "Estimativa de modelo para a capital de cada distrito (Copernicus CAMS).",
    },
    warnedNone: "Nenhum distrito com aviso.",
    firesNone: "Nenhum incêndio em curso.",
    quakesNone: "Nenhum sismo de destaque esta semana.",
    people: (n: number) => plural(n, "operacional", "operacionais"),
    more: (n: number) => `e mais ${n}`,
  },
  /** Vista 3D opcional dos mapas de tema (sismos, incêndios, risco de incêndio). */
  view3d: {
    group: "Vista do mapa",
    map: "Mapa",
    threeD: "3D",
    lost: "A vista 3D deixou de funcionar neste browser. Voltámos ao mapa.",
    depthLegend: (x: number) =>
      `Cada sismo está à sua profundidade, por baixo do epicentro. Profundidade exagerada ${x}×.`,
    depthMarks:
      "Esfera maior, magnitude maior; mais transparente, mais antigo; anel, sentido pela população.",
    depthMissing: "Os sismos sem profundidade indicada ficam à superfície, com contorno tracejado.",
    outside: (n: number) =>
      `${plural(n, "sismo fora deste bloco está", "sismos fora deste bloco estão")} só na lista.`,
    seaLevel: "Nível do mar",
    km: (n: number) => `${n} km`,
    depthAria: (region: string, n: number, deepest: number | null) =>
      n === 0
        ? `Vista 3D dos sismos em profundidade, ${region}: sem sismos nos últimos 7 dias.`
        : `Vista 3D dos sismos em profundidade, ${region}: ${plural(n, "sismo", "sismos")}${deepest === null ? "" : `; o mais profundo a ${deepest} km`}.`,
    keysHint: "Use as setas para rodar e inclinar a vista, e + ou − para aproximar.",
    rotateLeft: "Rodar para a esquerda",
    rotateRight: "Rodar para a direita",
    tiltMore: "Inclinar a vista",
    tiltLess: "Ver mais de cima",
    reset: "Repor vista",
    reliefLegend: (x: number) => `Relevo exagerado ${x}×. Os incêndios ficam assentes no terreno.`,
    relief: "Relevo",
    heightLegend:
      "A altura de cada concelho repete a classe de risco (1 a 5), tal como a cor. Não é relevo.",
  },
  /** Quando uma página falha a desenhar-se (app/[lang]/error.tsx). */
  error: {
    title: "Esta página teve um problema.",
    body: "Não foi nada que tenha feito. Tente de novo; se continuar, volte daqui a pouco. Em caso de emergência, ligue 112.",
    retry: "Tentar de novo",
    emergency: "Em caso de emergência",
    sources: "Entretanto, a informação oficial está em",
  },
  notFound: {
    title: "Esta página não existe.",
    body: "Pode ter sido um erro no endereço. Escolha um distrito no topo da página ou veja o estado de todo o país.",
    link: "Ver o estado do país",
  },
  dataNote: "",
  term: (text: string) => text,
  districtMeta: (name: string, inPlace: string) => ({
    title: `${name}: avisos, incêndios e sismos agora`,
    description: `Avisos do IPMA, incêndios e sismos ${inPlace}, ao minuto. Previsão, risco de incêndio, qualidade do ar e UV.`,
  }),
  /**
   * Títulos para o Google (<title> e partilha), com as palavras que as pessoas
   * pesquisam ("hoje", "em tempo real", "IPMA"). Os títulos visíveis das páginas
   * (pages, districtPages) ficam como estão.
   */
  meta: {
    homeTitle: "Portugal Agora: avisos, incêndios e sismos em tempo real",
    /** Linha por cima do título da página inicial, que muda com o estado do país. */
    homeKicker: "Avisos, incêndios e sismos em Portugal, em tempo real",
    warningsTitle: "Avisos meteorológicos do IPMA hoje",
    firesTitle: "Incêndios hoje em Portugal, em tempo real",
    quakesTitle: "Sismos em Portugal: últimos 7 dias",
    riskTitle: "Risco de incêndio e qualidade do ar hoje",
    districtWarningsTitle: (inPlace: string) => `Avisos meteorológicos ${inPlace} hoje`,
    districtFiresTitle: (inPlace: string) => `Incêndios ${inPlace} hoje, em tempo real`,
    districtQuakesTitle: (inPlace: string) => `Sismos ${inPlace}: últimos 7 dias`,
    districtRiskTitle: (inPlace: string) => `Risco de incêndio, ar e UV ${inPlace} hoje`,
    districtAirTitle: (inPlace: string) => `Qualidade do ar e UV ${inPlace} hoje`,
    sourcesTitle: "Fontes e como lemos os dados",
    sourcesDescription:
      "De onde vêm os dados do Portugal Agora, de quanto em quanto tempo são atualizados e como são classificados.",
    privacyTitle: "Privacidade",
    privacyDescription:
      "O Portugal Agora não recolhe dados pessoais: não há contas, publicidade nem cookies, e a localização nunca sai do seu dispositivo.",
    emergencyTitle: "Em caso de emergência",
    emergencyDescription:
      "Os contactos (112, SNS 24) e o que fazer em incêndios, calor, chuva forte, vento, agitação marítima, frio e sismos.",
    aboutTitle: "Sobre o projeto",
    aboutDescription:
      "Um projeto pessoal, sem fins lucrativos e de código aberto, que junta num só sítio os avisos e os sismos do IPMA, os incêndios do Fogos.pt e a qualidade do ar.",
    /** Primeiro nível das migalhas (BreadcrumbList). */
    breadcrumbHome: "Portugal",
  },
};

export type Dictionary = typeof pt;
