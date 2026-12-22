import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '@/hooks/useT'

const CLAVE = 'gtc-cookies'
export const EVENTO_ABRIR_AVISO_COOKIES = 'gtc:abrir-aviso-cookies'
// Alto del aviso mientras está abierto: el chat flotante lo lee para subir por encima.
const VAR_ALTO_AVISO = '--alto-aviso-cookies'
// Marca en <html> mientras el aviso está abierto: en móvil el chat flotante se oculta
// hasta que la persona elige, para no tapar el botón principal ni el precio.
const ATRIBUTO_AVISO = 'data-aviso-cookies'

type Eleccion = 'aceptadas' | 'rechazadas'

function leerEleccion(): Eleccion | null {
  try {
    const v = localStorage.getItem(CLAVE)
    return v === 'aceptadas' || v === 'rechazadas' ? v : null
  } catch {
    return null
  }
}

function guardarEleccion(v: Eleccion) {
  try {
    localStorage.setItem(CLAVE, v)
  } catch {
    // Sin almacenamiento el aviso vuelve a salir en la próxima visita: es lo correcto.
  }
}

// Aviso de cookies (LSSI art. 22.2 + guía de cookies de la AEPD): la medición y la
// publicidad (GA4/Ads, LinkedIn, Meta) no se cargan hasta que la persona acepta, y
// rechazar está al mismo nivel que aceptar. Vercel Analytics no usa cookies y queda fuera.
export function AvisoCookies() {
  const t = useT()
  // Visible desde el primer render si no hay elección guardada: así el HTML
  // prerenderizado ya lo trae y no aparece con el JS (era el LCP en móvil,
  // medido el 16-oct-2026). Quien ya eligió lo ve desaparecer al hidratar.
  const [visible, setVisible] = useState(() => (typeof window === 'undefined' ? false : leerEleccion() === null))

  const aviso = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = aviso.current
    const raiz = document.documentElement
    // El HTML prerenderizado ya trae la marca y el alto (se generó con el aviso abierto):
    // si la persona ya eligió, se quitan al hidratar para que el chat vuelva a su sitio.
    if (!visible || !el) {
      raiz.style.removeProperty(VAR_ALTO_AVISO)
      raiz.removeAttribute(ATRIBUTO_AVISO)
      return
    }
    const publicar = () => raiz.style.setProperty(VAR_ALTO_AVISO, `${el.offsetHeight}px`)
    publicar()
    raiz.setAttribute(ATRIBUTO_AVISO, '')
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publicar)
    observador?.observe(el)
    return () => {
      observador?.disconnect()
      raiz.style.removeProperty(VAR_ALTO_AVISO)
      raiz.removeAttribute(ATRIBUTO_AVISO)
    }
  }, [visible])

  useEffect(() => {
    const abrir = () => setVisible(true)
    window.addEventListener(EVENTO_ABRIR_AVISO_COOKIES, abrir)
    return () => window.removeEventListener(EVENTO_ABRIR_AVISO_COOKIES, abrir)
  }, [])

  const aceptar = () => {
    guardarEleccion('aceptadas')
    window.__gtcCargarMedicion?.()
    setVisible(false)
  }

  const rechazar = () => {
    const habiaAceptado = leerEleccion() === 'aceptadas'
    guardarEleccion('rechazadas')
    setVisible(false)
    // Si ya estaban cargadas, recargar es la única forma de descargarlas.
    if (habiaAceptado) window.location.reload()
  }

  if (!visible) return null

  return (
    <div
      ref={aviso}
      data-testid="cookies-banner"
      role="dialog"
      aria-live="polite"
      aria-label={t('cookies_titulo')}
      className="fixed inset-x-0 bottom-0 z-[60] bg-cream border-t border-[rgba(6,46,85,.16)] px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-5 sm:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] lg:px-10"
    >
      <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row md:items-center gap-2 sm:gap-4 md:gap-8">
        <p className="font-body text-[11.5px] leading-[1.35] sm:text-[14px] sm:leading-relaxed text-ink-soft md:flex-1">
          <span className="hidden sm:inline text-ink font-bold">{t('cookies_titulo')}. </span>
          {t('cookies_texto')}{' '}
          <Link to="/politica-de-privacidad" className="underline text-ink hover:text-coral">
            {t('cookies_mas_info')}
          </Link>
        </p>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3 sm:flex-wrap">
          <button data-testid="cookies-rechazar" type="button" onClick={rechazar} className="ed-btn ed-btn-outline justify-center !py-2 sm:!py-3 !px-4 sm:!px-6 sm:min-w-[9.5rem]">
            {t('cookies_rechazar')}
          </button>
          <button data-testid="cookies-aceptar" type="button" onClick={aceptar} className="ed-btn ed-btn-primary justify-center !py-2 sm:!py-3 !px-4 sm:!px-6 sm:min-w-[9.5rem]">
            {t('cookies_aceptar')}
          </button>
        </div>
      </div>
    </div>
  )
}
