import { Route, Routes } from 'react-router'
import { SoundProvider } from './audio/SoundProvider'
import { Backdrop } from './components/Backdrop'
import { Cursor } from './components/Cursor'
import { MusicDock } from './components/MusicDock'
import { Navbar } from './components/Navbar'
import { SecretEgg } from './components/SecretEgg'
import { MusicProvider } from './music/MusicProvider'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { useTheme } from './hooks/useTheme'
import { useA11y } from './state/a11y'

export default function App() {
  const { theme, toggle } = useTheme()
  const { enabled: a11y } = useA11y()

  return (
    <SoundProvider>
      {/* El reproductor envuelve toda la página: así el mando flotante y el
          de la sección de música comparten el mismo audio y la canción no
          se corta al pasar de uno a otro, ni al cambiar de ruta. */}
      <MusicProvider>
        {/* En modo de accesibilidad el fondo de estrellas y la mira no se
            montan: estorban a la lectura y gastan CPU en dibujar algo que
            el CSS oculta igualmente. */}
        {!a11y && <Backdrop />}
        {!a11y && <Cursor />}
        <Navbar theme={theme} onToggleTheme={toggle} />

        {/* La web es una sola página: todo lo que no sea la portada es 404. */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="*" element={<NotFound />} />
        </Routes>

        <SecretEgg />
        <MusicDock />
      </MusicProvider>
    </SoundProvider>
  )
}
