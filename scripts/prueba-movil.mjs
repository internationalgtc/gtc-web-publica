#!/usr/bin/env node
// Prueba de la primera pantalla móvil: precio, botón de contacto y teléfono a la
// vista, sin solapes con el aviso de cookies ni con los botones flotantes.
//
// Uso:  node scripts/prueba-movil.mjs [dist] [--port 4174] [--json ARCHIVO]
//                                     [--capturas CARPETA] [--css-extra "CSS"]
//
// - Sirve `dist` con `vite preview`, abre la portada en tres móviles (360x740, 375x667
//   y 390x844), cada uno con un Chrome nuevo y almacenamiento limpio, y mide con
//   getBoundingClientRect los elementos marcados con data-testid.
// - Dos estados: «abierto» (aviso de cookies sin elegir) y «cerrado» (tras pulsar
//   Rechazar, que no carga ninguna medición de terceros).
// - Cada estado exige: hero-cta, hero-precio y hero-telefono (enlace tel:, en el hero
//   o en la cabecera) existen una sola vez, se ven y están enteros dentro de la
//   pantalla; su área de intersección con cookies-banner, chat-whatsapp y chat-ayuda
//   es 0. Con el aviso abierto, cookies-aceptar y cookies-rechazar tienen el mismo
//   ancho y alto (±2 px) y el mismo tamaño de letra calculado.
// - Sale con 0 si todo se cumple y con 1 si algo falla (lista cada fallo).
//   --css-extra inyecta CSS antes de medir: sirve para comprobar que la prueba cae
//   cuando se altera el diseño (ver el PR).
//
// Chrome: puppeteer usa PUPPETEER_EXECUTABLE_PATH si está definida.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Android común, iPhone SE/8 y iPhone 12-15. El alto es el área visible del navegador.
const PANTALLAS = [{ ancho: 360, alto: 740 }, { ancho: 375, alto: 667 }, { ancho: 390, alto: 844 }]
const nombre = p => `${p.ancho}x${p.alto}`
const UA_MOVIL = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const TOLERANCIA_PX = 2
const ESTABLE_MS = 600
const LIMITE_ESPERA_MS = 10000

const IDS = ['hero-cta', 'hero-precio', 'hero-telefono', 'cookies-banner', 'cookies-aceptar', 'cookies-rechazar', 'chat-whatsapp', 'chat-ayuda']
const A_LA_VISTA = ['hero-cta', 'hero-precio', 'hero-telefono']
const OBSTACULOS = ['cookies-banner', 'chat-whatsapp', 'chat-ayuda']
const PRECIO = /^Desde 1\.300 €\/mes(?=\s|·|$)/

function leerArgs(argv) {
  const a = { dist: 'dist', port: 4174, json: null, capturas: null, cssExtra: null }
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i]
    if (v === '--port') a.port = Number(argv[++i])
    else if (v === '--json') a.json = argv[++i]
    else if (v === '--capturas') a.capturas = argv[++i]
    else if (v === '--css-extra') a.cssExtra = argv[++i]
    else if (!v.startsWith('--')) a.dist = v
    else throw new Error(`Opción desconocida: ${v}`)
  }
  if (!Number.isInteger(a.port) || a.port < 1) throw new Error('--port inválido')
  return a
}

async function levantarPreview(dist, port) {
  const proc = spawn(
    path.join(RAIZ, 'node_modules/.bin/vite'),
    ['preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { cwd: RAIZ, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PRERENDER: '0' } },
  )
  let salida = ''
  proc.stdout.on('data', d => { salida += d })
  proc.stderr.on('data', d => { salida += d })
  const url = `http://127.0.0.1:${port}/`
  for (let i = 0; i < 100; i++) {
    if (proc.exitCode !== null) throw new Error(`vite preview terminó antes de servir:\n${salida}`)
    try {
      const r = await fetch(url)
      if (r.ok) return { proc, url }
    } catch { /* aún no escucha */ }
    await new Promise(r => setTimeout(r, 100))
  }
  proc.kill()
  throw new Error(`vite preview no respondió en ${url}:\n${salida}`)
}

// Se ejecuta dentro de la página. Devuelve, por id, la lista de elementos que lo llevan.
function medirEnPagina(ids) {
  const redondear = n => Math.round(n * 100) / 100
  const salida = {}
  for (const id of ids) {
    salida[id] = [...document.querySelectorAll(`[data-testid="${id}"]`)].map(el => {
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return {
        top: redondear(r.top), bottom: redondear(r.bottom), left: redondear(r.left), right: redondear(r.right),
        width: redondear(r.width), height: redondear(r.height),
        fontSize: cs.fontSize, visibility: cs.visibility, display: cs.display, opacity: Number(cs.opacity),
        etiqueta: el.tagName.toLowerCase(),
        href: el.getAttribute('href'),
        texto: (el.textContent || '').replace(/\s+/g, ' ').trim(),
      }
    })
  }
  return salida
}

// Espera a que las animaciones de entrada terminen: dos lecturas seguidas iguales
// durante ESTABLE_MS. Si no se estabiliza en LIMITE_ESPERA_MS, mide lo que haya.
async function medirEstable(page) {
  const inicio = Date.now()
  let previa = null
  let desde = Date.now()
  for (;;) {
    const actual = await page.evaluate(medirEnPagina, IDS)
    const huella = JSON.stringify(actual)
    if (huella === previa) {
      if (Date.now() - desde >= ESTABLE_MS) return actual
    } else {
      previa = huella
      desde = Date.now()
    }
    if (Date.now() - inicio > LIMITE_ESPERA_MS) return actual
    await new Promise(r => setTimeout(r, 100))
  }
}

const interseccion = (a, b) => {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  return w > 0 && h > 0 ? Math.round(w * h * 100) / 100 : 0
}

function unico(medidas, id, fallos, estado) {
  const lista = medidas[id]
  if (lista.length === 0) { fallos.push(`[${estado}] ${id}: no existe en la página`); return null }
  if (lista.length > 1) { fallos.push(`[${estado}] ${id}: hay ${lista.length} elementos con ese data-testid (debe haber uno)`); return null }
  return lista[0]
}

const seVe = m => m.width > 0 && m.height > 0 && m.display !== 'none' && m.visibility === 'visible' && m.opacity > 0

function evaluar(pantalla, estadoBase, medidas) {
  const { ancho: ANCHO, alto: ALTO } = pantalla
  const estado = `${nombre(pantalla)} ${estadoBase}`
  const fallos = []
  const abierto = estadoBase === 'abierto'
  const el = {}
  for (const id of IDS) {
    // El aviso solo existe en el estado abierto; en el cerrado no debe haber ninguno de sus tres elementos.
    if (!abierto && id.startsWith('cookies-')) {
      if (medidas[id].length > 0) fallos.push(`[${estado}] ${id}: sigue en la página tras elegir`)
      continue
    }
    el[id] = unico(medidas, id, fallos, estado)
  }

  // Con el aviso abierto, en móvil el chat flotante puede ocultarse hasta que se elige;
  // si se ve, cuenta como obstáculo. Con el aviso cerrado tiene que verse.
  for (const id of ['hero-cta', 'hero-precio', 'hero-telefono', ...(abierto ? ['cookies-banner', 'cookies-aceptar', 'cookies-rechazar'] : ['chat-whatsapp', 'chat-ayuda'])]) {
    const m = el[id]
    if (m && !seVe(m)) fallos.push(`[${estado}] ${id}: no se ve (ancho ${m.width}, alto ${m.height}, display ${m.display}, visibility ${m.visibility}, opacity ${m.opacity})`)
  }

  const precio = el['hero-precio']
  if (precio && !PRECIO.test(precio.texto)) fallos.push(`[${estado}] hero-precio: el texto no empieza por «Desde 1.300 €/mes» (es «${precio.texto}»)`)
  const tel = el['hero-telefono']
  if (tel && !(tel.etiqueta === 'a' && /^tel:\+?\d+$/.test(tel.href ?? ''))) fallos.push(`[${estado}] hero-telefono: no es un enlace tel: (es <${tel.etiqueta}> con href «${tel.href}»)`)
  const cta = el['hero-cta']
  if (cta && !(cta.etiqueta === 'a' && cta.href === '#contacto')) fallos.push(`[${estado}] hero-cta: no es el enlace a #contacto (es <${cta.etiqueta}> con href «${cta.href}»)`)

  for (const id of A_LA_VISTA) {
    const m = el[id]
    if (!m) continue
    if (m.top < 0) fallos.push(`[${estado}] ${id}: top ${m.top} < 0`)
    if (m.bottom > ALTO) fallos.push(`[${estado}] ${id}: bottom ${m.bottom} > ${ALTO} (queda ${redondear(m.bottom - ALTO)} px por debajo de la pantalla)`)
    if (m.left < 0 || m.right > ANCHO) fallos.push(`[${estado}] ${id}: se sale a los lados (left ${m.left}, right ${m.right}, ancho de pantalla ${ANCHO})`)
    for (const ob of OBSTACULOS) {
      const o = el[ob]
      if (!o || !seVe(o)) continue
      const area = interseccion(m, o)
      if (area > 0) fallos.push(`[${estado}] ${id} se solapa con ${ob}: ${area} px²`)
    }
  }

  if (abierto) {
    const ac = el['cookies-aceptar']
    const re = el['cookies-rechazar']
    if (ac && re) {
      if (Math.abs(ac.width - re.width) > TOLERANCIA_PX) fallos.push(`[${estado}] Aceptar y Rechazar difieren de ancho: ${ac.width} contra ${re.width}`)
      if (Math.abs(ac.height - re.height) > TOLERANCIA_PX) fallos.push(`[${estado}] Aceptar y Rechazar difieren de alto: ${ac.height} contra ${re.height}`)
      if (ac.fontSize !== re.fontSize) fallos.push(`[${estado}] Aceptar y Rechazar difieren de tamaño de letra: ${ac.fontSize} contra ${re.fontSize}`)
    }
  }
  return fallos
}

const redondear = n => Math.round(n * 100) / 100

function tabla(pantalla, estado, medidas) {
  const filas = [`Estado «${estado}»  (pantalla ${nombre(pantalla)})`, `  ${'id'.padEnd(18)}${'top'.padStart(8)}${'bottom'.padStart(8)}${'left'.padStart(8)}${'right'.padStart(8)}${'ancho'.padStart(8)}${'alto'.padStart(8)}  letra`]
  for (const id of IDS) {
    const lista = medidas[id]
    if (lista.length === 0) { filas.push(`  ${id.padEnd(18)}  (no existe)`); continue }
    for (const m of lista) {
      filas.push(`  ${id.padEnd(18)}${String(m.top).padStart(8)}${String(m.bottom).padStart(8)}${String(m.left).padStart(8)}${String(m.right).padStart(8)}${String(m.width).padStart(8)}${String(m.height).padStart(8)}  ${m.fontSize}`)
    }
  }
  return filas.join('\n')
}

async function correr(url, args, pantalla) {
  // Un Chrome nuevo: perfil temporal, sin almacenamiento ni cookies elegidas.
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
  try {
    const page = await browser.newPage()
    await page.setUserAgent(UA_MOVIL)
    await page.setViewport({ width: pantalla.ancho, height: pantalla.alto, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    await page.goto(url, { waitUntil: 'load', timeout: 60000 })
    if (args.cssExtra) await page.addStyleTag({ content: args.cssExtra })
    const resultados = {}
    const capturar = async estado => {
      if (!args.capturas) return
      mkdirSync(args.capturas, { recursive: true })
      await page.screenshot({ path: path.join(args.capturas, `${nombre(pantalla)}-${estado}.png`), clip: { x: 0, y: 0, width: pantalla.ancho, height: pantalla.alto } })
    }

    resultados.abierto = await medirEstable(page)
    await capturar('abierto')

    // Cerrar el aviso con «Rechazar»: no carga la medición de terceros.
    if (resultados.abierto['cookies-rechazar'].length === 1) {
      await page.click('[data-testid="cookies-rechazar"]')
      resultados.cerrado = await medirEstable(page)
    } else {
      resultados.cerrado = null
    }
    await capturar('cerrado')
    return resultados
  } finally {
    await browser.close().catch(() => {})
  }
}

async function main() {
  const args = leerArgs(process.argv.slice(2))
  const dist = path.resolve(args.dist)
  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error(`No hay index.html en ${dist}. Compila antes (PRERENDER=1 npm run build).`)
    process.exit(2)
  }
  const { proc, url } = await levantarPreview(dist, args.port)
  const porPantalla = []
  try {
    for (const pantalla of PANTALLAS) porPantalla.push([pantalla, await correr(url, args, pantalla)])
  } finally {
    proc.kill()
  }

  const fallos = []
  const informe = { dist, pantallas: PANTALLAS.map(nombre), estados: {} }
  for (const [pantalla, resultados] of porPantalla) {
    for (const estado of ['abierto', 'cerrado']) {
      const medidas = resultados[estado]
      const clave = `${nombre(pantalla)} ${estado}`
      if (!medidas) {
        fallos.push(`[${clave}] no se pudo comprobar: el aviso de cookies no tiene un botón Rechazar único para cerrarlo`)
        continue
      }
      console.log(tabla(pantalla, estado, medidas))
      const f = evaluar(pantalla, estado, medidas)
      informe.estados[clave] = { medidas, fallos: f }
      fallos.push(...f)
      console.log('')
    }
  }

  if (args.json) {
    writeFileSync(args.json, JSON.stringify({ ...informe, fallos }, null, 2) + '\n')
  }
  if (fallos.length === 0) {
    console.log(`prueba-movil: OK (todas las condiciones se cumplen en ${PANTALLAS.map(nombre).join(', ')}, aviso abierto y cerrado)`)
    return
  }
  console.log(`prueba-movil: ${fallos.length} fallo(s)`)
  for (const f of fallos) console.log(`  - ${f}`)
  process.exitCode = 1
}

main().catch(e => {
  console.error(e)
  process.exit(2)
})
