#!/usr/bin/env node
// Guardia de mensaje y vocabulario del texto visible de la web de empresas.
//
// Global Talent Connections vende un servicio de soporte remoto gestionado.
// No promete («garantía»), no contrata por el cliente y no habla como una
// agencia de talento. Este script mira el HTML ya compilado (lo que lee quien
// visita la web y lo que lee un buscador) y falla si aparece algo de las
// listas CERRADAS de abajo. No es un análisis de estilo: solo esas listas.
//
// Qué mira, de cada ruta prerenderizada y de llms.txt:
//   (además de spa.html y 404.html, el esqueleto con las metas de index.html)
//   nodos de texto, <title>, meta description / keywords / og / twitter,
//   atributos alt, aria-label, title y placeholder, y los valores de texto del
//   JSON-LD. Además, los textos de ChatWidget.tsx y chatbotData.ts (el chat
//   no está en el HTML hasta que se abre).
// Qué NO mira: id, href, src, class, nombres de archivo y claves (id="garantias",
//   garantia.webp y #garantias no se tocan: son identificadores, no texto).
//
// Uso:
//   node scripts/verificar-frases.mjs <dist> [--fuentes <raiz>]  → 1 si hay hallazgos, 2 si falta algo
//   node scripts/verificar-frases.mjs <dist> --inventario        → lista, sin fallar, «talento / perfil / selección»
//   node scripts/verificar-frases.mjs --probar                   → prueba el propio verificador con casos fijos
//
// No va en `npm test`: necesita un dist compilado con PRERENDER=1.
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

// --- Listas cerradas (sin tildes, en minúsculas, con límites de palabra) -----------
// Se aplican sobre el texto normalizado (minúsculas y sin tildes), así que
// «Garantías», «GARANTIZADO» y «garantizamos» caen igual.
export const LISTAS = {
  garantia: [/\bgarant\w*/g],
  // Las mismas formas de contratar que scripts/verificar-vocabulario.mjs.
  // «contrato» y «contratos» como sustantivo NO están prohibidos.
  contratar: [
    /\bcontrat(?:ar|a|an|as|ado|ados|ada|adas|amos|aremos|ando|e|es|en)\b/g,
    /\bcontrataci(?:on|ones)\b/g,
  ],
  tus_asistentes: [/\btus asistentes\b/g],
  agencia: [
    /\btalento remoto adecuado\b/g,
    /\bsolicitar talento\b/g,
    /\bque perfil necesita\b/g,
    /\bpuentes entre mercados\b/g,
    /\bflujo de talento\b/g,
    /\bno buscamos perfiles\b/g,
    /\btalento perfecto\b/g,
    /\bbusqueda de talento\b/g,
    /\bshortlist\b/g,
    /\bseleccion de candidatos\b/g,
  ],
}

// Inventario NO exigido (no hace fallar nada): para decidir una segunda tanda.
const INVENTARIO = {
  talento: [/\btalentos?\b/g],
  perfil: [/\bperfil(?:es)?\b/g],
  seleccion: [/\bselecci(?:on|ones)\b/g, /\bseleccion(?:ar|amos|ado|ados|ada|adas)\b/g],
}

// --- Excepciones: se imprimen siempre, nunca pasan en silencio ---------------------
// Cada una dice qué fragmento exacto deja pasar, en qué ruta o archivo y por qué.
// Agregar una es una decisión que ve Ariel en el PR.
export const EXCEPCIONES = [
  // Política de privacidad: «servicio contratado» es la expresión de la base jurídica
  // «ejecución contractual» (RGPD art. 6.1.b). PR #116 la dejó a propósito en lugar de
  // «contratación de asistentes», y scripts/verificar-vocabulario.mjs ya exceptúa estas
  // claves (pp_N_d) con el visto bueno de la auditoría legal. Cambiarla es una decisión
  // de Antonio y del asesor, no de este punto.
  { donde: '/politica-de-privacidad', hallazgo: 'contratado', fragmento: 'gestionar la prestacion del servicio contratado', motivo: 'base jurídica «ejecución contractual» (pp_3_d); redactada con la auditoría legal y #116' },
  { donde: '/politica-de-privacidad', hallazgo: 'contratados', fragmento: 'ejecucion contractual (gestion de servicios contratados)', motivo: 'base jurídica «ejecución contractual» (pp_4_d); ídem' },
]

const RUTAS = ['', 'nosotros', 'servicios', 'contacto', 'que-es-gtc', 'diagnostico-delegar', 'asistente-virtual', 'blog', 'politica-de-privacidad']
const FUENTES_CHAT = ['src/components/ChatWidget.tsx', 'src/data/chatbotData.ts']

// --- Utilidades ------------------------------------------------------------------
export const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decodificar = (t) =>
  t.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (m, hex, dec, nombre) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16))
    if (dec) return String.fromCodePoint(parseInt(dec, 10))
    return ENTIDADES[nombre.toLowerCase()] ?? m
  })

const limpiar = (t) => decodificar(t).replace(/\s+/g, ' ').trim()

/** Busca en un texto las listas dadas. Devuelve [{ lista, hallazgo }]. */
export function buscar(texto, listas = LISTAS) {
  const n = normalizar(texto)
  const out = []
  for (const [lista, patrones] of Object.entries(listas)) {
    for (const rx of patrones) {
      for (const m of n.matchAll(new RegExp(rx.source, 'g'))) out.push({ lista, hallazgo: m[0] })
    }
  }
  return out
}

// --- Extracción de texto visible de un HTML --------------------------------------
const TAG = /<\/?[a-zA-Z][^\s>/]*(?:"[^"]*"|'[^']*'|[^>"'])*>/g
export const TIPO_BLOQUE = 'texto (bloque)'
// Etiquetas que no cortan una frase al leerla (el navegador las pega al texto vecino).
const ETIQUETA_EN_LINEA = /^<\/?(?:a|abbr|b|bdi|bdo|cite|code|data|dfn|em|i|kbd|mark|q|s|samp|small|span|strong|sub|sup|time|u|var|wbr|font|del|ins)(?![\w-])/i
const ATRIBUTO = /(?<![\w-])(alt|aria-label|title|placeholder)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi
const ATRIBUTO_META = (nombre, etiqueta) => new RegExp(`(?<![\\w-])${nombre}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(etiqueta)
// Claves del JSON-LD que son identificadores o direcciones, no texto.
const CLAVES_JSONLD_IGNORADAS = new Set(['@context', '@type', '@id', 'url', 'sameAs', 'image', 'logo', 'contentUrl', 'thumbnailUrl', 'mainEntityOfPage', 'telephone', 'email', 'identifier'])

function recorrerJsonLd(valor, ruta, salida, clave = '') {
  if (typeof valor === 'string') {
    if (!CLAVES_JSONLD_IGNORADAS.has(clave) && !/^(?:https?:)?\/\//.test(valor)) salida.push({ tipo: 'json-ld', texto: valor, donde: `${ruta}.${clave}` })
  } else if (Array.isArray(valor)) valor.forEach((v, i) => recorrerJsonLd(v, ruta, salida, clave ? `${clave}[${i}]` : `[${i}]`))
  else if (valor && typeof valor === 'object') {
    for (const [k, v] of Object.entries(valor)) recorrerJsonLd(v, ruta, salida, clave ? `${clave}.${k}` : k)
  }
}

/** Devuelve los textos visibles de un HTML: [{ tipo, texto }]. Lanza si un JSON-LD no es JSON. */
export function textosDeHtml(html, etiqueta = 'html') {
  const out = []
  let resto = html.replace(/<!--[\s\S]*?-->/g, '')

  // JSON-LD
  resto = resto.replace(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, (_, cuerpo) => {
    let json
    try { json = JSON.parse(cuerpo) } catch { throw new Error(`${etiqueta}: un bloque JSON-LD no es JSON válido`) }
    recorrerJsonLd(json, etiqueta, out)
    return ' '
  })
  // Otros scripts y estilos no son texto visible.
  resto = resto.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')

  // <title>
  resto = resto.replace(/<title\b[^>]*>([\s\S]*?)<\/title>/gi, (_, t) => { out.push({ tipo: 'title', texto: limpiar(t) }); return ' ' })

  // Etiquetas: atributos con texto y metas; después, lo que queda entre etiquetas.
  const etiquetas = resto.match(TAG) ?? []
  for (const et of etiquetas) {
    if (/^<meta\b/i.test(et)) {
      const nombre = ATRIBUTO_META('(?:name|property)', et)
      const contenido = ATRIBUTO_META('content', et)
      const id = nombre ? (nombre[1] ?? nombre[2]) : ''
      if (contenido && /^(?:description|keywords|og:.+|twitter:.+)$/i.test(id) && !/^(?:og:(?:url|image.*|type|locale)|twitter:(?:image.*|card|url))$/i.test(id)) {
        out.push({ tipo: `meta ${id}`, texto: limpiar(contenido[1] ?? contenido[2]) })
      }
      continue
    }
    for (const m of et.matchAll(ATRIBUTO)) out.push({ tipo: `atributo ${m[1].toLowerCase()}`, texto: limpiar(m[2] ?? m[3] ?? '') })
  }
  // Dos lecturas del mismo HTML, porque cada una tiene un punto ciego que cubre la otra:
  //  - nodo a nodo (cada etiqueta corta): ve «Solicitar talento» aunque un <span class="block">
  //    vecino quede pegado al texto («talentoCompletar»), pero no ve una frase partida por etiquetas;
  //  - por bloque (las etiquetas en línea no cortan): une «<span>puentes</span> <span>entre</span>
  //    <span>mercados</span>» o «tus <em>asistentes</em>», como lo lee una persona.
  // Los hallazgos de las dos se reúnen en hallazgosDeTextos() sin contar dos veces el mismo.
  for (const nodo of resto.replace(TAG, '\n').split('\n')) {
    const t = limpiar(nodo)
    if (t) out.push({ tipo: 'texto', texto: t })
  }
  for (const nodo of resto.replace(TAG, (et) => (ETIQUETA_EN_LINEA.test(et) ? '' : '\n')).split('\n')) {
    const t = limpiar(nodo)
    if (t) out.push({ tipo: TIPO_BLOQUE, texto: t })
  }
  return out.filter((x) => x.texto)
}

/** Textos de un archivo fuente .ts/.tsx: literales de string y texto suelto de JSX. */
export function textosDeFuente(fuente) {
  const limpio = fuente
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ')
  const out = []
  const literal = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g
  for (const m of limpio.matchAll(literal)) {
    const cuerpo = m[0].slice(1, -1).replace(/\\n/g, ' ').replace(/\\(['"`])/g, '$1').trim()
    if (!cuerpo) continue
    if (/^(?:https?:|\/|\.|#|@)/.test(cuerpo)) continue // rutas, enlaces y anclas
    if (/^[\w./-]+\.(?:webp|png|jpe?g|svg|mp4|ts|tsx)$/i.test(cuerpo)) continue // nombres de archivo
    out.push({ tipo: 'texto de fuente', texto: cuerpo })
  }
  // Texto suelto de JSX: las etiquetas en línea no cortan la frase («tus <b>asistentes</b>»).
  const jsx = limpio.replace(/<\/?(?:a|b|em|i|span|strong|small|mark)(?![\w-])[^<>]*>/gi, '')
  for (const m of jsx.matchAll(/(?<![=-])>([^<>{}]+)</g)) {
    if (!/;|=>|&&|\)\s*:|\?\s*\(/.test(m[1])) out.push({ tipo: 'texto de fuente', texto: m[1].trim() })
  }
  return out.filter((x) => x.texto)
}

// --- Aplicar excepciones y listas ----------------------------------------------------
const esExcepcion = (donde, texto, hallazgo) =>
  EXCEPCIONES.find((e) => e.donde === donde && e.hallazgo === hallazgo && normalizar(texto).includes(normalizar(e.fragmento)))

/**
 * Hallazgos de una lista de textos [{ tipo, texto }]. Los textos de tipo TIPO_BLOQUE (la lectura
 * por bloque) solo aportan lo que la lectura nodo a nodo no vio: por cada frase, cuántas veces
 * aparece en bloques menos cuántas en nodos; el resto ya está contado.
 */
export function hallazgosDeTextos(textos, listas = LISTAS) {
  const hallazgos = []
  const enNodos = new Map()
  for (const { tipo, texto, donde: sub } of textos) {
    if (tipo === TIPO_BLOQUE) continue
    for (const h of buscar(texto, listas)) {
      enNodos.set(h.hallazgo, (enNodos.get(h.hallazgo) ?? 0) + 1)
      hallazgos.push({ ...h, tipo, texto, sub })
    }
  }
  const enBloques = new Map()
  for (const { tipo, texto } of textos) {
    if (tipo !== TIPO_BLOQUE) continue
    for (const h of buscar(texto, listas)) {
      const visto = (enBloques.get(h.hallazgo) ?? 0) + 1
      enBloques.set(h.hallazgo, visto)
      if (visto > (enNodos.get(h.hallazgo) ?? 0)) hallazgos.push({ ...h, tipo: 'texto partido por etiquetas', texto })
    }
  }
  return hallazgos
}

const recortar = (t) => (t.length > 110 ? `${t.slice(0, 107)}...` : t)

function revisar(textos, donde, listas = LISTAS) {
  const hallazgos = []
  const usadas = new Set()
  for (const h of hallazgosDeTextos(textos, listas)) {
    const ex = esExcepcion(donde, h.texto, h.hallazgo)
    if (ex) { usadas.add(ex); continue }
    hallazgos.push({ lista: h.lista, hallazgo: h.hallazgo, donde, tipo: h.tipo, contexto: recortar(h.texto), sub: h.sub })
  }
  return { hallazgos, usadas }
}

// --- Prueba del propio verificador ---------------------------------------------------
function probar() {
  const fallos = []
  const debeFallar = ['Garantías', 'GARANTIZADO', 'garantizamos', 'Reemplazo garantizado', 'contratamos', 'Contratar', 'la contratación', 'servicio contratado',
    'Tus asistentes', 'TUS ASISTENTES', 'Solicitar talento', 'talento remoto adecuado', '¿Qué perfil necesita tu empresa?', 'puentes entre mercados', 'el flujo de talento',
    'No buscamos perfiles', 'el talento perfecto', 'Búsqueda de talento', 'una shortlist de 3', 'Selección de candidatos']
  const debePasar = ['contrato', 'Contratos', 'un contrato de servicio', 'Sin permanencia ni contrato', 'garaje', 'tu asistente', 'el equipo de soporte', 'talento']
  for (const t of debeFallar) if (buscar(t).length === 0) fallos.push(`debía fallar y pasó: «${t}»`)
  for (const t of debePasar) if (buscar(t).length > 0) fallos.push(`debía pasar y falló: «${t}» → ${buscar(t).map((h) => h.hallazgo).join(', ')}`)

  // Extracción: solo cae el texto visible, no los identificadores.
  const html = `<html><head>
    <title>Garantías de servicio</title>
    <meta name="description" content="Calidad GARANTIZADA">
    <meta property="og:description" content="Contratamos por ti">
    <meta property="og:image" content="https://x.test/garantia.webp">
    <script type="application/ld+json">{"@context":"https://schema.org","@id":"#garantias","description":"Reemplazo garantizado","url":"https://x.test/garantias","sameAs":["https://x.test/garantia"]}</script>
    <script>const garantia = 'garantizado'</script></head>
    <body><section id="garantias" class="garantia"><a href="#garantias" title="Ver garantías">Inicio</a>
    <img src="/img/3d/garantia.webp" alt="Sello de garantía" aria-label="Tus asistentes">
    <p>Un contrato mensual y <em>shortlist</em> de candidatos.</p></section></body></html>`
  const visibles = textosDeHtml(html, 'prueba')
  const encontrados = hallazgosDeTextos(visibles).map((h) => `${h.tipo}:${h.hallazgo}`).sort()
  const esperados = [
    'title:garantias',
    'meta description:garantizada',
    'meta og:description:contratamos',
    'json-ld:garantizado',
    'atributo title:garantias',
    'atributo alt:garantia',
    'atributo aria-label:tus asistentes',
    'texto:shortlist',
  ].sort()
  if (JSON.stringify(encontrados) !== JSON.stringify(esperados)) fallos.push(`la extracción no coincide:\n  hallado:   ${encontrados.join(' | ')}\n  esperado:  ${esperados.join(' | ')}`)

  // Frases partidas por etiquetas en línea: se leen de corrido (caso del H1 de /nosotros).
  const partidas = [
    ['<h1><span class="x">Construimos</span> <span class="x">puentes</span> <span><span>entre</span></span> <em>mercados</em> y talento</h1>', 'puentes entre mercados'],
    ['<p>tus <em>asistentes</em></p>', 'tus asistentes'],
    ['<p>Solicitar <strong>talento</strong> ya</p>', 'solicitar talento'],
    ['<p>flujo<span> </span>de <a href="/x">talento</a></p>', 'flujo de talento'],
    ['<button>Un <i>talento</i> perfecto y el <b>talento</b> <u>perfecto</u></button>', 'talento perfecto'],
    ['<p>Reemplazo <span>garanti</span><span>zado</span></p>', 'garantizado'],
    ['<button><span class="block">Solicitar talento</span><span class="block">Completar la solicitud</span></button>', 'solicitar talento'],
  ]
  for (const [h, esperado] of partidas) {
    const hallazgos = hallazgosDeTextos(textosDeHtml(h, 'prueba')).map((x) => x.hallazgo)
    if (!hallazgos.includes(esperado)) fallos.push(`frase partida por etiquetas en línea no detectada: «${esperado}» en ${h}`)
  }
  // Y dos bloques distintos no se pegan entre sí (cada uno es otra línea para quien lee).
  const separados = hallazgosDeTextos(textosDeHtml('<p>tus</p><p>asistentes</p><div>solicitar</div><li>talento</li>', 'prueba'))
  if (separados.length) fallos.push(`dos bloques distintos se leyeron como una frase: ${separados.map((x) => x.hallazgo).join(', ')}`)
  const jsxPartido = textosDeFuente('const A = () => <p>Solicita <b>talento</b> perfecto, tus <em>asistentes</em></p>').flatMap((v) => buscar(v.texto).map((x) => x.hallazgo))
  if (!jsxPartido.includes('tus asistentes')) fallos.push('texto JSX partido por etiquetas en línea no detectado: «tus asistentes»')

  // Una excepción solo tapa su fragmento exacto en su sitio.
  const antes = EXCEPCIONES.length
  EXCEPCIONES.push({ donde: 'prueba', hallazgo: 'garantizar', fragmento: 'garantizar el acceso', motivo: 'prueba' })
  const r1 = revisar([{ tipo: 'texto', texto: 'Sin garantizar el acceso' }], 'prueba')
  const r2 = revisar([{ tipo: 'texto', texto: 'Sin garantizar el reemplazo' }], 'prueba')
  const r3 = revisar([{ tipo: 'texto', texto: 'Sin garantizar el acceso' }], 'otra ruta')
  EXCEPCIONES.length = antes
  if (r1.hallazgos.length !== 0 || r2.hallazgos.length !== 1 || r3.hallazgos.length !== 1) fallos.push('una excepción tapa más (o menos) que su fragmento')

  if (fallos.length) {
    console.error('🔴 verificar-frases: la prueba del propio verificador falló')
    for (const f of fallos) console.error(`   - ${f}`)
    process.exit(1)
  }
  console.log(`✅ verificar-frases --probar OK — ${debeFallar.length} casos fallan, ${debePasar.length} pasan, ${partidas.length} frases partidas por etiquetas en línea se detectan, la extracción distingue texto de identificadores y las excepciones son exactas`)
}

// --- Principal ----------------------------------------------------------------------
function principal() {
  const args = process.argv.slice(2)
  if (args.includes('--probar')) return probar()
  const inventario = args.includes('--inventario')
  const iF = args.indexOf('--fuentes')
  const raizFuentes = iF >= 0 ? args[iF + 1] : process.cwd()
  const dist = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--fuentes')
  if (!dist) {
    console.error('Uso: node scripts/verificar-frases.mjs <dist> [--fuentes <raiz>] [--inventario] | --probar')
    process.exit(2)
  }
  const listas = inventario ? INVENTARIO : LISTAS

  const faltan = []
  const conjuntos = [] // { donde, textos }
  for (const ruta of RUTAS) {
    const f = path.join(dist, ruta, 'index.html')
    if (!fs.existsSync(f)) { faltan.push(`/${ruta}: falta ${f}`); continue }
    conjuntos.push({ donde: `/${ruta}`, textos: textosDeHtml(fs.readFileSync(f, 'utf8'), `/${ruta}`) })
  }
  // Esqueleto de la SPA: sirve las rutas sin HTML propio y lleva las metas og/twitter de index.html.
  for (const f of ['spa.html', '404.html']) {
    const p = path.join(dist, f)
    if (!fs.existsSync(p)) faltan.push(`${f}: falta ${p}`)
    else conjuntos.push({ donde: f, textos: textosDeHtml(fs.readFileSync(p, 'utf8'), f) })
  }
  const llms = path.join(dist, 'llms.txt')
  if (!fs.existsSync(llms)) faltan.push(`llms.txt: falta ${llms}`)
  else conjuntos.push({ donde: 'llms.txt', textos: fs.readFileSync(llms, 'utf8').split('\n').map((l) => ({ tipo: 'texto', texto: l.trim() })).filter((x) => x.texto) })
  for (const f of FUENTES_CHAT) {
    const p = path.join(raizFuentes, f)
    if (!fs.existsSync(p)) { faltan.push(`${f}: falta ${p}`); continue }
    conjuntos.push({ donde: f, textos: textosDeFuente(fs.readFileSync(p, 'utf8')) })
  }
  if (faltan.length) {
    console.error('🔴 verificar-frases: no se puede revisar, falta:')
    for (const m of faltan) console.error(`   - ${m}`)
    process.exit(2)
  }

  const todos = []
  const usadas = new Set()
  for (const c of conjuntos) {
    const r = inventario ? { hallazgos: c.textos.filter((x) => x.tipo !== TIPO_BLOQUE).flatMap(({ tipo, texto }) => buscar(texto, listas).map((h) => ({ ...h, donde: c.donde, tipo, contexto: recortar(texto) }))), usadas: new Set() } : revisar(c.textos, c.donde, listas)
    todos.push(...r.hallazgos)
    r.usadas.forEach((u) => usadas.add(u))
  }

  if (inventario) {
    console.log(`Inventario NO exigido (no bloquea) — ${todos.length} apariciones de talento / perfil / selección en las ${RUTAS.length} rutas, spa.html, 404.html, llms.txt y el chat`)
    for (const h of todos) console.log(`${h.lista}\t${h.donde}\t${h.tipo}\t«${h.hallazgo}»\t${h.contexto}`)
    return
  }

  if (EXCEPCIONES.length) {
    console.log(`Excepciones declaradas (${EXCEPCIONES.length}), se muestran a Ariel en el PR:`)
    for (const e of EXCEPCIONES) console.log(`   · ${e.donde} · «${e.fragmento}» (${e.hallazgo}) · ${usadas.has(e) ? 'en uso' : 'SIN USO'} · ${e.motivo}`)
  }
  if (todos.length) {
    console.error(`\n🔴 Mensaje y vocabulario (${todos.length} hallazgos en ${dist}):`)
    for (const h of todos) console.error(`   - [${h.lista}] «${h.hallazgo}» en ${h.donde} (${h.tipo}${h.sub ? ' ' + h.sub : ''}): ${h.contexto}`)
    console.error('\n   Reescribe el texto hacia «servicio de soporte remoto gestionado». Si un texto debe quedar,')
    console.error('   va en EXCEPCIONES con la razón y se enseña en el PR; no se deja pasar en silencio.\n')
    process.exit(1)
  }
  console.log(`✅ frases OK — ${RUTAS.length} rutas, spa.html, 404.html, llms.txt, JSON-LD y ${FUENTES_CHAT.length} fuentes del chat sin ninguna de las 4 listas cerradas (${EXCEPCIONES.length} excepciones)`)
}

// Se compara la ruta real de los dos lados: llamado por un enlace simbólico (~/GTC → ~/datos/GTC)
// la ruta sin resolver no coincide y el verificador salía 0 sin revisar nada.
const rutaReal = (p) => { try { return fs.realpathSync(p) } catch { return path.resolve(p) } }
if (process.argv[1] && rutaReal(process.argv[1]) === rutaReal(fileURLToPath(import.meta.url))) principal()
