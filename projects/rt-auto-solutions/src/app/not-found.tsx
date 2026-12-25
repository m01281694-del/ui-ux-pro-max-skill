import Link from 'next/link'

export default function Page() {
  return (
    <div className="bandeau bandeau--haut"><div className="container">
      <p className="eyebrow eyebrow--light"><span className="eyebrow__bar" />Erreur 404</p>
      <h1 className="h2">Cette page est <em>en panne</em></h1>
      <p className="lead my-6">Elle n’existe pas ou a été déplacée.</p>
      <div className="flex flex-wrap gap-3"><Link className="btn btn--red" href="/">Retour à l’accueil</Link><Link className="btn btn--ghost" href="/vehicules">Voir les véhicules</Link></div>
    </div></div>
  )
}
