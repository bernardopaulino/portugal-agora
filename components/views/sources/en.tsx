import { ProsePage } from "@/components/layout/prose-page";
import { SeverityBadge } from "@/components/status/severity";

/** A página das fontes, em inglês. */
export function SourcesEn() {
  return (
    <ProsePage
      title="Sources and how we read the data"
      intro="Portugal Agora doesn't produce information: it gathers public data from official bodies and shows it in one place, always with the source and the time of the last update."
    >
      <h2 id="niveis">The warning level</h2>
      <p>
        The colour at the top of each page follows the <strong>highest IPMA weather warning</strong>{" "}
        in force or forecast for the next three days. We use the same scale as IPMA:
      </p>
      <ul className="!ml-0 [&>li]:!ml-0 [&>li]:!list-none">
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="none" /> No warnings: no dangerous weather is expected.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="yellow" /> A risk for some weather-dependent activities.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="orange" /> Dangerous weather, with moderate to high risk.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="red" /> Extremely dangerous weather, with high risk.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="unknown" /> We can&apos;t get IPMA&apos;s data right now.
        </li>
      </ul>
      <p>
        For wildfires, earthquakes and air quality we use the same colours to make reading easier,
        but the classification is ours, explained below. They are not official warnings.
      </p>

      <h2>Language</h2>
      <p>
        The English version translates everything the site writes. Texts that come from the sources
        (IPMA warning descriptions, place names, earthquake locations) are shown as published, in
        Portuguese, except for a fixed vocabulary we translate (warning types, wildfire status, air
        quality classes).
      </p>

      <h2>Weather warnings, earthquakes, wildfire risk, UV, forecast, current weather and sea</h2>
      <p>
        Source:{" "}
        <a href="https://www.ipma.pt" rel="noopener">
          IPMA, the Portuguese Institute for Sea and Atmosphere
        </a>
        , through its{" "}
        <a href="https://api.ipma.pt" rel="noopener">
          open data API
        </a>
        .
      </p>
      <ul>
        <li>
          Warnings: checked every 2 to 4 minutes. IPMA times are in UTC and we show them in local
          time (Azores time in the Azores).
        </li>
        <li>
          Earthquakes: checked every 2 to 4 minutes. We list those from the last 7 days with
          magnitude 2 or more, and every one that was felt.
        </li>
        <li>
          Rural wildfire risk by municipality (today and tomorrow), checked every 15 minutes; UV
          index, every 30 minutes; 5-day forecast (for each district capital and each municipality),
          every hour.
        </li>
        <li>
          Weather now: the latest reading from the IPMA weather station closest to each district
          capital (temperature, wind, humidity and rain in the last hour). IPMA publishes readings
          every hour, about 35 minutes past the hour.
        </li>
        <li>
          Sea conditions: the IPMA forecast for today and the next 2 days at 12 coastal points
          (Viana do Castelo, Porto, Figueira da Foz, Lisbon, Sines, Sagres, Faro, Funchal, Porto
          Santo, Ponta Delgada, Horta and Santa Cruz das Flores): significant wave height, swell
          direction and period, and sea temperature.
        </li>
      </ul>
      <h3>How we classify earthquakes</h3>
      <p>
        Magnitude 5.5 or more: red. 4.5 to 5.4: orange. 3.5 to 4.4, or any felt earthquake: yellow.
        Below that: not highlighted.
      </p>

      <h2>Wildfires</h2>
      <p>
        Source:{" "}
        <a href="https://fogos.pt" rel="noopener">
          Fogos.pt
        </a>
        , which gathers incidents from ANEPC (Civil Protection) on the mainland and those in
        Madeira. It has no data for the Azores: there, see the Azores Regional Civil Protection
        Service. Checked every 2 to 4 minutes.
      </p>
      <h3>How we classify wildfires</h3>
      <p>
        Dispatched, in progress or with crews on site: orange. Being resolved: yellow. Concluding or
        under watch: not highlighted. Incidents that ANEPC flags as important: red.
      </p>

      <h2>Air quality</h2>
      <p>
        Source:{" "}
        <a href="https://open-meteo.com" rel="noopener">
          Open-Meteo
        </a>
        , with data from the European{" "}
        <a href="https://atmosphere.copernicus.eu" rel="noopener">
          Copernicus CAMS
        </a>{" "}
        service (CC BY 4.0 licence). Checked every 30 minutes.
      </p>
      <p>
        It is a <strong>model estimate</strong> for each district capital, not a station
        measurement. We use the European Air Quality Index: good or fair, not highlighted; moderate,
        yellow; poor, orange; very poor or worse, red.
      </p>
      <p>
        Pollen: also from Copernicus CAMS via Open-Meteo, today&apos;s forecast peak for each type
        (grasses, olive, birch, alder, mugwort and ragweed), in grains per cubic metre, at each
        district capital. It is a model estimate and does not cover the Azores.
      </p>

      <h2 id="chuva-seca">Rain and drought</h2>
      <p>
        Source:{" "}
        <a href="https://www.ipma.pt" rel="noopener">
          IPMA
        </a>
        , mainland only. Rain: each day&apos;s rainfall over the last 20 days in each municipality,
        estimated by IPMA from observations (averaged over the municipality); checked every 6 hours.
        Drought: IPMA&apos;s monthly Palmer index (PDSI), at the centre of each municipality; below
        −1 means drought (mild, moderate, severe or extreme), above 1 the soil is wetter than
        normal.
      </p>

      <h2 id="radar">Rain radar</h2>
      <p>
        Source:{" "}
        <a href="https://www.rainviewer.com" rel="noopener">
          RainViewer
        </a>
        , which brings together weather radar images from many countries. In Portugal they come from
        IPMA&apos;s five radars: Arouca, Coruche, Loulé, Porto Santo and Terceira. We show the last
        2 hours, every 20 minutes. There is no forecast, and each image says what time it is from.
      </p>
      <h3>How we read the rain</h3>
      <p>
        A radar measures the echo from raindrops, and the intensity is estimated from it (the
        Marshall-Palmer formula). We use the World Meteorological Organization&apos;s limits: light,
        under 2.5 mm per hour; moderate, 2.5 to 10; heavy, 10 to 50; very heavy, 50 or more. We say
        it is raining in a district when the radar shows rain over at least 2% of its area.
      </p>
      <p>
        <strong>It does not see all the rain, and not everything it sees is rain.</strong> Anything
        lighter than 0.3 mm per hour is left out, and the view is poorer far from the radars, as in
        Flores and Corvo. Wind turbine blades show up as rain that never moves: we remove small
        patches that sit on wind farms (positions from OpenStreetMap), so an isolated shower right
        on top of one may be missing too.
      </p>

      <h2 id="rios">Rivers</h2>
      <p>
        Source:{" "}
        <a href="https://snirh.apambiente.pt" rel="noopener">
          SNIRH
        </a>
        , the national water resources information system of the Portuguese Environment Agency. We
        show the average flow of each day at 11 points on 9 rivers: the Tagus at Almourol, the Nabão
        at Matrena and nine dams, where the water released is measured. Checked every 3 hours.
        Measurements arrive a day or two late, and we always say which day they are from.
      </p>
      <h3>How we classify rivers</h3>
      <p>
        We compare each point with its own history since October 1997 (between 18 and 29 complete
        years). Above normal: a flow only exceeded, on average, on 18 days a year. Well above: once
        every 2 years. Exceptional: once every 10 years. “Normal” only means the flow is not high:
        we do not point out very low flows, which below dams depend on electricity production.
      </p>
      <p>
        <strong>This is not a flood warning.</strong> The flow is the amount of water, not the
        height of the river, which near the mouth also depends on the tide. At a dam, it does not
        include the tributaries that join further down: the Mondego, for example, still receives the
        Alva and the Ceira before Coimbra. Flash floods in streams do not show up here either. The
        alerts in force are at{" "}
        <a href="https://infoagua.apambiente.pt/en/floods" rel="noopener">
          InfoÁgua
        </a>
        , from the same agency.
      </p>
      <p>
        Some rivers are missing because we found no recent daily measurements with at least 15 years
        of history, such as the Minho, the Vouga and the Sorraia.
      </p>

      <h2 id="satelite">Satellite detections</h2>
      <p>
        Source:{" "}
        <a href="https://firms.modaps.eosdis.nasa.gov" rel="noopener">
          NASA FIRMS
        </a>{" "}
        (Fire Information for Resource Management System), NASA open data: heat spots detected by
        the NOAA-20 and NOAA-21 satellites (VIIRS instrument) over land in the last 24 hours,
        checked every 30 minutes. Each pass arrives about 3 hours late.
      </p>
      <p>
        <strong>They are not confirmed wildfires:</strong> farm burns, factories, refineries and
        other heat sources also show up. That is why they are in a separate section, and we flag the
        ones within 3 km of a Fogos.pt incident. Low-confidence detections are left out.
      </p>

      <h2>Map and administrative boundaries</h2>
      <p>
        Base map:{" "}
        <a href="https://openfreemap.org" rel="noopener">
          OpenFreeMap
        </a>
        , with data ©{" "}
        <a href="https://www.openstreetmap.org/copyright" rel="noopener">
          OpenStreetMap
        </a>{" "}
        and OpenMapTiles. District and municipality boundaries: Official Administrative Map of
        Portugal (CAOP 2025), from the{" "}
        <a href="https://www.dgterritorio.gov.pt" rel="noopener">
          Directorate-General for Territory
        </a>
        , CC BY licence. The municipality outlines in the Azores and Madeira come from OpenStreetMap
        (ODbL), simplified.
      </p>
      <p>
        The parishes, towns and villages that the search finds come from{" "}
        <a href="https://www.geonames.org" rel="noopener">
          GeoNames
        </a>{" "}
        (CC BY 4.0 licence), with corrected names and a few places added by us. Each one opens the
        page of its municipality.
      </p>
      <h3 id="vista-3d">The 3D view of the maps</h3>
      <p>
        The bulletin map shows each district at a height that repeats its warning level (red is the
        tallest). The earthquake, wildfire and wildfire risk maps open in a 3D view (the “Map”
        button goes back to the flat map), and each one says in its legend what it exaggerates:
      </p>
      <ul>
        <li>
          <strong>Earthquakes:</strong> each earthquake sits at the depth given by IPMA, below the
          epicentre, with depth exaggerated 3 times. Earthquakes with no depth given stay at the
          surface, with a dashed outline.
        </li>
        <li>
          <strong>Wildfires:</strong> relief from{" "}
          <a href="https://mapterhorn.com/attribution" rel="noopener">
            Mapterhorn
          </a>
          , exaggerated 2 times, built from open data: digital terrain models from the
          Directorate-General for Territory (mainland) and the Portuguese Geographic Institute
          (Madeira), CC BY 4.0 licence, and{" "}
          <a
            href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM"
            rel="noopener"
          >
            Copernicus GLO-30
          </a>{" "}
          (© DLR and Airbus, provided under Copernicus by the European Union and ESA) elsewhere. The
          relief is only requested on the wildfire map, in the 3D view.
        </li>
        <li>
          <strong>Wildfire risk:</strong> each municipality&apos;s height repeats IPMA&apos;s risk
          class (1 to 5), as does the colour. It is not relief.
        </li>
      </ul>

      <h2>When a source fails</h2>
      <p>
        If a source stops responding, we keep showing the last data we got, marked as out of date
        and with the time it was collected. If there is no saved data, we say so clearly and point
        to where you can find the information.
      </p>

      <h2>Limits of this site</h2>
      <p>
        Data may carry delays or errors from the sources themselves. This site should not be your
        only source in an emergency. <strong>In an emergency, call 112</strong> and follow the
        instructions of{" "}
        <a href="https://prociv.gov.pt" rel="noopener">
          Civil Protection
        </a>
        .
      </p>
    </ProsePage>
  );
}
