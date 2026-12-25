import { concelhoNameEn } from "@/data/concelho-names-en";
import { districtForIpmaArea, ipmaAreaNamesEn, type District } from "@/data/districts";
import { zonePhrase, zonePhrases } from "@/data/warning-areas";
import { translateTerm } from "@/lib/i18n/terms";

import { capitalizeEn, joinWith, plural } from "./grammar";
import type { Dictionary } from "./pt";

/** Em inglês, os exónimos estabelecidos (Lisbon, the Azores) vêm de data/districts.ts. */
const enDistrictName = (d: District) => d.en?.name ?? d.name;

/** O dicionário inglês: com o tipo do português, o TypeScript avisa se faltar alguma frase. */
export const en: Dictionary = {
  locale: "en",
  site: {
    tagline: "The state of the country, now.",
    description:
      "Weather warnings, earthquakes, wildfires and air quality in Portugal, in one place, from official sources.",
    ogAlt: "Current state of Portugal: warnings, wildfires and earthquakes",
    wholeCountry: "Whole country",
    ogDataFrom: (day, month, time) => `Data as of ${day} ${month}, ${time}`,
    ogSources: "portugalagora.pt. Data from IPMA, Fogos.pt and Open-Meteo.",
  },
  nav: {
    label: "Sections",
    overview: "Overview",
    warnings: "Warnings",
    fires: "Wildfires",
    quakes: "Earthquakes",
    riskAir: "Risk and air",
    short: {
      overview: "Overview",
      warnings: "Warnings",
      fires: "Wildfires",
      quakes: "Quakes",
      riskAir: "Risk",
    },
    skip: "Skip to content",
    home: "Portugal Agora, home page",
    pageSections: "Sections on this page",
  },
  header: {
    pickDistrict: "Choose a district or region",
    wholeCountry: "Whole country",
    mainland: "Mainland",
    autonomous: "Autonomous regions",
    concelhosOf: (inPlace) => `Municipalities ${inPlace}`,
    nearMe: "Near me",
    nearMeShort: "Near me",
    locating: "Locating…",
    geoUnsupported: "This device can't share its location. Choose your district from the list.",
    geoOutside: "You seem to be outside Portugal. Choose a district from the list.",
    geoFailed: "We couldn't work out your district. Choose it from the list.",
    geoDenied: "No access to your location. You can choose the district from the list.",
    geoApprox: (km) =>
      `This device only knows your approximate location (about ${km} km). Which municipality are you in?`,
    geoCancel: "Close",
    nearCheckLabel: "Confirm the municipality",
    nearCheck: (name) => `According to this device's location, you are in ${name}. Is that right?`,
    nearCheckYes: "Yes, that's right",
    nearCheckOther: "No, I'm in:",
    theme: "Theme",
    themeNames: { system: "automatic", light: "light", dark: "dark" },
    themeButton: (current: string) => `Theme: ${current}. Change theme`,
    language: "Language",
    otherLanguage: "Português",
    otherLanguageShort: "PT",
    offline: "No internet connection. You are seeing the last saved data.",
  },
  emergency: {
    badDay: "There is a red warning or a major wildfire today.",
    whatToDo: "What to do",
    before: "In an emergency, call",
    after: ". This site is for information only and does not replace the authorities.",
  },
  footer: {
    about:
      "Official information gathered in one place. It is not an official source and does not replace Civil Protection. In an emergency, call 112.",
    data: "Data",
    links: "Footer",
    emergency: "In an emergency",
    sources: "Sources and how we read the data",
    privacy: "Privacy",
    project: "About the project",
  },
  levels: {
    none: "No warning",
    yellow: "Yellow",
    orange: "Orange",
    red: "Red",
    info: "Information",
    unknown: "No data",
  },
  levelAdjective: { none: "green", yellow: "yellow", orange: "orange", red: "red" },
  search: {
    open: "Find a place",
    title: "Find a place",
    label: "Name of the municipality, parish, town or village",
    placeholder: "For example, Ericeira",
    hint: "Type the name of a district, municipality, parish, town or village. Parishes, towns and villages open the page of their municipality.",
    loading: "Loading the list of towns and villages…",
    none: "No place with that name. Check the spelling, or search for its municipality.",
    noneYet:
      "No municipality or district with that name, and the list of towns and villages could not be loaded. If you are looking for a parish, town or village, type the name of its municipality.",
    many: (count) => `${count} results. Add the name of the municipality to find yours faster.`,
    results: "Results",
    close: "Close search",
    district: "District",
    region: "Autonomous region",
    concelho: (district) => `Municipality, ${district}`,
    locality: (concelho, district) =>
      concelho === district ? concelho : `${concelho}, ${district}`,
  },
  observed: {
    heading: "Weather now",
    station: (name, time) => `${name} station, observed at ${time}.`,
    temperature: "Temperature",
    wind: "Wind",
    humidity: "Humidity",
    rain: "Rain in the last hour",
    windFrom: (kmh, dir) => `${kmh}\u00a0km/h from the ${dir}`,
    calm: "Calm",
  },
  sea: {
    heading: "Sea conditions",
    day: "Day",
    waves: "Waves",
    swell: "Swell",
    water: (temperature) => `water at ${temperature}`,
    swellFrom: (dir) => `from the ${dir}`,
    note: "IPMA coastal forecast: significant wave height, swell direction and period, and sea temperature.",
  },
  compass: {
    N: "north",
    NE: "northeast",
    E: "east",
    SE: "southeast",
    S: "south",
    SW: "southwest",
    W: "west",
    NW: "northwest",
  },
  push: {
    title: (name, level) => `${name}: ${level} warning`,
    source: "Source: IPMA.",
    fireTitle: (place) => `Major wildfire: ${place}`,
    fireBody: (status, operatives, inPlace) =>
      `${status.charAt(0).toUpperCase()}${status.slice(1)}, ${plural(operatives, "firefighter", "firefighters")}, ${inPlace}.`,
    fireSource: "Source: Fogos.pt (ANEPC).",
    quakeTitle: (magnitude) => `Earthquake felt, magnitude ${magnitude}`,
    quakeBody: (place, time) => `${place}, at ${time}.`,
    extras: "Also",
    extraFires: "Major wildfires",
    extraQuakes: "Felt earthquakes",
    extrasNote:
      "Wildfires that ANEPC flags as important or with 50 or more firefighters, and earthquakes felt in the district. One notification per incident.",
    testTitle: "Portugal Agora: test notification",
    testBody: (inPlace) =>
      `Notifications are working. When IPMA raises a warning ${inPlace}, you will get one like this.`,
    test: "Send a test notification",
    testSent: "Sent. It should arrive within seconds.",
    testWait: "We sent one a moment ago. Try again in a minute.",
    testFailed: "Could not send it. Turn notifications off and on again.",
    heading: "Notifications",
    intro: (inPlace) =>
      `Get a notification on this device when IPMA issues a new warning, or raises an existing one, ${inPlace}.`,
    zones: "Areas",
    still: (warnings) => `Still in place: ${warnings}`,
    enable: "Turn on notifications",
    disable: "Turn off notifications",
    on: (inPlace) => `Notifications are on for warnings ${inPlace}.`,
    threshold: "Notify from",
    working: "Working…",
    denied: "Notifications are blocked in this browser. You can allow them in the site settings.",
    unsupported:
      "This browser does not support notifications. On iPhone and iPad, add the site to the Home Screen first.",
    error: "Could not save your choice. Please try again shortly.",
    privacy:
      "We only store this browser’s technical notification address, the chosen districts (and areas, in the islands), the level and whether you want wildfires and earthquakes. Turning it off deletes everything.",
  },
  history: {
    heading: "Last 7 days",
    yearHeading: "Last year",
    yearDistrict: "District",
    yearCounts: (yellow, orange, red) =>
      `Days with a warning: ${yellow} yellow, ${orange} orange, ${red} red.`,
    yearAria: (yellow, orange, red, known) =>
      `Warning calendar: of ${plural(known, "day", "days")} with data, ${yellow} with a yellow warning, ${orange} orange and ${red} red, as the day's highest level.`,
    yearNote: (since, days) =>
      `Each square is a day, with that day's highest warning. Recorded since ${since} (${plural(days, "day", "days")}).`,
    headingDay: "Last 24 hours",
    ranges: { day: "24 h", week: "7 days" },
    range: "Period",
    starting: "The history started recording recently; it fills in over the coming hours.",
    since: (when) => `Recorded since ${when}.`,
    calm: "no warning",
    noData: "no data",
    during: (level, time) => `${level} for ${time}`,
    firesHeading: "Active wildfires",
    firesSummary: (now, max, when) => `Now ${now}; the peak in this period was ${max} (${when}).`,
    firesAria: (n) => `${n} active ${n === 1 ? "wildfire" : "wildfires"}`,
    days: (n) => `${n} d`,
    hours: (n) => `${n} h`,
    minutes: (n) => `${n} min`,
  },
  hotspots: {
    title: "Satellite detections (last 24 h)",
    intro:
      "Heat spots seen by NASA satellites. They are not confirmed wildfires: farm burns, factories and other heat sources also show up.",
    count: (n) => `${n} ${n === 1 ? "detection" : "detections"}`,
    latest: (when) => `latest ${when}`,
    nearFire: "near a Fogos.pt incident",
    unknownPlace: "Location to be confirmed",
    none: "No satellite heat detections in the last 24 hours.",
    down: "Satellite detections are unavailable right now.",
    islandsUncovered: "Satellite detections do not cover the Azores and Madeira yet.",
    note: "Source: NASA FIRMS (NOAA-20 and NOAA-21 satellites, VIIRS). Each pass arrives about 3 hours late.",
  },
  climate: {
    title: "Rain and drought",
    rainTotal: (total, days, wettest, when) =>
      `In the last ${days} days, ${total} mm of rain fell.` +
      (wettest && when ? ` The wettest day was ${when}, with ${wettest} mm.` : ""),
    drought: (month, label, value) =>
      `Drought index for ${month}: ${label.toLowerCase()} (PDSI ${value}).`,
    note: "Rain: IPMA estimate from observations, averaged over the municipality. Drought: IPMA's monthly Palmer index (PDSI), at the centre of the municipality; below −1 means drought.",
  },
  rivers: {
    title: "Rivers",
    titleOf: (river) => `River ${river}`,
    site: ({ river, riverEn, place, dam }) => `${riverEn ?? river} at ${place}${dam ? " dam" : ""}`,
    riverName: ({ river, riverEn }) => riverEn ?? river,
    levels: { 0: "Normal", 1: "Above normal", 2: "Well above normal", 3: "Exceptional" },
    rarity: {
      1: "it happens, on average, on 18 days a year.",
      2: "it happens, on average, once every 2 years.",
      3: "it happens, on average, once every 10 years.",
    },
    measured: (day) => `Average flow on ${day}.`,
    flow: (value, before) =>
      `About ${value}\u00a0m³/s${before ? `; ${before} the day before` : ""}.`,
    noFlow: "No water was released that day.",
    allNormal: (rivers) => `Normal in all the rivers we follow: ${rivers}.`,
    othersNormal: (sites) => `With a normal flow: ${sites}.`,
    missing: (sites) => `No measurement that day: ${sites}.`,
    down: "No recent measurements.",
    note: "The flow is the amount of water passing by; at dams, the water released. Measurements arrive a day or two late: they do not show how the river is now.",
    official: "Flood alerts in force:",
    officialName: "InfoÁgua, from the Portuguese Environment Agency",
    officialUrl: "https://infoagua.apambiente.pt/en/floods",
    howWeRead: "How we read the rivers",
  },
  concelho: {
    kicker: (region, district) =>
      region === "continente"
        ? `Municipality in ${district} district`
        : `Municipality in ${region === "acores" ? "the Azores" : "Madeira"}`,
    intro: (region) =>
      `What is happening in the municipality now: IPMA warnings for the ${region === "continente" ? "district" : region === "acores" ? "island group" : "area"}, wildfire risk, active wildfires, nearby earthquakes and the weather at the closest station.`,
    loading: "Loading the data…",
    warningsTitle: "Weather warnings",
    warningsNote: (region, inZone) =>
      `IPMA issues warnings by ${region === "continente" ? "district" : region === "acores" ? "island group" : "area (north coast, south coast, mountain areas and Porto Santo)"}, not by municipality. These are the warnings ${inZone}.`,
    warningsNone: (inPlace) => `No weather warnings ${inPlace}.`,
    riskTitle: "Wildfire risk",
    riskMainlandOnly: "IPMA only publishes wildfire risk by municipality on the mainland.",
    firesNotCovered: "Fogos.pt has no data for the Azores.",
    quakesTitle: (km) => `Earthquakes within ${km} km`,
    stationDistance: (km, climb) =>
      `The station is ${km} km from the main town${climb === null ? "" : ` and ${Math.abs(climb)} m ${climb > 0 ? "higher, where it is usually colder" : "lower, where it is usually warmer"}`}.`,
    forecastTitle: (name) => `Forecast for ${name}`,
    hoursTitle: "Next hours",
    hoursNote: "Temperature and chance of rain every 3 hours. Source: IPMA.",
    forecastPlace: (place) =>
      `IPMA forecast for ${place}, the closest forecast location to the municipality.`,
    forecastNote: (capital) =>
      `The municipality forecast isn't available; this is the district capital's, ${capital}.`,
    listTitle: "Municipalities",
    listIntro: (inPlace) =>
      `Each municipality ${inPlace}, with wildfire risk, wildfires, nearby earthquakes and the weather now.`,
    metaTitle: (name) => `${name}: warnings, wildfires and earthquakes now`,
    metaDescription: (name, inPlace) =>
      `What is happening now in ${name} (${inPlace.replace(/^in (the )?/, "")}): IPMA warnings, wildfire risk, wildfires, nearby earthquakes and the weather.`,
    seeConcelho: (name) => `See ${name}`,
    mapTitle: "On the map",
    summaryTitle: "At a glance",
    summaryWarnings: "IPMA warnings",
    summaryRisk: "Wildfire risk today",
    summaryTomorrow: (label) => `Tomorrow: ${label.toLowerCase()}`,
    summaryMainlandOnly: "Mainland only",
    summaryAir: "Air quality",
    summaryFires: (km) => `Wildfires within ${km} km`,
    summaryQuakes: (km) => `Earthquakes within ${km} km`,
    summaryFiresActive: (n) =>
      n === 1
        ? "Wildfire in progress or being resolved"
        : "Wildfires in progress or being resolved",
    summaryQuakesMax: (n, m) =>
      `${n === 1 ? "Earthquake" : "Earthquakes"} in the last 7 days; ${n === 1 ? "magnitude" : "largest magnitude"} ${m}`,
    summaryLast7: "In the last 7 days",
    summaryNone: "None",
    summaryUnavailable: "Data unavailable",
    mapAria: (name, district) =>
      `Map of the municipalities of ${district}, with ${name} highlighted. Each municipality links to its page.`,
    mapCaption: "Tap a municipality to see its page.",
    mapFires: "Wildfire",
    mapQuakes: "Earthquake",
    firesNearTitle: (km) => `Wildfires in the municipality and within ${km} km`,
    riskNeighbours: "With the closest municipalities, for comparison.",
    airTitle: "Air and UV",
    seaTitle: "Sea conditions",
  },
  feed: {
    national: "in Portugal",
    title: (where) => `Warnings ${where} · Portugal Agora`,
    description: (where) =>
      `IPMA weather warnings ${where}. For information only: it does not replace the authorities. In an emergency, call 112.`,
    item: (level, type) => `${level} warning: ${type}`,
    range: (from, to) => `From ${from} to ${to}`,
    places: "Places",
    subscribe: {
      avisos: "Subscribe to these warnings by RSS",
      incendios: "Subscribe to these wildfires by RSS",
      sismos: "Subscribe to these earthquakes by RSS",
    },
    firesTitle: (where) => `Wildfires ${where} · Portugal Agora`,
    firesDescription: (where) =>
      `Wildfires in progress or being resolved ${where}, with data from Fogos.pt (ANEPC). For information only: it does not replace the authorities. In an emergency, call 112.`,
    fireStart: (when) => `Started: ${when}.`,
    quakesTitle: (where) => `Earthquakes ${where} · Portugal Agora`,
    quakesDescription: (where) =>
      `Earthquakes from the last 7 days ${where}, with data from IPMA. For information only: it does not replace the authorities. In an emergency, call 112.`,
    felt: "felt",
  },
  districtName: enDistrictName,
  inPlace: (d) => d.en?.inName ?? `in ${enDistrictName(d)}`,
  inZone: (d, areas) => zonePhrase(d, areas, zonePhrases.en, joinWith("and")) ?? en.inPlace(d),
  capitalName: (d) => d.en?.capital ?? d.capital,
  areaName: (area) => {
    const district = districtForIpmaArea(area);
    return ipmaAreaNamesEn[area] ?? (district ? enDistrictName(district) : area);
  },
  concelhoName: concelhoNameEn,
  join: joinWith("and"),
  and: "and",
  plural,
  headline: {
    noData: "We couldn't get the IPMA weather warnings.",
    calm: "No weather warnings in Portugal.",
    level: (level, places) => `${capitalizeEn(en.levelAdjective[level])} warning ${places}.`,
    inDistricts: (n) => `in ${n} districts`,
    districtNoData: (name) => `We couldn't get the IPMA warnings for ${name}.`,
    districtCalm: (inPlace) => `No weather warnings ${inPlace}.`,
    districtLevel: (level, types, inPlace) =>
      `${capitalizeEn(en.levelAdjective[level])} ${types} warning${inPlace ? ` ${inPlace}` : ""}.`,
  },
  timing: {
    until: (when) => `in force until ${when}`,
    from: (when) => `expected from ${when}`,
    again: (until, when) => `${until} and again from ${when}`,
    partly: (places) => `in force ${places}, expected in the others`,
  },
  topics: {
    warnings: "Warnings",
    fires: "Wildfires",
    quakesNational: "Earthquakes in Portugal (7 days)",
    quakesDistrict: "Earthquakes (7 days)",
    riskToday: "Wildfire risk",
    riskTodayDistrict: "Wildfire risk today",
    air: "Air and UV",
    none: "None",
    noData: "No data",
    ipmaDown: "IPMA unavailable",
    fogosDown: "see fogos.pt",
    wholeCountry: "across the country",
    nextDays: "in the next three days",
    districts: (n) => plural(n, "district", "districts"),
    alsoIn: (places) => `; also ${places}`,
    warningsCount: (n) => plural(n, "warning", "warnings"),
    inProgress: (n) => `${n} active`,
    inProgressDetail: "right now",
    andMore: (first, n) => `${first} and ${n} more`,
    quakes: (n) => plural(n, "earthquake", "earthquakes"),
    quakeDetail: (felt, magnitude) =>
      `${felt === 0 ? "none felt" : `${felt} felt`}; largest magnitude ${magnitude}`,
    quakeNoneNational: "felt or in Portuguese territory",
    quakeNoneDistrict: "of magnitude 2 or more",
    riskUpTo: (label) => `Up to ${label.toLowerCase()}`,
    riskWhere: (n) => `today, in ${plural(n, "municipality", "municipalities")}`,
    riskWhereDistrict: (n) => `in ${plural(n, "municipality", "municipalities")}`,
    riskEverywhere: (n) => `today, in all ${n} municipalities`,
    riskEverywhereDistrict: (n) => `in all ${n} municipalities`,
    airValue: (label) => `${capitalizeEn(label.toLowerCase())} air`,
    firesNotCovered: (inPlace) => `Fogos.pt has no data ${inPlace}`,
    uv: (index, label) => `UV ${index}${label ? `, ${label.toLowerCase()}` : ""}`,
  },
  caption: {
    noWarningData: "No IPMA warning data",
    calm: "No weather warnings",
    level: (level, types) => `${capitalizeEn(en.levelAdjective[level])} ${types} warning`,
    fires: (n) => `; ${plural(n, "wildfire", "wildfires")} active`,
    open: (name) => `Open ${name}`,
    country: "Portugal",
    nationalNoData: "No IPMA warning data. See ipma.pt.",
    nationalCalmFires: (n) => `No weather warnings; ${plural(n, "wildfire", "wildfires")} active.`,
    nationalCalm: "No weather warnings and no active wildfires.",
    firstWindow: (when, places) => `${when} ${places}`,
    nextWindow: (when, places) => `${when}, ${places}`,
    others: (n) =>
      ` There ${n === 1 ? "is" : "are"} ${plural(n, "other kind of warning", "other kinds of warning")}.`,
  },
  stage: {
    mapLabel: "Map of Portugal with the warning level of each district",
    acores: "Azores",
    madeira: "Madeira",
    howWeRead: "How we read the data",
    levelRule: "The level follows the highest IPMA warning in force or forecast.",
    pickHint: "Choose a district on the map for a summary.",
    dataFrom: "Data from IPMA and Fogos.pt.",
    updated: "updated",
    refreshing: "Updating the data…",
    legendFire: "Active wildfire",
    legendQuake: "Felt earthquake",
    back: "Whole country",
    forecastFor: (capital) => `Forecast for ${capital}`,
    forecastNote: "High and low; percentage is the chance of rain. Source: IPMA.",
    forecastNone: "No forecast right now. See",
    rainChance: "Chance of rain: ",
    today: "Today",
    tomorrow: "Tomorrow",
    seeAll: "See all",
  },
  sections: {
    warnings: "Weather warnings",
    fires: "Wildfires",
    quakes: "Earthquakes in the last 7 days",
    riskToday: "Wildfire risk today",
    riskByConcelho: "Wildfire risk",
    air: "Air quality",
    airUv: "Air and UV",
    allDistricts: "All districts",
    map: "Map",
    mapOf: (d) => `Map of ${d.en?.inName?.replace(/^in /, "") ?? enDistrictName(d)}`,
    mapIntro: "Zoom in and tap an event for details.",
    mapIntroDistrict: (inPlace) =>
      `Only what is happening ${inPlace}. Zoom in and tap an event for details.`,
    skipMap: "Skip the map",
  },
  pages: {
    warningsList: "In force and forecast",
    firesList: "Incidents",
    quakesList: "Last 7 days",
    warningsTitle: "Weather warnings",
    warningsIntro:
      "IPMA warnings for the next three days. Each warning appears once, with its times and places.",
    firesTitle: "Wildfires",
    firesIntro:
      "Incidents on the mainland and in Madeira, recorded by Civil Protection and published on Fogos.pt.",
    quakesTitle: "Earthquakes",
    quakesIntro: "Earthquakes recorded by IPMA in the last 7 days, in Portugal and off its coast.",
    riskTitle: "Wildfire risk and air quality",
    riskIntro:
      "Rural wildfire risk by municipality (IPMA) and estimated air quality for the district capitals.",
  },
  districtPages: {
    menu: (name) => `Topics: ${name}`,
    warningsTitle: (inPlace) => `Warnings ${inPlace}`,
    warningsIntro: (inPlace) =>
      `IPMA warnings ${inPlace} for the next three days, with the times of each one.`,
    firesTitle: (inPlace) => `Wildfires ${inPlace}`,
    firesIntro: (d) => {
      const inPlace = d.en?.inName ?? `in ${enDistrictName(d)}`;
      return d.region === "continente"
        ? `Incidents recorded by Civil Protection (ANEPC) ${inPlace}, via Fogos.pt.`
        : d.region === "madeira"
          ? `Incidents recorded by regional civil protection ${inPlace}, via Fogos.pt.`
          : `Fogos.pt has no wildfire data ${inPlace}.`;
    },
    quakesTitle: (inPlace) => `Earthquakes ${inPlace}`,
    quakesIntro: (inPlace) =>
      `Earthquakes of magnitude 2 or more, and those that were felt, recorded by IPMA ${inPlace} in the last 7 days.`,
    riskTitle: (inPlace) => `Wildfire risk, air and UV ${inPlace}`,
    airTitle: (inPlace) => `Air and UV ${inPlace}`,
    riskIntro: (capital) =>
      `Rural wildfire risk by municipality for today and tomorrow (IPMA), and air quality and UV index in ${capital}.`,
    airIntro: (capital) => `Air quality and UV index in ${capital}.`,
  },
  empty: {
    warnings: "No weather warnings in force or forecast for the next three days.",
    warningsDistrict: (inPlace) => `No weather warnings ${inPlace} for the next three days.`,
    warningsDown: "See the warnings at ipma.pt while the connection to IPMA is restored.",
    firesDown: "Wildfire information is unavailable right now. See active wildfires at",
    firesNone: "No wildfires recorded right now.",
    firesNotCovered: (inPlace) =>
      `Fogos.pt only has data for the mainland and Madeira; there is no wildfire information ${inPlace}. See`,
    firesRegional: "the Regional Civil Protection Service",
    firesNoneActive: "No wildfires in progress or being resolved.",
    quakesDown: "No earthquake data right now.",
    quakesNone: "No earthquakes of magnitude 2 or more in the last 7 days.",
    quakesNoneDistrict: (inPlace) =>
      `No earthquakes of magnitude 2 or more ${inPlace} in the last 7 days.`,
    quakesNoneNotable: "No felt earthquakes and none in Portuguese territory in the last 7 days.",
    riskDown: "No wildfire risk forecast right now.",
    riskLow: "Low risk in every municipality, today and tomorrow.",
    airDown: "No air quality data right now.",
    airNone: "No air quality readings right now.",
    airAllGood: (n) => `Air quality good or fair in all ${n} district capitals and regions.`,
  },
  lists: {
    showMap: "Show on map",
    windowPlaces: (n, first = "") =>
      n === 1 ? (first.startsWith("Azores") ? "in the " : "in ") : `${n} areas: `,
    azoresTime: " (Azores time)",
    mainlandTime: " (mainland time)",
    fireMeta: (nature, start) => `${nature}. Started ${start}.`,
    fireMeans: (people, ground, air) =>
      `${plural(people, "firefighter", "firefighters")}, ${plural(ground, "ground unit", "ground units")}, ${plural(air, "aircraft", "aircraft")}.`,
    showActiveOnly: "Show active only",
    showOthers: (n) => `Also show ${n} ending or under watch`,
    magnitude: (m) => `Magnitude ${m}`,
    felt: "Felt by the population. ",
    quakeMeta: (when, depth, intensity) =>
      `${when}, ${depth === null ? "depth not given" : `${depth} km deep`}${intensity ? `, intensity ${intensity}` : ""}.`,
    showLess: "Show less",
    showAllQuakes: (n) => `Show all ${n} earthquakes from the last 7 days`,
    showAllWarnings: (n) => `Show all ${n} warnings`,
    riskOnMap: "See by municipality on the map",
    riskLevels: (label, n) => [label, plural(n, "municipality", "municipalities")] as const,
    riskOnlyNotable: "Show only moderate risk or higher",
    riskAll: (n) => `Show all ${n} municipalities`,
    concelho: "Municipality",
    today: "Today",
    tomorrow: "Tomorrow",
    riskTable: "Wildfire risk by municipality, today and tomorrow",
    airIndex: (eaqi, pollutant) => `Index ${eaqi}${pollutant ? `, mainly ${pollutant}` : ""}.`,
    airNow: "Air quality now",
    airEuropean: (eaqi, pollutant) =>
      `European index ${eaqi}${pollutant ? `, mainly ${pollutant}` : ""}.`,
    noReading: "No reading right now.",
    uvToday: "Highest UV index today",
    pollenToday: "Pollen today (forecast peak)",
    pollenType: (type, grains) =>
      `${type.charAt(0).toUpperCase()}${type.slice(1)}: ${grains} grains/m³`,
    pollenNone: "No significant pollen in the air.",
    pollenNotCovered: "No pollen forecast for the Azores.",
    uvAdvice: ". Use sun protection between 11:00 and 17:00.",
    noForecast: "No forecast right now.",
    airNote:
      "Model estimate (Copernicus CAMS) for the district capitals, not a station measurement.",
    airNoteDistrict: (capital) =>
      `Air quality and pollen: model estimate (Copernicus CAMS via Open-Meteo) for ${capital}. UV index: IPMA forecast.`,
  },
  source: {
    source: "Source",
    updated: "Updated",
    ipmaLogo: "IPMA (opens the IPMA website)",
  },
  map: {
    loading: "Loading the map…",
    failed: "The map did not open. The same information is in the lists on this page.",
    noWebgl:
      "This browser cannot show the map (it has no WebGL 2). The same information is in the lists on this page.",
    zone: "Map area",
    riskDay: "Wildfire risk day",
    show: "Show on the map",
    layers: {
      warnings: "Warnings",
      fires: "Wildfires",
      quakes: "Earthquakes",
      risk: "Wildfire risk",
      air: "Air quality",
      radar: "Rain radar",
      observed: "Weather now",
      sea: "Sea",
    },
    observedLegend:
      "Current temperature at the IPMA station closest to each district capital. Tap a station for the rest.",
    seaLegend: "Wave height today, IPMA coastal forecast. Tap a point for the next days.",
    risk: "Risk:",
    quakeLegend: "Bigger circle, bigger magnitude; more transparent, older.",
    fireLegend: {
      red: "Major",
      orange: "Active",
      yellow: "Being resolved",
      none: "Under watch or over",
    },
    quakeLevels: {
      red: "Magnitude 5.5 or more",
      orange: "4.5 to 5.4",
      yellow: "3.5 to 4.4 or felt",
      none: "Below 3.5",
    },
    airLegend: {
      none: "Good or fair",
      yellow: "Moderate",
      orange: "Poor",
      red: "Very poor",
    },
    riskMainlandOnly:
      "IPMA's wildfire risk only covers the mainland. See air quality for the islands.",
    seeCountry: {
      warnings: "See warnings across the country",
      fires: "See wildfires across the country",
      quakes: "See earthquakes across the country",
      risk: "See wildfire risk across the country",
      air: "See air quality across the country",
      radar: "See warnings and radar across the country",
      observed: "See the weather across the country",
      sea: "See the sea across the country",
    },
    close: "Close details",
    noWarnings: "No weather warnings.",
    firesInProgress: (n) => ` ${plural(n, "wildfire", "wildfires")} active.`,
    airShort: (label) => ` Air quality: ${label.toLowerCase()}.`,
    seeAllAbout: (name) => `See everything about ${name}`,
    fireDetail: (nature, start, people, air) =>
      `${nature}. Started ${start}. ${people} firefighters, ${air} aircraft.`,
    quakeDetail: (when, depth) =>
      `${when}, ${depth === null ? "depth not given" : `${depth} km deep`}.`,
    regions: { continente: "Mainland", acores: "Azores", madeira: "Madeira" },
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    resetBearing: "Reset bearing",
    attribution: "Show credits",
    ctrlScroll: "Use Ctrl + scroll to zoom the map",
    cmdScroll: "Use ⌘ + scroll to zoom the map",
    twoFingers: "Use two fingers to move the map",
    ariaLabel: "Interactive map. The same information is in the lists on this page.",
    boundaries: "Boundaries",
  },
  radar: {
    image: (time) => `Image from ${time}`,
    play: "Play the last 2 hours",
    stop: "Stop",
    slider: "Time of the radar image",
    see: "See the rain on the radar",
    intro: "Where it rained in the last 2 hours, as seen by weather radars.",
    loading: "Loading the radar…",
    loadingImage: "loading…",
    down: "The rain radar is not available right now. Try again in a while.",
    partial: "incomplete: some rain may be missing from the map",
    levels: { 1: "Light", 2: "Moderate", 3: "Heavy", 4: "Very heavy" },
    where: (time) => `At ${time}, the radar shows rain over land:`,
    nowhere: (time) => `At ${time}, the radar shows no rain over land, or only isolated showers.`,
    noSummary: "We could not put into words where it is raining in this image.",
    district: (time, level, share, islands) => {
      const place = islands ? "the region" : "the district";
      const part =
        share >= 0.95
          ? `almost all of ${place}`
          : `${share < 0.15 ? "a small part" : `about ${Math.round(share * 10) * 10}%`} of ${place}`;
      const strongest = { 1: "", 2: "moderate", 3: "heavy", 4: "very heavy" }[level];
      return `At ${time}, the radar shows ${strongest ? "" : "light "}rain in ${part}${strongest ? `, ${strongest} where it is most intense` : ""}.`;
    },
    districtNone: (time, inPlace) =>
      `At ${time}, the radar shows no rain ${inPlace}, or only isolated showers.`,
    note: "It shows rain that has already fallen; it is not a forecast. It is an estimate: it can miss very light rain and show echoes that are not rain (those from wind farms are removed).",
  },
  home: {
    myConcelho: "Your municipality:",
    myDistrict: "Your district:",
    kicker: "National bulletin · live",
    scroll: "Scroll to travel the country",
    step: (i, n) => `${String(i).padStart(2, "0")} / ${String(n).padStart(2, "0")}`,
    cta: {
      avisos: "Open warnings",
      incendios: "Open wildfires",
      sismos: "Open earthquakes",
      risco: "Open wildfire risk",
      ar: "Open air quality",
    },
    legend: {
      avisos: "On the map, each district's colour and height repeat its warning level.",
      incendios: "Each column of light is an active wildfire: the taller, the more firefighters.",
      sismos: "Each ring is an earthquake felt in the last 7 days: the bigger, the stronger.",
      risco:
        "On the map, each mainland district takes the colour and height of today's highest wildfire risk in any of its municipalities; the islands are dimmed, as IPMA does not publish this risk for them.",
      ar: "Model estimate for each district capital (Copernicus CAMS).",
    },
    warnedNone: "No district under a warning.",
    firesNone: "No active wildfires.",
    quakesNone: "No notable earthquakes this week.",
    people: (n) => plural(n, "firefighter", "firefighters"),
    more: (n) => `and ${n} more`,
  },
  view3d: {
    group: "Map view",
    map: "Map",
    threeD: "3D",
    lost: "The 3D view stopped working in this browser. We've gone back to the map.",
    depthLegend: (x) =>
      `Each earthquake sits at its depth, below the epicentre. Depth exaggerated ${x}×.`,
    depthMarks:
      "Bigger sphere, bigger magnitude; more transparent, older; ring, felt by the population.",
    depthMissing: "Earthquakes with no depth given stay at the surface, with a dashed outline.",
    outside: (n) =>
      `${plural(n, "earthquake outside this block is", "earthquakes outside this block are")} only in the list.`,
    seaLevel: "Sea level",
    km: (n) => `${n} km`,
    depthAria: (region, n, deepest) =>
      n === 0
        ? `3D view of earthquake depths, ${region}: no earthquakes in the last 7 days.`
        : `3D view of earthquake depths, ${region}: ${plural(n, "earthquake", "earthquakes")}${deepest === null ? "" : `; the deepest at ${deepest} km`}.`,
    keysHint: "Use the arrow keys to rotate and tilt the view, and + or − to zoom.",
    rotateLeft: "Rotate left",
    rotateRight: "Rotate right",
    tiltMore: "Tilt the view",
    tiltLess: "View from above",
    reset: "Reset view",
    reliefLegend: (x) => `Relief exaggerated ${x}×. Wildfires sit on the terrain.`,
    relief: "Relief",
    heightLegend:
      "Each municipality's height repeats its risk class (1 to 5), as does the colour. It is not relief.",
  },
  error: {
    title: "This page ran into a problem.",
    body: "It wasn't anything you did. Try again; if it keeps happening, come back in a little while. In an emergency, call 112.",
    retry: "Try again",
    emergency: "In an emergency",
    sources: "Meanwhile, official information is at",
  },
  notFound: {
    title: "This page doesn't exist.",
    body: "There may be a mistake in the address. Choose a district at the top of the page or see the state of the whole country.",
    link: "See the state of the country",
  },
  dataNote:
    "Official texts from IPMA and Fogos.pt (warning descriptions, place names) are shown in Portuguese, as published.",
  term: translateTerm,
  districtMeta: (name, inPlace) => ({
    title: `${name}: warnings, wildfires and earthquakes now`,
    description: `IPMA weather warnings, wildfires and earthquakes ${inPlace}, live. Forecast, wildfire risk, air quality and UV.`,
  }),
  meta: {
    homeTitle: "Portugal Agora: weather warnings, wildfires and earthquakes live",
    homeKicker: "Weather warnings, wildfires and earthquakes in Portugal, live",
    warningsTitle: "IPMA weather warnings in Portugal today",
    firesTitle: "Wildfires in Portugal today, live",
    quakesTitle: "Earthquakes in Portugal: last 7 days",
    riskTitle: "Wildfire risk and air quality in Portugal today",
    districtWarningsTitle: (inPlace) => `Weather warnings ${inPlace} today`,
    districtFiresTitle: (inPlace) => `Wildfires ${inPlace} today, live`,
    districtQuakesTitle: (inPlace) => `Earthquakes ${inPlace}: last 7 days`,
    districtRiskTitle: (inPlace) => `Wildfire risk, air and UV ${inPlace} today`,
    districtAirTitle: (inPlace) => `Air quality and UV ${inPlace} today`,
    sourcesTitle: "Sources and how we read the data",
    sourcesDescription:
      "Where Portugal Agora gets its data, how often it is updated and how it is classified.",
    privacyTitle: "Privacy",
    privacyDescription:
      "Portugal Agora collects no personal data: there are no accounts, ads or cookies, and your location never leaves your device.",
    emergencyTitle: "In an emergency",
    emergencyDescription:
      "Who to call (112, SNS 24) and what to do in wildfires, heat, heavy rain, wind, rough seas, cold and earthquakes.",
    aboutTitle: "About the project",
    aboutDescription:
      "A personal, non-profit, open-source project that brings IPMA warnings and earthquakes, Fogos.pt wildfires and air quality together in one place.",
    breadcrumbHome: "Portugal",
  },
};
