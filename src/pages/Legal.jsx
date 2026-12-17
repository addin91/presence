// Remplacez les champs [À COMPLÉTER] avant la mise en production.
export default function Legal() {
  return (
    <>
      <header><div className="wrap"><div className="hrow"><div><h1>Mentions légales</h1><p>et informations d’utilisation</p></div>
        <a className="b" href="#" onClick={() => { location.hash = '' }}>Retour</a></div></div></header>
      <main><div className="wrap legal">

        <section className="card"><h2>1. Éditeur de l’application</h2>
          <p>[À COMPLÉTER : nom du club / de l’association], [forme juridique], [adresse postale].<br />
          Représentant légal : [À COMPLÉTER].<br />
          Contact : [À COMPLÉTER : adresse e-mail].</p>
        </section>

        <section className="card"><h2>2. Hébergement</h2>
          <p><b>Application (pages web) :</b> Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. Vercel ne stocke aucune donnée de présence.</p>
          <p><b>Base de données :</b> Supabase, serveurs situés dans l’Union européenne ([À COMPLÉTER : région, par ex. Paris ou Francfort]).</p>
        </section>

        <section className="card"><h2>3. Protection des données personnelles (RGPD)</h2>
          <h3>Responsable du traitement</h3>
          <p>L’éditeur indiqué ci-dessus.</p>
          <h3>Finalité</h3>
          <p>Suivre l’assiduité des athlètes de l’équipe compétition aux entraînements (présence, retard, absence) et faciliter l’organisation du suivi sportif par les entraîneurs.</p>
          <h3>Base légale</h3>
          <p>Intérêt légitime du club à organiser et suivre ses entraînements [À VALIDER par le club].</p>
          <h3>Données traitées</h3>
          <p>Prénom de l’athlète, groupe d’appartenance, présence, retard (en minutes) ou absence (justifiée ou non), remarques libres de l’entraîneur. Aucun nom de famille, aucune coordonnée, aucune photo.</p>
          <p><b>Les remarques ne doivent contenir aucune information de santé</b> (blessure, maladie, traitement) ni aucune autre donnée sensible.</p>
          <h3>Personnes concernées</h3>
          <p>Les athlètes, pour la plupart mineurs. Leurs représentants légaux en sont informés par le club.</p>
          <h3>Destinataires</h3>
          <p>Uniquement les entraîneurs habilités, via un compte personnel. Sous-traitants techniques : Supabase (base de données) et Vercel (diffusion de l’application).</p>
          <h3>Durée de conservation</h3>
          <p><b>Les données sont conservées jusqu’à la fin de la saison sportive.</b> À l’issue de la saison, les fiches des athlètes, les présences et les remarques sont supprimées définitivement. Les sauvegardes techniques de l’hébergeur sont elles-mêmes écrasées selon leur cycle propre.</p>
          <h3>Vos droits</h3>
          <p>Vous pouvez demander l’accès, la rectification ou l’effacement des données d’un athlète, vous opposer à leur traitement ou en demander la limitation, en écrivant à : [À COMPLÉTER : adresse e-mail]. En cas de difficulté, vous pouvez saisir la CNIL (<a href="https://www.cnil.fr" target="_blank" rel="noreferrer">cnil.fr</a>).</p>
          <h3>Sécurité</h3>
          <p>Connexion chiffrée (HTTPS), accès réservé aux comptes validés, droits d’accès limités côté base de données, modification possible uniquement le jour de la séance.</p>
          <h3>Cookies et stockage local</h3>
          <p>Aucun cookie publicitaire ni outil de mesure d’audience. L’application utilise uniquement le stockage local de l’appareil pour la session de connexion et le mode hors ligne ; aucune police ou ressource externe n’est chargée.</p>
        </section>
      </div></main>
    </>
  )
}
