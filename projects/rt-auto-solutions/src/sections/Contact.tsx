import Image from 'next/image'
import { Formulaire } from '@/components/forms/Formulaire'
import { Icone, Info, itineraire, Titre } from '@/components/ui/commun'

export function Contact() {
  const route = itineraire()
  return (
    <section className="section section--dark contact" id="contact" aria-labelledby="contact-title">
      <div className="container">
        <div className="contact__grid">
          <div className="contact__info">
            <Titre surtitre="Notre magasin" id="contact-title" clair>Venez nous <em>rencontrer</em></Titre>
            <p className="lead" data-reveal>Rendez-vous directement dans notre magasin pour découvrir nos services et effectuer vos achats.</p>
            <p className="highlight" data-reveal><Icone nom="store" />Achat direct en magasin, sans rendez-vous</p>
            <div className="store" data-reveal>
              <Image src="/img/store-interior.webp" alt="Atelier automobile avec mur d’outillage" width={1400} height={933} sizes="(max-width: 900px) 100vw, 600px" />
              <span className="img-credit img-credit--overlay">Photo d’illustration, à remplacer par une photo du magasin</span>
            </div>
            <ul className="coords" data-reveal>
              <li><Icone nom="pin" /><div><span>Adresse</span><strong><Info cle="address" /></strong></div></li>
              <li><Icone nom="clock" /><div><span>Horaires</span><strong><Info cle="hours" /></strong></div></li>
              <li><Icone nom="phone" /><div><span>Téléphone</span><strong><Info cle="phone" /></strong></div></li>
              <li><Icone nom="mail" /><div><span>Email</span><strong><Info cle="email" /></strong></div></li>
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" className="btn btn--ghost" data-open="rendezvous"><Icone nom="calendar" /> Prendre rendez-vous</button>
              {route && <a className="btn btn--ghost" href={route} target="_blank" rel="noreferrer"><Icone nom="pin" /> Itinéraire</a>}
            </div>
          </div>
          <div className="contact__form-wrap">
            <h3 className="mb-6 text-2xl font-semibold">Écrivez-nous</h3>
            <Formulaire type="contact" />
          </div>
        </div>
      </div>
    </section>
  )
}
