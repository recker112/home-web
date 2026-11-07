import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { notFound } from '../data/site'
import { useSound } from '../audio/context'
import { PixelIcon } from '../components/PixelIcon'
import './NotFound.css'

/** Cualquier ruta que no sea la portada acaba aquí. */
export function NotFound() {
  const { pathname, key } = useLocation()
  const navigate = useNavigate()
  const sound = useSound()

  useEffect(() => {
    const previous = document.title
    document.title = notFound.docTitle
    return () => {
      document.title = previous
    }
  }, [])

  /* Si se llegó escribiendo la URL no hay historial dentro de la web, y
     "atrás" sacaría al visitante del sitio: en ese caso se va al inicio. */
  const canGoBack = key !== 'default'

  return (
    <main className="notfound">
      <div className="wrap notfound__inner">
        <p className="notfound__code" data-text={notFound.code} aria-hidden="true">
          {notFound.code}
        </p>
        <h1 className="notfound__title">{notFound.title}</h1>

        <div className="notfound__term panel">
          <p className="notfound__line">
            {notFound.prompt} <span className="notfound__path">{pathname}</span>
          </p>
          <p className="notfound__line notfound__line--error">
            bash: cd: {pathname}: {notFound.error}
          </p>
          <p className="notfound__line">
            $ <span className="notfound__caret" />
          </p>
        </div>

        <p className="notfound__text">{notFound.text}</p>

        <div className="notfound__actions">
          <Link
            className="btn btn--primary"
            to="/"
            onPointerEnter={() => sound.play('hover')}
            onClick={() => sound.play('click')}
          >
            <PixelIcon name="server" size={16} />
            {notFound.home}
          </Link>
          {canGoBack ? (
            <button
              className="btn"
              onPointerEnter={() => sound.play('hover')}
              onClick={() => {
                sound.play('click')
                navigate(-1)
              }}
            >
              <PixelIcon name="prev" size={16} />
              {notFound.back}
            </button>
          ) : null}
        </div>
      </div>
    </main>
  )
}
