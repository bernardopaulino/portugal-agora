import { site } from "@/lib/config/site";
import type { Locale } from "@/lib/i18n/locales";

import { ProsePage } from "@/components/layout/prose-page";

/** Privacidade: o que guardamos (quase nada) e onde. Texto fixo, um bloco por idioma. */
export function PrivacyView({ locale }: { locale: Locale }) {
  return locale === "en" ? <English /> : <Portuguese />;
}

function Portuguese() {
  return (
    <ProsePage
      title="Privacidade"
      intro="Não recolhemos dados pessoais. No servidor só ficam o endereço técnico das notificações, se as pedir, e o registo dos erros do site, sem nada sobre quem os viu."
    >
      <ul>
        <li>Não há contas, formulários, publicidade nem cookies.</li>
        <li>Não usamos serviços de estatística de terceiros.</li>
        <li>
          O botão “Perto de mim” pede a localização ao seu dispositivo e calcula o concelho e o
          distrito no próprio dispositivo. A localização nunca é enviada para o nosso servidor.
          Guardamos apenas o nome do concelho e do distrito no seu navegador, para os mostrar da
          próxima vez na página inicial; pode apagá-los limpando os dados do site.
        </li>
        <li>
          A escolha de aspeto (claro, escuro ou automático) também fica guardada apenas no seu
          navegador.
        </li>
        <li>
          As notificações de avisos são opcionais. Se as ativar, o seu navegador cria um endereço
          técnico de notificação (do serviço de push do Google, da Mozilla ou da Apple, consoante o
          navegador) e guardamos esse endereço, os distritos (ou, nas ilhas, os grupos e zonas) e o
          nível que escolheu, e se quer também incêndios importantes e sismos sentidos, só para lhe
          enviar essas notificações. Não fica associado a nome, email nem localização. A mesma
          escolha fica também no seu navegador, para a página saber se as notificações estão ativas.
          Ao desativar as notificações, apagamos esse registo; o mesmo acontece quando o serviço de
          push nos diz que o endereço deixou de existir.
        </li>
        <li>O que escreve na pesquisa fica no seu dispositivo: não é enviado para lado nenhum.</li>
        <li>
          Se uma página falhar, o seu navegador envia-nos a mensagem do erro e o endereço da página
          onde aconteceu, para o podermos corrigir. Não juntamos nada sobre si nem sobre o seu
          dispositivo.
        </li>
        <li>
          Os mapas são carregados do OpenFreeMap. Na vista 3D dos incêndios, o relevo vem da
          Mapterhorn; com o radar de chuva aberto, as imagens dele vêm do RainViewer. Como qualquer
          servidor, recebem o endereço IP do seu dispositivo para lhe enviar as imagens.
        </li>
      </ul>
      <h2>Responsável e contacto</h2>
      <p>
        O site é mantido por {site.author}, a título pessoal. Para dúvidas sobre privacidade ou para
        exercer os seus direitos (acesso, retificação, apagamento), abra uma questão no{" "}
        <a href={`${site.repo}/issues`} rel="noopener">
          GitHub
        </a>
        . Também pode apresentar reclamação à Comissão Nacional de Proteção de Dados (
        <a href="https://www.cnpd.pt" rel="noopener">
          CNPD
        </a>
        ).
      </p>
    </ProsePage>
  );
}

function English() {
  return (
    <ProsePage
      title="Privacy"
      intro="We do not collect personal data. The server only keeps the technical address for notifications, if you ask for them, and a log of the site's errors, with nothing about who saw them."
    >
      <ul>
        <li>There are no accounts, forms, ads or cookies.</li>
        <li>We do not use third-party analytics.</li>
        <li>
          The “Near me” button asks your device for its location and works out the municipality and
          district on the device itself. Your location is never sent to our server. We only keep the
          municipality and district names in your browser, to show them on the home page next time;
          you can delete them by clearing the site&apos;s data.
        </li>
        <li>Your theme choice (light, dark or automatic) is also kept only in your browser.</li>
        <li>
          Warning notifications are optional. If you turn them on, your browser creates a technical
          notification address (from Google&apos;s, Mozilla&apos;s or Apple&apos;s push service,
          depending on the browser) and we store that address, the districts (or, on the islands,
          the groups and zones) and the level you chose, and whether you also want major wildfires
          and felt earthquakes, only to send you those notifications. It is not linked to a name,
          email or location. The same choice is also kept in your browser, so the page knows whether
          notifications are on. Turning notifications off deletes that record; so does the push
          service telling us the address no longer exists.
        </li>
        <li>What you type in the search stays on your device: it is not sent anywhere.</li>
        <li>
          If a page fails, your browser sends us the error message and the address of the page where
          it happened, so we can fix it. We add nothing about you or your device.
        </li>
        <li>
          Maps are loaded from OpenFreeMap. In the 3D wildfire view, the terrain comes from
          Mapterhorn; with the rain radar open, its images come from RainViewer. Like any server,
          they receive your device&apos;s IP address in order to send it the images.
        </li>
      </ul>
      <h2>Controller and contact</h2>
      <p>
        The site is run by {site.author} in a personal capacity. For privacy questions or to
        exercise your rights (access, correction, erasure), open an issue on{" "}
        <a href={`${site.repo}/issues`} rel="noopener">
          GitHub
        </a>
        . You can also lodge a complaint with the Portuguese data protection authority (
        <a href="https://www.cnpd.pt/en/" rel="noopener">
          CNPD
        </a>
        ).
      </p>
    </ProsePage>
  );
}
