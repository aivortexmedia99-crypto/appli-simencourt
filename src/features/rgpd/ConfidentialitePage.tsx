import { Link } from 'react-router'

const Bloc = ({ titre, children }: { titre: string; children: React.ReactNode }) => (
  <section className="card space-y-2 text-sm leading-relaxed text-white/85"><h2 className="text-base font-semibold text-white">{titre}</h2>{children}</section>
)

/** Politique de confidentialité de l'appli du club (version 1). Page publique. */
export function ConfidentialitePage() {
  return (
    <div className="mx-auto max-w-md space-y-4 px-5 pb-16 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <p className="eyebrow">Simencourt Féminin FC</p>
      <h1 className="display text-4xl">Confidentialité</h1>
      <p className="text-sm text-mist">Version 1 · mise à jour le 25 décembre 2026</p>

      <Bloc titre="Qui est responsable ?">
        <p>Le club Simencourt Féminin FC, via son bureau. Pour toute question sur tes données : la messagerie de l’appli, ou <a className="underline" href="mailto:aivortex.media99@gmail.com">aivortex.media99@gmail.com</a>.</p>
      </Bloc>

      <Bloc titre="Ce que l’appli enregistre, et pourquoi">
        <ul className="list-disc space-y-1.5 pl-5">
          <li><b>Ton compte</b> : e-mail, nom affiché, photo si tu en mets une. Pour te connecter et te reconnaître.</li>
          <li><b>La vie de l’équipe</b> : réponses aux convocations, présences, messages, compositions, stats de match, votes, covoiturage, pronostics. Pour organiser les matchs et entraînements.</li>
          <li><b>Ta fiche</b> : poste, numéro, jour et mois d’anniversaire, licence et date du certificat médical, commandes de tenues.</li>
          <li><b>Tes cotisations</b> : paiements et reçus.</li>
          <li><b>Tes objectifs perso</b>, si tu en ajoutes.</li>
        </ul>
      </Bloc>

      <Bloc titre="Tes données de santé (protégées)">
        <p>Avec ton accord, l’appli enregistre des <b>données de santé</b> : tes <b>blessures</b> et leur suivi, et ton <b>contact d’urgence</b> avec les infos utiles que tu choisis d’indiquer (allergie, asthme…).</p>
        <p>Elles servent uniquement à ta sécurité et à ta reprise. Seuls <b>toi et les coachs</b> les voient. Tu peux les modifier ou les effacer à tout moment.</p>
        <p>Le <b>suivi du cycle</b> est différent : ces données <b>ne quittent jamais ton téléphone</b>. Le club ne les voit pas et ne les reçoit pas.</p>
      </Bloc>

      <Bloc titre="Qui voit quoi ?">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Les membres de ton équipe voient ton nom, ta photo, ton poste, tes réponses aux convocations et tes messages dans les salons.</li>
          <li>Les coachs voient en plus ta santé, ton contact d’urgence, tes objectifs et tes présences.</li>
          <li>Les paiements de cotisation ne sont visibles que par toi et le bureau (président·e, vice-président·e, trésorier·e).</li>
          <li>Les <b>signalements</b> ne sont lus que par la référente choisie par le club, pas même par les coachs. Tu peux rester anonyme.</li>
          <li>La <b>page supporters</b>, publique, n’affiche que le nom de l’équipe, le calendrier, les résultats, le classement, les actus et les prénoms des buteuses en direct.</li>
        </ul>
      </Bloc>

      <Bloc titre="Où sont les données ?">
        <p>Elles sont <b>hébergées dans l’Union européenne, à Paris</b>, chez Supabase. L’appli est servie par Cloudflare. La lettre aux supporters est envoyée par Brevo (France). Les notifications passent par le service de ton téléphone (Google ou Apple).</p>
        <p>Pour marcher même si le serveur est en panne, l’appli garde sur <b>ton téléphone</b> une copie de ce que tu as consulté (30 jours au plus). La santé, les signalements et les paiements n’y sont jamais copiés. Te déconnecter efface cette copie.</p>
        <p>Un <b>serveur de secours</b>, hébergé en Europe chez Cloudflare, garde une copie de l’essentiel : noms et rôles, agenda, réponses aux convocations, messages récents et classement. Il sert quand le serveur principal est bloqué. Il ne reçoit jamais la santé, les absences, les signalements, les contacts d’urgence ni les paiements.</p>
        <p>Rien n’est vendu ni utilisé pour de la publicité. L’appli n’a pas de traceur publicitaire. Elle garde seulement quelques réglages sur ton téléphone (thème, équipe choisie…).</p>
      </Bloc>

      <Bloc titre="Combien de temps ?">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Tant que tu es membre. Quand tu quittes l’équipe ou supprimes ton compte, tes données sont <b>effacées</b>.</li>
          <li>Exception : la trace de tes paiements (nom et montant) reste dans la comptabilité du club.</li>
          <li>Les demandes « Viens essayer » sont effacées automatiquement au bout de 6 mois.</li>
          <li>Les e-mails des supporters restent jusqu’à leur désinscription, en un clic dans chaque lettre.</li>
        </ul>
      </Bloc>

      <Bloc titre="Tes droits">
        <p>Tu peux consulter, corriger et effacer tes données. Pour corriger, va dans les Réglages. Pour effacer, utilise <b>Quitter l’équipe</b> ou <b>Supprimer mon compte</b> dans les Réglages. Pour le reste, écris au club.</p>
        <p>Tu peux retirer ton accord à tout moment en supprimant tes données de santé ou ton compte. Si tu estimes que tes droits ne sont pas respectés, tu peux t’adresser à la <a className="underline" href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">CNIL</a>.</p>
        <p>Si tu as moins de 15 ans, un de tes parents doit donner son accord avec toi.</p>
      </Bloc>

      <Link to="/" className="btn-ghost w-full">Retour à l’appli</Link>
    </div>
  )
}
