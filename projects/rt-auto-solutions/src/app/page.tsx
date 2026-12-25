import { Avantages } from '@/sections/Avantages'
import { Colis } from '@/sections/Colis'
import { Confiance } from '@/sections/Confiance'
import { Contact } from '@/sections/Contact'
import { Engagements } from '@/sections/Engagements'
import { Entreprise } from '@/sections/Entreprise'
import { Etapes } from '@/sections/Etapes'
import { Garanties } from '@/sections/Garanties'
import { Pieces } from '@/sections/Pieces'
import { Projet } from '@/sections/Projet'
import { Questions } from '@/sections/Questions'
import { Showroom } from '@/sections/Showroom'
import { Univers } from '@/sections/Univers'
import { Vitrine } from '@/sections/Vitrine'

export default function Accueil() {
  return (
    <>
      <Showroom />
      <Confiance />
      <Entreprise />
      <Pieces />
      <Vitrine />
      <Univers />
      <Etapes />
      <Colis />
      <Avantages />
      <Garanties />
      <Projet />
      <Engagements />
      <Questions />
      <Contact />
    </>
  )
}
