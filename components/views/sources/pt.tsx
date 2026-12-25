import { ProsePage } from "@/components/layout/prose-page";
import { SeverityBadge } from "@/components/status/severity";

/** A página das fontes, em português. */
export function SourcesPt() {
  return (
    <ProsePage
      title="Fontes e como lemos os dados"
      intro="O Portugal Agora não produz informação: reúne dados públicos de entidades oficiais e mostra-os num só sítio, sempre com a fonte e a hora da última atualização."
    >
      <h2 id="niveis">O nível de aviso</h2>
      <p>
        A cor no topo de cada página segue o <strong>aviso meteorológico mais alto do IPMA</strong>{" "}
        em vigor ou previsto para os próximos três dias. Usamos a mesma escala do IPMA:
      </p>
      <ul className="!ml-0 [&>li]:!ml-0 [&>li]:!list-none">
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="none" /> Sem avisos: não se prevê tempo perigoso.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="yellow" /> Situação de risco para algumas atividades dependentes do
          tempo.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="orange" /> Tempo perigoso, com risco moderado a elevado.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="red" /> Tempo extremamente perigoso, com risco elevado.
        </li>
        <li className="flex flex-wrap items-center gap-3">
          <SeverityBadge level="unknown" /> Não conseguimos obter os dados do IPMA neste momento.
        </li>
      </ul>
      <p>
        Para incêndios, sismos e qualidade do ar usamos as mesmas cores para facilitar a leitura,
        mas a classificação é nossa, explicada abaixo. Não são avisos oficiais.
      </p>

      <h2>Avisos meteorológicos, sismos, risco de incêndio, UV, previsão, tempo observado e mar</h2>
      <p>
        Fonte:{" "}
        <a href="https://www.ipma.pt" rel="noopener">
          IPMA, Instituto Português do Mar e da Atmosfera
        </a>
        , através da sua{" "}
        <a href="https://api.ipma.pt" rel="noopener">
          API de dados abertos
        </a>
        .
      </p>
      <ul>
        <li>
          Avisos: consultados a cada 2 a 4 minutos. As horas do IPMA são UTC e mostramo-las na hora
          local (nos Açores, na hora dos Açores).
        </li>
        <li>
          Sismos: consultados a cada 2 a 4 minutos. Listamos os dos últimos 7 dias com magnitude 2
          ou superior, e todos os que foram sentidos.
        </li>
        <li>
          Risco de incêndio rural por concelho (hoje e amanhã), consultado a cada 15 minutos; índice
          UV, a cada 30 minutos; previsão a 5 dias (da capital de cada distrito e de cada concelho),
          de hora a hora.
        </li>
        <li>
          Tempo agora: a observação mais recente da estação meteorológica do IPMA mais próxima da
          capital de cada distrito (temperatura, vento, humidade e chuva na última hora). O IPMA
          publica as observações de hora a hora, cerca de 35 minutos depois da hora certa.
        </li>
        <li>
          Estado do mar: a previsão do IPMA para hoje e os 2 dias seguintes em 12 pontos da costa
          (Viana do Castelo, Porto, Figueira da Foz, Lisboa, Sines, Sagres, Faro, Funchal, Porto
          Santo, Ponta Delgada, Horta e Santa Cruz das Flores): altura significativa das ondas,
          direção e período da ondulação e temperatura da água.
        </li>
      </ul>
      <h3>Como classificamos os sismos</h3>
      <p>
        Magnitude 5,5 ou mais: vermelho. De 4,5 a 5,4: laranja. De 3,5 a 4,4, ou qualquer sismo
        sentido: amarelo. Abaixo disso: sem destaque.
      </p>

      <h2>Incêndios</h2>
      <p>
        Fonte:{" "}
        <a href="https://fogos.pt" rel="noopener">
          Fogos.pt
        </a>
        , que reúne as ocorrências da ANEPC no continente e as da Madeira. Não tem dados dos Açores:
        aí, consulte o Serviço Regional de Proteção Civil e Bombeiros dos Açores. Consultado a cada
        2 a 4 minutos.
      </p>
      <h3>Como classificamos os incêndios</h3>
      <p>
        Em despacho, em curso ou com chegada dos meios ao local: laranja. Em resolução: amarelo. Em
        conclusão ou vigilância: sem destaque. Ocorrências que a ANEPC assinala como importantes:
        vermelho.
      </p>

      <h2>Qualidade do ar</h2>
      <p>
        Fonte:{" "}
        <a href="https://open-meteo.com" rel="noopener">
          Open-Meteo
        </a>
        , com dados do serviço europeu{" "}
        <a href="https://atmosphere.copernicus.eu" rel="noopener">
          Copernicus CAMS
        </a>{" "}
        (licença CC BY 4.0). Consultado a cada 30 minutos.
      </p>
      <p>
        É uma <strong>estimativa de modelo</strong> para a capital de cada distrito, não uma medição
        de estação. Usamos o Índice Europeu de Qualidade do Ar: boa ou razoável, sem destaque;
        moderada, amarelo; fraca, laranja; muito fraca ou pior, vermelho.
      </p>
      <p>
        Pólen: também do Copernicus CAMS via Open-Meteo, o máximo previsto para hoje de cada tipo
        (gramíneas, oliveira, bétula, amieiro, artemísia e ambrósia), em grãos por metro cúbico, na
        capital de cada distrito. É uma estimativa de modelo e não inclui os Açores.
      </p>

      <h2 id="chuva-seca">Chuva e seca</h2>
      <p>
        Fonte:{" "}
        <a href="https://www.ipma.pt" rel="noopener">
          IPMA
        </a>
        , só no continente. Chuva: a precipitação de cada dia dos últimos 20 dias em cada concelho,
        estimada pelo IPMA a partir das observações (média no concelho); consultada a cada 6 horas.
        Seca: o índice de Palmer (PDSI) mensal do IPMA, no centro de cada concelho; abaixo de −1 há
        seca (fraca, moderada, severa ou extrema), acima de 1 o solo está mais húmido do que o
        normal.
      </p>

      <h2 id="radar">Radar de chuva</h2>
      <p>
        Fonte:{" "}
        <a href="https://www.rainviewer.com" rel="noopener">
          RainViewer
        </a>
        , que junta as imagens dos radares meteorológicos de muitos países. Em Portugal são os cinco
        do IPMA: Arouca, Coruche, Loulé, Porto Santo e Terceira. Mostramos as últimas 2 horas, de 20
        em 20 minutos. Não há previsão, e cada imagem diz a que horas é.
      </p>
      <h3>Como lemos a chuva</h3>
      <p>
        O radar mede o eco das gotas, e daí estima-se a intensidade (fórmula de Marshall e Palmer).
        Usamos os limites da Organização Meteorológica Mundial: fraca, menos de 2,5 mm por hora;
        moderada, de 2,5 a 10; forte, de 10 a 50; muito forte, 50 ou mais. Dizemos que chove num
        distrito quando o radar mostra chuva em pelo menos 2% da área dele.
      </p>
      <p>
        <strong>Nem toda a chuva se vê, e nem tudo o que se vê é chuva.</strong> Fica de fora a mais
        fraca do que 0,3 mm por hora, e longe dos radares, como nas Flores e no Corvo, vê-se pior.
        As pás das turbinas eólicas aparecem como chuva parada no mesmo sítio: tiramos as manchas
        pequenas que estão em cima de parques eólicos (posições do OpenStreetMap), por isso um
        aguaceiro isolado mesmo em cima de um deles também pode não aparecer.
      </p>

      <h2 id="rios">Rios</h2>
      <p>
        Fonte:{" "}
        <a href="https://snirh.apambiente.pt" rel="noopener">
          SNIRH
        </a>
        , o Sistema Nacional de Informação de Recursos Hídricos da Agência Portuguesa do Ambiente.
        Mostramos o caudal médio de cada dia em 11 pontos de 9 rios: no Tejo em Almourol, no Nabão
        na Matrena e em nove barragens, onde se mede a água que sai. Consultado a cada 3 horas. As
        medições chegam com um ou dois dias de atraso, e dizemos sempre de que dia são.
      </p>
      <h3>Como classificamos os rios</h3>
      <p>
        Comparamos cada ponto com o seu próprio histórico, desde outubro de 1997 (entre 18 e 29 anos
        completos). Acima do normal: um caudal que só se passa, em média, em 18 dias por ano. Muito
        acima: uma vez em cada 2 anos. Excecional: uma vez em cada 10 anos. “Normal” quer só dizer
        que o caudal não é alto: não assinalamos os muito baixos, que abaixo das barragens dependem
        da produção de eletricidade.
      </p>
      <p>
        <strong>Não é um aviso de cheia.</strong> O caudal é a quantidade de água, não a altura do
        rio, que perto da foz depende também da maré. Numa barragem, não conta com os afluentes que
        entram mais abaixo: o Mondego, por exemplo, ainda recebe o Alva e o Ceira antes de Coimbra.
        E as cheias rápidas em ribeiras não aparecem aqui. Os alertas em vigor estão em{" "}
        <a href="https://infoagua.apambiente.pt/pt/cheias" rel="noopener">
          InfoÁgua
        </a>
        , da mesma agência.
      </p>
      <p>
        Faltam rios onde não encontrámos medições diárias recentes com pelo menos 15 anos de
        histórico, como o Minho, o Vouga e o Sorraia.
      </p>

      <h2 id="satelite">Deteções de satélite</h2>
      <p>
        Fonte:{" "}
        <a href="https://firms.modaps.eosdis.nasa.gov" rel="noopener">
          NASA FIRMS
        </a>{" "}
        (Fire Information for Resource Management System), dados abertos da NASA: os pontos de calor
        que os satélites NOAA-20 e NOAA-21 (instrumento VIIRS) detetaram nas últimas 24 horas, em
        terra, consultados a cada 30 minutos. Cada passagem chega com cerca de 3 horas de atraso.
      </p>
      <p>
        <strong>Não são incêndios confirmados:</strong> também aparecem queimadas, fábricas,
        refinarias e outras fontes de calor. Por isso estão numa secção à parte e assinalamos as que
        ficam a menos de 3 km de uma ocorrência do Fogos.pt. As deteções de baixa confiança ficam de
        fora.
      </p>

      <h2>Mapa e limites administrativos</h2>
      <p>
        Mapa base:{" "}
        <a href="https://openfreemap.org" rel="noopener">
          OpenFreeMap
        </a>
        , com dados ©{" "}
        <a href="https://www.openstreetmap.org/copyright" rel="noopener">
          OpenStreetMap
        </a>{" "}
        e OpenMapTiles. Limites de distritos e concelhos: Carta Administrativa Oficial de Portugal
        (CAOP 2025), da{" "}
        <a href="https://www.dgterritorio.gov.pt" rel="noopener">
          Direção-Geral do Território
        </a>
        , licença CC BY. Os contornos dos concelhos dos Açores e da Madeira vêm do OpenStreetMap
        (ODbL), simplificados.
      </p>
      <p>
        As freguesias e localidades que a pesquisa encontra vêm do{" "}
        <a href="https://www.geonames.org" rel="noopener">
          GeoNames
        </a>{" "}
        (licença CC BY 4.0), com nomes corrigidos e alguns sítios acrescentados por nós. Cada uma
        abre a página do seu concelho.
      </p>
      <h3 id="vista-3d">A vista 3D dos mapas</h3>
      <p>
        O mapa do boletim mostra cada distrito com uma altura que repete o seu nível de aviso (o
        vermelho é o mais alto). Os mapas dos sismos, dos incêndios e do risco de incêndio abrem
        numa vista 3D (o botão «Mapa» volta ao mapa plano), e cada uma diz na legenda o que exagera:
      </p>
      <ul>
        <li>
          <strong>Sismos:</strong> cada sismo aparece à profundidade indicada pelo IPMA, por baixo
          do epicentro, com a profundidade exagerada 3 vezes. Os sismos sem profundidade indicada
          ficam à superfície, com contorno tracejado.
        </li>
        <li>
          <strong>Incêndios:</strong> relevo da{" "}
          <a href="https://mapterhorn.com/attribution" rel="noopener">
            Mapterhorn
          </a>
          , exagerado 2 vezes, construído com dados abertos: modelos digitais do terreno da
          Direção-Geral do Território (continente) e do Instituto Geográfico Português (Madeira),
          licença CC BY 4.0, e{" "}
          <a
            href="https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM"
            rel="noopener"
          >
            Copernicus GLO-30
          </a>{" "}
          (© DLR e Airbus, fornecido no âmbito do Copernicus pela União Europeia e pela ESA) no
          resto. O relevo só é pedido no mapa dos incêndios, na vista 3D.
        </li>
        <li>
          <strong>Risco de incêndio:</strong> a altura de cada concelho repete a classe de risco do
          IPMA (1 a 5), tal como a cor. Não é relevo.
        </li>
      </ul>

      <h2>Quando uma fonte falha</h2>
      <p>
        Se uma fonte deixar de responder, continuamos a mostrar os últimos dados obtidos,
        assinalados como desatualizados e com a hora a que foram recolhidos. Se não houver dados
        guardados, dizemo-lo claramente e indicamos onde consultar a informação.
      </p>

      <h2>Limites deste site</h2>
      <p>
        Os dados podem ter atrasos ou erros das próprias fontes. Este site não deve ser usado como
        fonte única em situações de emergência. <strong>Em emergência, ligue 112</strong> e siga as
        indicações da{" "}
        <a href="https://prociv.gov.pt" rel="noopener">
          Proteção Civil
        </a>
        .
      </p>
    </ProsePage>
  );
}
