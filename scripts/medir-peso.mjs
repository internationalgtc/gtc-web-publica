#!/usr/bin/env node
// Mide cuántos bytes baja un móvil al abrir la portada, hasta «load + 3 s».
//
// Uso:  node scripts/medir-peso.mjs [dist] [--runs 3] [--port 4173] [--limite BYTES] [--json]
//
// - Sirve la carpeta con `vite preview` (puerto propio) y la abre con Chrome a
//   390x844, emulación móvil, caché desactivada y un Chrome nuevo por corrida
//   (perfil temporal: sin almacenamiento previo ni cookies aceptadas).
// - Suma los bytes por la red (CDP Network, encodedDataLength) de cada petición
//   y los desglosa por tipo (se excluye /api/*, que `vite preview` no sirve). Lo
//   que aún está en vuelo al cortar cuenta por lo que ya había llegado
//   (Network.dataReceived).
// - Devuelve la mediana de las corridas. Con --limite sale con código 1 si la
//   mediana lo supera.
// - Los bytes son los que sirve `vite preview` (comprimidos como gzip). Sirve
//   para comparar dos compilaciones con el mismo script; no es el peso exacto de
//   producción (Vercel usa brotli).
//
// Chrome: puppeteer usa PUPPETEER_EXECUTABLE_PATH si está definida.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const VIEWPORT = { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
const UA_MOVIL = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
const ESPERA_TRAS_LOAD_MS = 3000

function leerArgs(argv) {
  const a = { dist: 'dist', runs: 3, port: 4173, limite: null, json: false }
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i]
    if (v === '--runs') a.runs = Number(argv[++i])
    else if (v === '--port') a.port = Number(argv[++i])
    else if (v === '--limite') a.limite = Number(argv[++i])
    else if (v === '--json') a.json = true
    else if (!v.startsWith('--')) a.dist = v
    else throw new Error(`Opción desconocida: ${v}`)
  }
  if (!Number.isInteger(a.runs) || a.runs < 1) throw new Error('--runs tiene que ser un entero >= 1')
  if (!Number.isInteger(a.port) || a.port < 1) throw new Error('--port inválido')
  if (a.limite !== null && !(a.limite > 0)) throw new Error('--limite tiene que ser un número de bytes > 0')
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

async function medirUnaVez(url) {
  // Un Chrome nuevo por corrida: perfil temporal, sin almacenamiento ni caché previos.
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage()
  try {
    await page.setUserAgent(UA_MOVIL)
    await page.setViewport(VIEWPORT)
    await page.setCacheEnabled(false)
    const cdp = await page.createCDPSession()
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })

    const reqs = new Map() // id -> { url, tipo, recibido, final }
    cdp.on('Network.requestWillBeSent', e => {
      if (!reqs.has(e.requestId)) reqs.set(e.requestId, { url: e.request.url, tipo: e.type ?? 'Other', recibido: 0, final: 0 })
    })
    cdp.on('Network.responseReceived', e => {
      const r = reqs.get(e.requestId)
      if (r && e.type) r.tipo = e.type
    })
    cdp.on('Network.dataReceived', e => {
      const r = reqs.get(e.requestId)
      if (r) r.recibido += e.encodedDataLength || 0
    })
    cdp.on('Network.loadingFinished', e => {
      const r = reqs.get(e.requestId)
      if (r) r.final = e.encodedDataLength || 0
    })

    await page.goto(url, { waitUntil: 'load', timeout: 60000 })
    await new Promise(r => setTimeout(r, ESPERA_TRAS_LOAD_MS))

    // Foto al cortar: lo posterior no cuenta.
    const porTipo = {}
    const archivos = []
    let total = 0
    let excluidos = 0
    for (const r of reqs.values()) {
      if (r.url.startsWith('data:')) continue
      const bytes = Math.max(r.final, r.recibido)
      // `vite preview` no tiene funciones: responde a /api/* con la portada entera
      // (~30 KB) que en producción sería un JSON de unos bytes. No se cuenta.
      if (new URL(r.url).pathname.startsWith('/api/')) { excluidos += bytes; continue }
      total += bytes
      porTipo[r.tipo] = (porTipo[r.tipo] ?? 0) + bytes
      archivos.push({ url: r.url.replace(url, '/'), tipo: r.tipo, bytes })
    }
    archivos.sort((a, b) => b.bytes - a.bytes)
    return { total, porTipo, peticiones: archivos.length, archivos, excluidos }
  } finally {
    await browser.close().catch(() => {})
  }
}

const mediana = nums => {
  const o = [...nums].sort((a, b) => a - b)
  const m = Math.floor(o.length / 2)
  return o.length % 2 ? o[m] : Math.round((o[m - 1] + o[m]) / 2)
}
const kb = b => `${(b / 1024).toFixed(1)} KB`

async function main() {
  const args = leerArgs(process.argv.slice(2))
  const dist = path.resolve(args.dist)
  if (!existsSync(path.join(dist, 'index.html'))) {
    console.error(`No hay index.html en ${dist}. Compila antes (PRERENDER=1 npm run build).`)
    process.exit(2)
  }
  const { proc, url } = await levantarPreview(dist, args.port)
  let resultado
  try {
    const corridas = []
    for (let i = 0; i < args.runs; i++) corridas.push(await medirUnaVez(url))
    const totales = corridas.map(c => c.total)
    const tipos = [...new Set(corridas.flatMap(c => Object.keys(c.porTipo)))].sort()
    resultado = {
      dist,
      viewport: '390x844 móvil',
      corridas: args.runs,
      totales,
      medianaBytes: mediana(totales),
      medianaPorTipo: Object.fromEntries(tipos.map(t => [t, mediana(corridas.map(c => c.porTipo[t] ?? 0))])),
      peticiones: mediana(corridas.map(c => c.peticiones)),
      excluidosApi: mediana(corridas.map(c => c.excluidos)),
      masPesados: [...corridas].sort((a, b) => a.total - b.total)[Math.floor(corridas.length / 2)].archivos.slice(0, Number(process.env.PESO_TOP ?? 8)),
    }
  } finally {
    proc.kill()
  }

  if (args.json) console.log(JSON.stringify(resultado, null, 2))
  else {
    console.log(`Peso de la carga inicial (${resultado.viewport}, load + 3 s) — ${resultado.dist}`)
    console.log(`Corridas: ${resultado.totales.map(kb).join(' · ')}`)
    console.log(`MEDIANA TOTAL: ${resultado.medianaBytes} bytes (${kb(resultado.medianaBytes)}), ${resultado.peticiones} peticiones`)
    for (const [t, b] of Object.entries(resultado.medianaPorTipo)) console.log(`  ${t.padEnd(12)} ${String(b).padStart(9)} bytes  ${kb(b)}`)
    console.log(`(No cuenta /api/*: ${resultado.excluidosApi} bytes que vite preview contesta con la portada.)`)
    console.log('Más pesados:')
    for (const f of resultado.masPesados) console.log(`  ${String(f.bytes).padStart(9)}  ${f.tipo.padEnd(10)} ${f.url}`)
  }
  if (args.limite !== null && resultado.medianaBytes > args.limite) {
    console.error(`FALLA: la mediana (${resultado.medianaBytes} bytes) supera el límite (${args.limite} bytes).`)
    process.exit(1)
  }
}

main().catch(e => { console.error(process.env.DEBUG_PESO ? e.stack : (e.message ?? e)); process.exit(2) })
