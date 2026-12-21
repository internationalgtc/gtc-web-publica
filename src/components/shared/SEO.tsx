import { Helmet } from 'react-helmet-async'
import { CIFRAS } from '@/data/cifras'
import { TELEFONO_E164 } from '@/data/contacto'

interface SEOProps {
  title: string
  description: string
  path?: string
  image?: string
  type?: string
  faqSchema?: object
  keywords?: string
  breadcrumbs?: Array<{ name: string; url: string }>
  /** Pide a los buscadores que NO la indexen (404 y páginas retiradas). */
  noIndex?: boolean
  /** Artículo del blog: suma los datos estructurados de artículo. */
  articulo?: { fechaIso: string; autor: string; imagen?: string }

}

const BASE_URL = 'https://www.globaltalent-connections.com'
// Imagen al compartir un enlace: el logo sobre el azul de la marca, sin textos (20-nov-2026). La de antes decía
// «Ahorra hasta 52 %» y «Asistentes Virtuales», que la guía de nomenclatura del 16-nov veta. Nombre nuevo para
// que Slack, LinkedIn y WhatsApp no sigan mostrando la vieja guardada.
const DEFAULT_IMAGE = `${BASE_URL}/og-gtc.jpg?v=2`

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Global Talent Connections',
  url: BASE_URL,
  logo: `${BASE_URL}/logo-gtc.png`,
  description:
    'Servicios de soporte para empresas en 11 áreas, con un equipo de profesionales en Latinoamérica coordinado por Global Talent Connections. Tú defines el resultado; nosotros organizamos el trabajo.',
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'sales',
    availableLanguage: ['Spanish', 'English'],
  },
  sameAs: [
    'https://www.linkedin.com/company/global-talent-connections-gtc',
    'https://www.instagram.com/globaltalentconnections/',
    'https://www.facebook.com/people/Global-Talent-Connections/61570361473550/',
  ],
}

const LOCAL_BUSINESS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: 'Global Talent Connections',
  url: BASE_URL,
  logo: `${BASE_URL}/logo-gtc.png`,
  image: `${BASE_URL}/og-gtc.png?v=2`,
  // Las cifras salen de src/data/cifras.ts, igual que en la home.
  description:
    `Servicio de soporte remoto gestionado para empresas españolas, con ${CIFRAS.profesionales.enFrase.es} trabajando en ${CIFRAS.empresas.enFrase.es}. Una factura mensual y un servicio medido y con seguimiento.`,
  telephone: TELEFONO_E164,
  email: 'info@globaltalent-connections.com',
  priceRange: '€€',
  currenciesAccepted: 'EUR',
  paymentAccepted: 'Transferencia bancaria, Stripe',
  areaServed: [
    { '@type': 'Country', name: 'Spain' },
    { '@type': 'Country', name: 'Argentina' },
    { '@type': 'Country', name: 'Mexico' },
    { '@type': 'Country', name: 'Colombia' },
    { '@type': 'Country', name: 'Venezuela' },
  ],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Alicante',
    addressRegion: 'Comunidad Valenciana',
    addressCountry: 'ES',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 38.3452,
    longitude: -0.4815,
  },
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '09:00',
      closes: '18:00',
    },
  ],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Servicio de soporte remoto gestionado',
    itemListElement: [
      { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Soporte remoto administrativo' } },
      { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Soporte remoto de marketing digital' } },
      { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Soporte remoto de ventas' } },
      { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Soporte remoto financiero' } },
      { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Soporte remoto de atención al cliente' } },
    ],
  },
  sameAs: [
    'https://www.linkedin.com/company/global-talent-connections-gtc',
    'https://www.instagram.com/globaltalentconnections/',
    'https://www.facebook.com/people/Global-Talent-Connections/61570361473550/',
  ],
}

const DEFAULT_KEYWORDS =
  'servicio de soporte remoto, soporte remoto gestionado, asistencia virtual gestionada, servicios gestionados para empresas, ' +
  'externalización de tareas administrativas, soporte comercial remoto, Global Talent Connections'

export default function SEO({
  title,
  description,
  path = '',
  image = DEFAULT_IMAGE,
  type = 'website',
  faqSchema,
  keywords,
  breadcrumbs,
  noIndex,
  articulo,
}: SEOProps) {
  const fullTitle = title === 'Home'
    ? 'Global Talent Connections | Servicio de soporte remoto gestionado para empresas'
    : `${title} | Global Talent Connections`
  const url = `${BASE_URL}${path}`

  const breadcrumbSchema = breadcrumbs && breadcrumbs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: BASE_URL },
      ...breadcrumbs.map((crumb, i) => ({
        '@type': 'ListItem',
        position: i + 2,
        name: crumb.name,
        item: `${BASE_URL}${crumb.url}`,
      })),
    ],
  } : null

  const articuloSchema = articulo ? {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    datePublished: articulo.fechaIso,
    dateModified: articulo.fechaIso,
    inLanguage: 'es',
    mainEntityOfPage: url,
    ...(articulo.imagen ? { image: `${BASE_URL}${articulo.imagen}` } : {}),
    author: { '@type': 'Organization', name: articulo.autor, url: BASE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Global Talent Connections',
      logo: { '@type': 'ImageObject', url: `${BASE_URL}/logo-gtc.png` },
    },
  } : null

  // defer={false}: react-helmet escribe <title>/<meta> en el acto, no en el
  // próximo requestAnimationFrame. En el prerender se renderizan dos páginas a
  // la vez y la que queda en segundo plano no recibe rAF: se guardaba con el
  // título de la home y sin description ni canonical (/nosotros,
  // /asistente-virtual, /politica-de-privacidad, 28-sep-2026).
  return (
    <Helmet defer={false}>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noIndex && <meta name="robots" content="noindex, follow" />}
      <meta name="keywords" content={keywords ?? DEFAULT_KEYWORDS} />
      <link rel="canonical" href={url} />

      {/* Hreflang: la web tiene una sola URL por página y el HTML que lee Google
          está en español. No se declara versión en inglés porque no existe una
          dirección propia para ese idioma. */}
      <link rel="alternate" hrefLang="es" href={url} />
      <link rel="alternate" hrefLang="x-default" href={url} />

      {/* Open Graph */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:type" content={type} />
      <meta property="og:locale" content="es_ES" />
      <meta property="og:site_name" content="Global Talent Connections" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@globaltalentco" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {/* JSON-LD Schema */}
      <script type="application/ld+json">
        {JSON.stringify(ORGANIZATION_SCHEMA)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(LOCAL_BUSINESS_SCHEMA)}
      </script>
      {faqSchema && (
        <script type="application/ld+json">
          {JSON.stringify(faqSchema)}
        </script>
      )}
      {articuloSchema && (
        <script type="application/ld+json">
          {JSON.stringify(articuloSchema)}
        </script>
      )}
      {breadcrumbSchema && (
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbSchema)}
        </script>
      )}
    </Helmet>
  )
}
