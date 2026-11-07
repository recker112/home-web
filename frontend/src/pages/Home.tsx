import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { About } from '../components/About'
import { Arcade } from '../components/Arcade'
import { Footer } from '../components/Footer'
import { Hero } from '../components/Hero'
import { Music } from '../components/Music'
import { Nodes } from '../components/Nodes'
import { Projects } from '../components/Projects'
import { Skills } from '../components/Skills'
import { AreaProvider } from '../state/AreaProvider'

/** La página única de siempre: todas las secciones una detrás de otra. */
export function Home() {
  const { hash } = useLocation()

  /* Desde otra ruta (la 404) la barra de navegación vuelve aquí con
     `/#seccion`. El navegador solo salta al ancla en la carga inicial, así
     que tras una navegación de cliente hay que hacerlo a mano. */
  useEffect(() => {
    if (!hash) return
    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' })
  }, [hash])

  return (
    <>
      <main>
        <Hero />
        <Nodes />
        {/* Skills y Proyectos comparten un único filtro por área */}
        <AreaProvider>
          <Skills />
          <Projects />
        </AreaProvider>
        <Arcade />
        <Music />
        <About />
      </main>

      <Footer />
    </>
  )
}
