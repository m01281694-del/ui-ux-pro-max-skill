import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Intro } from '@/components/layout/Intro'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { Hero } from '@/sections/Hero'
import { Manifesto } from '@/sections/Manifesto'
import { Anatomy } from '@/sections/Anatomy'
import { CheesePull } from '@/sections/CheesePull'
import { Story } from '@/sections/Story'
import { Menu } from '@/sections/Menu'
import { Offers } from '@/sections/Offers'
import { Gallery } from '@/sections/Gallery'
import { Visit } from '@/sections/Visit'

export default function Home() {
  return (
    <>
      <Intro />
      <Header />
      <main id="contenu">
        <Hero />
        <Manifesto />
        <Anatomy />
        <CheesePull />
        <Story />
        <Menu />
        <Offers />
        <Gallery />
        <Visit />
      </main>
      <Footer />
      <CartDrawer />
    </>
  )
}
