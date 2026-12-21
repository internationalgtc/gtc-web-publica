import { Fragment, useEffect, useRef, type ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { MessageCircle, Phone } from 'lucide-react'
import SEO from '@/components/shared/SEO'
import { FormularioLead } from '@/components/shared/FormularioLead'
import { EASE, Reveal } from '@/components/shared/EditorialReveal'
import { TELEFONO, TEL_LINK, WHATSAPP_LINK } from '@/data/contacto'
import { trackContacto } from '@/lib/tracking'
import { RESENAS_GOOGLE, RESUMEN_GOOGLE, URL_FICHA_GOOGLE } from '@/data/resenasGoogle'
import { CIFRAS } from '@/data/cifras'
import { t } from '@/lib/translations'
import { PREGUNTAS_LANDING, esquemaPreguntas } from '@/data/preguntasFrecuentes'
import logoDark from '@/assets/logos/logo-gtc-negro.png'

// Landing para tráfico de pago (Google Ads «asistente virtual»). Va FUERA del
// Layout a propósito: sin menú ni enlaces a blog/empleos, para que quien llega
// de un anuncio solo pueda hacer una cosa. Copy solo en español: los anuncios
// son para España y aquí no hay selector de idioma.
//
// Diseño «A · Revista» (28-sep-2026), lienzo A-anuncio-movil. El escritorio no
// tiene maqueta propia: usa el mismo lenguaje que la portada (src/pages/Index.tsx).

const AREAS = [
  ['Administración', 'Operaciones y soporte'],
  ['Finanzas y contabilidad', 'Control y gestión'],
  ['Marketing digital', 'Campañas y contenido'],
  ['Atención al cliente', 'Soporte y seguimiento'],
  ['Ventas', 'Prospección y seguimiento'],
  ['Automatización e IA', 'Procesos y tecnología'],
]

// Los mismos pasos que la portada (home_proc_1…4 de translations.ts).
const PASOS = [1, 2, 3, 4].map(n => [t(`home_proc_${n}_t`, 'es'), t(`home_proc_${n}_d`, 'es')] as const)
const ROMANOS = ['i.', 'ii.', 'iii.', 'iv.']

// Las preguntas salen de src/data/preguntasFrecuentes.ts (las mismas que la home).
const FAQ = PREGUNTAS_LANDING.map(({ pregunta, respuesta }) => [pregunta.es, respuesta.es] as const)
const FAQ_SCHEMA = esquemaPreguntas(PREGUNTAS_LANDING, 'es')

const RESENAS = ['Sergio Varo', 'Ingrid De Cordido']
  .map(autor => RESENAS_GOOGLE.find(r => r.autor === autor))
  .filter((r): r is NonNullable<typeof r> => !!r && !!r.texto)

// Mismas cifras que la home: salen de src/data/cifras.ts. Las reseñas, del
// mismo resumen de Google que usa la home.
// La de reseñas enlaza a la ficha pública de Google.
const CIFRAS_ENCABEZADO: { v: string; l: string; href?: string }[] = [
  { v: CIFRAS.empresas.numero.es, l: CIFRAS.empresas.sustantivo.es },
  { v: CIFRAS.profesionales.numero.es, l: CIFRAS.profesionales.sustantivo.es },
  { v: `${RESUMEN_GOOGLE.rating.toFixed(1).replace('.', ',')} ★`, l: `${RESUMEN_GOOGLE.total} reseñas en Google`, href: URL_FICHA_GOOGLE },
]

/** Tamaño real de los objetos 3D (public/img/3d): reserva el lugar antes de cargar. */
const IMG_3D = { width: 1200, height: 655 }

const H2 = 'ed-serif font-[330] text-navy leading-[1.08] tracking-[-0.015em] text-[clamp(30px,8.7vw,36px)] sm:text-[44px] lg:text-[clamp(44px,4.2vw,60px)] [text-wrap:balance]'

/* ——— Piezas comunes (mismo lenguaje que la portada) ——— */

function Wrap({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[72px] ${className}`}>{children}</div>
}

/** Etiqueta de sección: «01 · Lo que cuesta de verdad». */
function SecTag({ n, name, nameAs = 'span' }: { n: string; name: string; nameAs?: 'span' | 'h2' }) {
  const Name = nameAs
  return (
    <div className="ed-label flex flex-wrap gap-x-3 gap-y-1 text-ink-soft">
      <span className="font-semibold text-navy">{n}</span>
      <Name>{name}</Name>
    </div>
  )
}

/** Etiqueta arriba en móvil; a la izquierda del título en escritorio. */
function SecHead({ tag, children }: { tag: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-[18px] lg:gap-14 items-end">
      <Reveal>{tag}</Reveal>
      <Reveal delay={0.08}>{children}</Reveal>
    </div>
  )
}

function Img3D({ src, className }: { src: string; className: string }) {
  return <img src={src} alt="" {...IMG_3D} loading="lazy" decoding="async" className={className} />
}

function Estrellas({ size = 16 }: { size?: number }) {
  return (
    <span className="flex gap-1" role="img" aria-label="5 de 5 estrellas">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" className="fill-gold-deep" aria-hidden="true">
          <path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z" />
        </svg>
      ))}
    </span>
  )
}

/* ——— CABECERA ——— */

function Cabecera() {
  return (
    <header className="border-b border-navy/15">
      <Wrap className="h-[72px] flex items-center justify-between gap-3">
        <Link to="/" aria-label="Global Talent Connections" className="shrink-0 inline-flex items-center min-h-[44px]">
          <img src={logoDark} alt="Global Talent Connections" width={480} height={131} className="h-[30px] w-auto" />
        </Link>
        {/* Un solo número para llamar y para WhatsApp: el círculo llama, la píldora abre WhatsApp. */}
        <div className="flex items-center gap-2">
          <a
            href={TEL_LINK}
            aria-label={`Llamar al ${TELEFONO}`}
            onClick={() => trackContacto('telefono', 'asistente-virtual-cabecera')}
            className="w-11 h-11 rounded-full border border-navy/25 grid place-items-center text-navy hover:bg-cream-2 hover:text-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <Phone className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </a>
          <a
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Escribir por WhatsApp al ${TELEFONO}`}
            onClick={() => trackContacto('whatsapp', 'asistente-virtual-cabecera')}
            className="h-11 px-4 rounded-full bg-navy text-cream inline-flex items-center gap-2 font-label font-semibold text-sm hover:bg-navy-deep hover:text-cream transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.8} aria-hidden="true" />
            WhatsApp
            <span className="hidden md:inline font-normal text-cream/80">· {TELEFONO}</span>
          </a>
        </div>
      </Wrap>
    </header>
  )
}

/* ——— ENCABEZADO ——— */

/** Franja de video. Sin autoplay en el HTML: arranca por JS y, con
 *  prefers-reduced-motion, se queda quieto en el póster. */
/** Cuándo cargar el mp4 del hero: nunca en el prerender ni con
 *  prefers-reduced-motion, nunca en móvil (628 KB que compiten con el LCP), y
 *  en escritorio recién después de `load`. Hasta entonces se ve el póster,
 *  que es una <img> precargada: el LCP es esa imagen, no un video a medio
 *  bajar (spec de Ariel, 16-oct-2026, PR 4; medido LCP 5,3 s → objetivo < 2,5 s). */
function useCargarVideoHero(reduced: boolean | null) {
  const [conVideo, setConVideo] = useState(false)
  useEffect(() => {
    if (reduced) return
    if (typeof window === 'undefined' || window.__PRERENDER_INJECTED || navigator.webdriver) return
    if (!window.matchMedia('(min-width: 1024px)').matches) return
    const arrancar = () => setConVideo(true)
    if (document.readyState === 'complete') {
      const id = window.setTimeout(arrancar, 300)
      return () => window.clearTimeout(id)
    }
    window.addEventListener('load', arrancar, { once: true })
    return () => window.removeEventListener('load', arrancar)
  }, [reduced])
  return conVideo
}

function VideoEncabezado() {
  const reduced = useReducedMotion()
  const conVideo = useCargarVideoHero(reduced)
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    video.muted = true
    if (reduced) {
      video.pause()
      return
    }
    video.play().catch(() => {})
  }, [reduced, conVideo])

  return (
    <div className="relative overflow-hidden h-[190px] sm:h-[240px] lg:h-[200px]" aria-hidden="true">
      <>
      <img
        src="/videos/hero-gtc-poster.webp"
        alt=""
        className="absolute inset-0 w-full h-full object-cover object-[30%_50%]"
        decoding="async"
        aria-hidden="true"
      />
      {conVideo && (
        <video
          ref={ref}
          className="absolute inset-0 w-full h-full object-cover object-[30%_50%]"
          src="/videos/hero-gtc.mp4"
            autoPlay
        muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
        />
      )}
      </>
      {/* Velo crema de la portada (62 % → 48 % → 70 %): el video siempre suave. */}
      <div className="absolute inset-0 ed-hero-velo-v" />
      <div className="absolute inset-x-0 bottom-0 h-[70px] bg-gradient-to-b from-cream/0 to-cream" />
    </div>
  )
}

/* Reveal enmascarado por palabra, como el titular de la portada. «1.300 €» va
   con espacio duro para que el símbolo no quede solo en otra línea. */
const TITULO_A = 'Soporte remoto gestionado'
const TITULO_B = 'desde 1.300 €/mes.'

function Titular() {
  const palabras = [
    ...TITULO_A.split(' ').map(w => ({ w, em: false })),
    ...TITULO_B.split(' ').map(w => ({ w, em: true })),
  ]
  return (
    <h1 className="ed-serif font-[340] text-navy leading-[1.02] tracking-[-0.02em] text-[clamp(38px,11.2vw,46px)] sm:text-[58px] lg:text-[clamp(56px,5.2vw,78px)] [text-wrap:balance]">
      {palabras.map((p, i) => (
        <Fragment key={i}>
          <span className={`inline-block overflow-hidden align-bottom pb-[0.1em] -mb-[0.1em] ${p.em ? 'pr-[0.05em]' : ''}`}>
            <motion.span
              className={`inline-block ${p.em ? 'ed-serif-it' : ''}`}
              initial={false}
              animate={{ y: 0 }}
              transition={{ duration: 1.15, ease: EASE, delay: 0.15 + i * 0.055 }}
            >
              {p.w}
            </motion.span>
          </span>{' '}
        </Fragment>
      ))}
    </h1>
  )
}

/** Tarjeta navy con el precio y el formulario. El formulario es el de siempre
 *  (FormularioLead, misma configuración: envío a Nexus + UTM/referrer/geo +
 *  conversiones); acá solo cambian el contenedor y el estilo (.ed-form-anuncio). */
function TarjetaFormulario() {
  return (
    <div id="solicitar" className="scroll-mt-4 bg-navy text-cream rounded-[26px] lg:rounded-[28px] px-5 py-[26px] sm:p-8 lg:p-10 flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <span className="ed-serif font-[330] leading-none whitespace-nowrap text-[40px] lg:text-[48px]">
          1.300 €<span className="text-base text-cream/70"> /mes</span>
        </span>
        <span className="ed-label text-gold">Una factura</span>
      </div>
      <p className="text-[14px] lg:text-[15px] leading-[1.5] text-cream/80">Una factura mensual por el servicio. Coordinación y control de calidad incluidos.</p>
      <div className="ed-form-anuncio mt-1.5">
        <FormularioLead formulario="asistente-virtual" cta="Quiero mi propuesta" contexto="Landing asistente virtual" modoCaptacion="express" />
      </div>
    </div>
  )
}

function Encabezado() {
  return (
    <section aria-label="Servicio de soporte remoto para empresas">
      <VideoEncabezado />
      <div className="max-w-[1440px] mx-auto px-3 sm:px-8 lg:px-[72px] grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-[26px] lg:gap-16 items-start">
        <div className="px-2 sm:px-0 pt-1.5 lg:pt-2 flex flex-col gap-[18px] lg:gap-6">
          <Reveal delay={0} y={0}>
            <p className="ed-label text-ink-soft">Servicio de soporte remoto para empresas · España</p>
          </Reveal>
          <Titular />
          <Reveal delay={0.6} y={20}>
            <p className="text-[16px] sm:text-[18px] lg:text-[19px] leading-[1.55] text-ink-soft max-w-[34em] [text-wrap:pretty]">
              Nuestro equipo gestiona el servicio y te presenta los resultados cada semana. Administración, finanzas, marketing o automatización con IA. En marcha en 5 días hábiles y sin permanencia.
            </p>
          </Reveal>
          <Reveal delay={0.7} y={20}>
            <div className="grid grid-cols-3 border-y border-navy/15">
              {CIFRAS_ENCABEZADO.map(({ v, l, href }, i) => {
                const cifra = (
                  <>
                    <span className="ed-serif text-navy leading-[1.1] text-[clamp(18px,5.6vw,22px)] sm:text-[26px] lg:text-[30px]">{v}</span>
                    <span className={`text-[12px] sm:text-[13px] lg:text-sm leading-snug text-ink-soft ${href ? 'underline decoration-navy/25 underline-offset-4' : ''}`}>{l}</span>
                  </>
                )
                const clases = `py-3.5 lg:py-5 flex flex-col gap-1 min-w-0 ${i > 0 ? 'pl-3 sm:pl-5 border-l border-navy/15' : 'pr-2'}`
                return href ? (
                  <a
                    key={l}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${clases} transition-colors hover:text-navy focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy`}
                  >
                    {cifra}
                  </a>
                ) : (
                  <div key={l} className={clases}>
                    {cifra}
                  </div>
                )
              })}
            </div>
          </Reveal>
        </div>
        <TarjetaFormulario />
      </div>
    </section>
  )
}

/* ——— 02 CÓMO FUNCIONA ——— */

function Proceso() {
  return (
    <section id="proceso" className="pt-16 lg:pt-[110px]">
      <Wrap>
        <SecHead tag={<SecTag n="02" name="Cómo funciona" />}>
          <h2 className={H2}>
            {t('home_proceso_h2_a', 'es')} <span className="ed-serif-it">{t('home_proceso_h2_b', 'es')}</span>
          </h2>
        </SecHead>
        <div className="mt-6 lg:mt-14 grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-4 lg:gap-16 items-center">
          <Reveal>
            <ol className="border-t border-navy/15">
              {PASOS.map(([h, p], i) => (
                <li key={h} className="grid grid-cols-[34px_minmax(0,1fr)] lg:grid-cols-[56px_minmax(0,1fr)] gap-2 py-[18px] lg:py-7 border-b border-navy/15">
                  <span className="ed-serif-it text-[20px] lg:text-[24px] text-navy" aria-hidden="true">{ROMANOS[i]}</span>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="ed-serif font-normal text-navy leading-[1.15] text-[22px] lg:text-[30px]">{h}</h3>
                    <p className="text-[14px] lg:text-[16px] leading-[1.5] text-ink-soft">{p}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal delay={0.1}>
            <Img3D src="/img/3d/proceso.webp" className="ed-3d w-full h-[190px] sm:h-[280px] lg:h-[340px] object-cover" />
          </Reveal>
        </div>
      </Wrap>
    </section>
  )
}

/* ——— 03 ÁREAS ——— */

function Areas() {
  return (
    <section id="areas" className="pt-12 lg:pt-[110px]">
      <Wrap>
        <SecHead tag={<SecTag n="03" name="Áreas" />}>
          <h2 className={H2}>
            Un servicio para <span className="ed-serif-it">cada necesidad.</span>
          </h2>
        </SecHead>
        <Reveal className="mt-[18px] lg:mt-14">
          <ul className="grid grid-cols-2 md:grid-cols-3 border-t border-l border-navy/15">
            {AREAS.map(([n, s]) => (
              <li key={n} className="px-3.5 py-4 sm:p-6 lg:px-8 lg:py-9 border-r border-b border-navy/15 flex flex-col gap-1.5">
                <span className="ed-serif text-navy leading-[1.15] text-[19px] sm:text-[22px] lg:text-[28px]">{n}</span>
                <span className="text-[12.5px] sm:text-[14px] lg:text-[15px] text-ink-soft">{s}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </Wrap>
    </section>
  )
}

/* ——— 04 RESEÑAS ———
   Salen de src/data/resenasGoogle.ts (fuente única de reseñas), tal cual. */

function Resenas() {
  const [principal, ...otras] = RESENAS
  return (
    <section id="resenas" className="mt-14 lg:mt-[110px] bg-cream-2 py-12 lg:py-[100px]">
      <Wrap>
        <Reveal>
          <SecTag n="04" name="Clientes reales · reseñas verificadas en Google" nameAs="h2" />
        </Reveal>
        <div className="mt-[22px] lg:mt-12 grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-[22px] lg:gap-14 items-center">
          {principal?.texto && (
            <Reveal>
              <figure className="flex flex-col gap-3 lg:gap-5">
                <Estrellas />
                <blockquote className="ed-serif-it text-navy leading-[1.3] tracking-[-0.01em] text-[24px] sm:text-[30px] lg:text-[clamp(32px,3vw,42px)] [text-wrap:pretty]">
                  “{principal.texto.es}”
                </blockquote>
                <figcaption className="text-[13px] lg:text-[15px] text-ink-soft">
                  <strong className="text-navy">{principal.autor}</strong> · reseña en Google
                </figcaption>
              </figure>
            </Reveal>
          )}
          {otras.map(r => (
            <Reveal key={r.autor} delay={0.1}>
              <figure className="bg-cream rounded-[18px] lg:rounded-[22px] p-5 lg:p-8 flex flex-col gap-2.5 lg:gap-4">
                <Estrellas size={14} />
                <blockquote className="ed-serif text-navy leading-[1.45] text-[17px] lg:text-[20px]">“{r.texto?.es}”</blockquote>
                <figcaption className="text-[13px] lg:text-[15px] text-ink-soft">
                  <strong className="text-navy">{r.autor}</strong> · reseña en Google
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </Wrap>
    </section>
  )
}

/* ——— 05 PREGUNTAS ———
   Las mismas que los datos estructurados FAQPage de esta página. */

function Preguntas() {
  return (
    <section id="preguntas" className="pt-12 lg:pt-[110px]">
      <Wrap className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3.5 lg:gap-14">
        <Reveal>
          <SecTag n="05" name="Preguntas frecuentes" nameAs="h2" />
        </Reveal>
        <div className="ed-faq border-t border-navy/15">
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group border-b border-navy/15 py-[18px] lg:py-6">
              <summary className="ed-serif text-navy list-none cursor-pointer flex justify-between items-start gap-3.5 min-h-[44px] leading-snug text-[19px] sm:text-[22px] lg:text-[26px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy">
                {q}
                <span aria-hidden="true" className="font-label font-light shrink-0">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>
              <p className="mt-2.5 text-[14px] lg:text-[17px] leading-[1.55] text-ink-soft max-w-[40em]">{a}</p>
            </details>
          ))}
        </div>
      </Wrap>
    </section>
  )
}

/* ——— CIERRE ——— */

function Cierre() {
  return (
    <section className="pt-14 lg:pt-[110px] max-w-[1440px] mx-auto px-3 sm:px-8 lg:px-[72px]">
      <Reveal className="bg-navy text-cream rounded-[26px] lg:rounded-[32px] overflow-hidden px-[22px] pt-9 pb-4 sm:p-10 lg:px-16 lg:py-14 grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-4 lg:gap-10 items-center">
        <div className="flex flex-col items-start gap-4 lg:gap-6">
          <h2 className="ed-serif font-[320] leading-[1.04] tracking-[-0.015em] text-[38px] sm:text-[48px] lg:text-[clamp(52px,5vw,72px)]">
            ¿Qué quieres <span className="ed-serif-it text-gold">delegar?</span>
          </h2>
          <p className="ed-label text-cream/75 leading-[1.6]">Desde 1.300 €/mes · Sin permanencia · Una factura al mes</p>
          <a href="#solicitar" className="ed-pill bg-coral text-navy hover:bg-coral-hover hover:text-navy focus-visible:outline-gold">
            Quiero mi propuesta
          </a>
        </div>
        <Img3D src="/img/3d/conexion-navy.webp" className="ed-3d-navy w-full h-[170px] sm:h-[240px] lg:h-[300px] object-cover" />
      </Reveal>
    </section>
  )
}

/* ——— BARRA FIJA (móvil y tableta) ———
   Mide 60 px y flota a 12 px del borde: su tope queda a 72 px. El botón de
   ayuda del chat, en esta ruta, está a 84 px (ChatWidget): no tapa «Solicitar». */

function BarraFija() {
  return (
    <div className="lg:hidden fixed inset-x-3 bottom-3 z-40 sm:max-w-[520px] sm:mx-auto bg-navy-deep text-cream rounded-full pl-5 pr-2 py-2 flex items-center justify-between gap-3 shadow-[0_18px_40px_-12px_rgba(4,30,58,0.55)]">
      <span className="flex flex-col leading-[1.2] min-w-0">
        <span className="text-xs text-cream/70">Soporte remoto</span>
        <strong className="text-[15px] whitespace-nowrap">desde 1.300 €/mes</strong>
      </span>
      <span className="flex items-center gap-1.5 shrink-0">
        <a
          href={WHATSAPP_LINK}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Escribir por WhatsApp al ${TELEFONO}`}
          onClick={() => trackContacto('whatsapp', 'asistente-virtual-barra')}
          className="w-11 h-11 rounded-full bg-cream/[0.12] text-cream grid place-items-center hover:bg-cream/20 hover:text-cream transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          <MessageCircle className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
        </a>
        <a
          href="#solicitar"
          className="h-11 px-5 rounded-full bg-coral text-navy inline-flex items-center font-label font-semibold text-[15px] hover:bg-coral-hover hover:text-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        >
          Solicitar
        </a>
      </span>
    </div>
  )
}

export default function AsistenteVirtual() {
  return (
    <div className="bg-cream text-ink">
      <SEO
        title="Servicio de soporte remoto para empresas"
        description="Soporte remoto gestionado desde 1.300 €/mes. Nuestro equipo gestiona el servicio y te presenta los resultados cada semana. En marcha en 5 días hábiles, sin permanencia."
        path="/asistente-virtual"
        keywords="servicio de soporte remoto, soporte remoto gestionado, soporte remoto para empresas, asistencia virtual gestionada, soporte remoto precio, externalizar tareas administrativas"
        faqSchema={FAQ_SCHEMA}
      />

      <Cabecera />

      <main id="main-content">
        <Encabezado />
        <Proceso />
        <Areas />
        <Resenas />
        <Preguntas />
        <Cierre />
      </main>

      <footer className="mt-14 lg:mt-20 border-t border-navy/15">
        <Wrap className="pt-5 pb-[100px] lg:pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[12.5px] lg:text-sm text-ink-soft">
          <span>© {new Date().getFullYear()} Global Talent Connections · Alicante, España</span>
          <Link to="/politica-de-privacidad" className="self-start inline-flex items-center min-h-[44px] text-ink-soft underline underline-offset-4 hover:text-navy">
            Política de privacidad
          </Link>
        </Wrap>
      </footer>

      <BarraFija />
    </div>
  )
}
