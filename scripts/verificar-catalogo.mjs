#!/usr/bin/env node
// Comprueba que las 11 áreas del catálogo (src/data/catalogoAreas.ts) se llaman
// igual, con el mismo texto y en el mismo orden, en la home y en /servicios, y que
// /llms.txt lista las mismas. También que las áreas que la home ya no usa como áreas
// sueltas (Ventas, Comunicación) no han vuelto.
//
// Uso (después de PRERENDER=1 npm run build): node scripts/verificar-catalogo.mjs [carpeta]
//   por defecto dist. Sale 0 si todo cuadra y 1 si no, listando lo que falla.
import fs from 'node:fs'
import path from 'node:path'

const DIST = process.argv[2] || 'dist'
const errores = []

const leer = (ruta) => {
  const f = path.join(DIST, ruta)
  if (!fs.existsSync(f)) { errores.push(`${f}: no existe (¿se compiló con PRERENDER=1 npm run build?)`); return null }
  return fs.readFileSync(f, 'utf8')
}

// Los nombres, en el orden de la lista única. Se leen del archivo, no se repiten aquí.
const catalogo = fs.readFileSync('src/data/catalogoAreas.ts', 'utf8')
const NOMBRES = [...catalogo.matchAll(/nombre:\s*\{\s*es:\s*'([^']+)'/g)].map(m => m[1])
const cifras = fs.readFileSync('src/data/cifras.ts', 'utf8')
const AREAS = Number(cifras.match(/areas:\s*(\d+)/)?.[1])
if (NOMBRES.length !== AREAS) {
  console.error(`El catálogo tiene ${NOMBRES.length} nombres y cifras.ts dice ${AREAS}: no se puede comprobar.`)
  process.exit(1)
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const ENTIDADES = { '&amp;': '&', '&#x27;': "'", '&#39;': "'", '&quot;': '"', '&nbsp;': ' ' }
const decodificar = (s) => s.replace(/&(?:amp|quot|nbsp|#x27|#39);/g, e => ENTIDADES[e])

// El nombre como único texto de un elemento. Un énfasis en línea dentro del nombre
// (la fila destacada de /servicios parte «Atención al <span>Cliente</span>») cuenta como el mismo texto.
const regexNombre = (nombre) =>
  new RegExp('>\\s*' + nombre.split(/\s+/).map(esc).join('(?:\\s|<[^>]+>)+') + '\\s*<', 'g')

const posiciones = (html, nombre) => [...decodificar(html).matchAll(regexNombre(nombre))].map(m => m.index)

const paginas = { 'dist/index.html': leer('index.html'), 'dist/servicios/index.html': leer('servicios/index.html') }
const orden = {}
for (const [nombrePagina, html] of Object.entries(paginas)) {
  if (!html) continue
  const primeras = []
  for (const nombre of NOMBRES) {
    const pos = posiciones(html, nombre)
    if (pos.length === 0) errores.push(`${nombrePagina}: falta el área «${nombre}» (como texto propio de un elemento)`)
    else primeras.push([nombre, pos[0]])
  }
  orden[nombrePagina] = primeras.sort((a, b) => a[1] - b[1]).map(x => x[0])
}
const [ordenHome, ordenServ] = Object.values(orden)
if (ordenHome?.length === NOMBRES.length && ordenServ?.length === NOMBRES.length && ordenHome.join('|') !== ordenServ.join('|')) {
  errores.push(`el orden de las áreas difiere: home = ${ordenHome.join(', ')} · servicios = ${ordenServ.join(', ')}`)
}

// Las que la home ya no ofrece como áreas sueltas, y las líneas que las acompañaban.
// Solo se mira la sección de áreas: el desplegable de perfiles del formulario sigue
// con su lista propia (queda para la segunda tanda) y no cuenta aquí.
const home = paginas['dist/index.html']
if (home) {
  const seccion = home.match(/<section id="areas"[\s\S]*?<\/section>/)?.[0]
  if (!seccion) errores.push('dist/index.html: no se encuentra la sección de áreas (<section id="areas">)')
  else {
    for (const retirada of ['Ventas', 'Comunicación']) {
      if (posiciones(seccion, retirada).length > 0) errores.push(`dist/index.html: «${retirada}» sigue como área suelta en la sección de áreas`)
    }
    for (const resto of ['Prospección y seguimiento', 'Interna, externa y prensa', 'Y cinco áreas más']) {
      if (decodificar(home).includes(resto)) errores.push(`dist/index.html: sigue la línea retirada «${resto}»`)
    }
    const celdas = NOMBRES.filter(n => posiciones(seccion, n).length > 0).length
    if (celdas !== NOMBRES.length) errores.push(`dist/index.html: la sección de áreas muestra ${celdas} de las ${NOMBRES.length} áreas`)
  }
}

// /llms.txt: las mismas áreas, con el mismo nombre.
const llms = leer('llms.txt')
if (llms) {
  for (const nombre of NOMBRES) {
    if (!llms.includes(nombre)) errores.push(`dist/llms.txt: falta el área «${nombre}»`)
  }
}

if (errores.length) {
  console.error(`verificar-catalogo: ${errores.length} fallo(s)\n- ${errores.join('\n- ')}`)
  process.exit(1)
}
console.log(`verificar-catalogo: OK. Las ${NOMBRES.length} áreas son iguales en home, /servicios y llms.txt, y no queda Ventas ni Comunicación como áreas sueltas.`)
