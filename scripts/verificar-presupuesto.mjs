#!/usr/bin/env node
// Comprueba que el desplegable de presupuesto del formulario no ofrece ningún tramo
// por debajo del servicio (1.300 €/mes) y que lo que se envía a Nexus no cambia.
// Corre con Node, sin framework de pruebas:
//   node --experimental-strip-types --no-warnings scripts/verificar-presupuesto.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUDGET_MIN, withBudget } from '../src/lib/budget.ts'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const formulario = leer('../src/components/shared/FormularioLead.tsx')
const presupuesto = leer('../src/lib/budget.ts')
const traducciones = leer('../src/lib/translations.ts')

const SUELO = 1300
// Valor antiguo que solo se conserva para leads ya guardados: no puede ofrecerse.
const SOLO_HISTORICO = ['menos_1200']

const bloque = formulario.match(/const PRESUPUESTOS\b[^=]*=\s*\[([\s\S]*?)\n\]/)
assert.ok(bloque, 'no se encuentra la lista PRESUPUESTOS en FormularioLead.tsx')
const opciones = [...bloque[1].matchAll(/valor:\s*'([^']+)'\s*,\s*clave:\s*'([^']+)'/g)].map(([, valor, clave]) => ({ valor, clave }))

const etiquetas = presupuesto.match(/const BUDGET_LABEL\b[^=]*=\s*\{([\s\S]*?)\n\}/)
assert.ok(etiquetas, 'no se encuentra BUDGET_LABEL en budget.ts')
const clavesEtiqueta = [...etiquetas[1].matchAll(/^\s*'?([A-Za-z0-9_]+)'?\s*:/gm)].map(m => m[1])

const pruebas = []
const prueba = (nombre, fn) => pruebas.push([nombre, fn])

prueba('el desplegable tiene opciones y ninguna repetida', () => {
  assert.ok(opciones.length >= 2, 'faltan opciones en PRESUPUESTOS')
  assert.equal(new Set(opciones.map(o => o.valor)).size, opciones.length, 'valor repetido en PRESUPUESTOS')
})

prueba('cada opción existe en BUDGET_MIN y su mínimo es 1.300 € o más', () => {
  for (const { valor } of opciones) {
    assert.ok(valor in BUDGET_MIN, `${valor} no está en BUDGET_MIN: Nexus recibiría un presupuesto vacío`)
    assert.ok(Number(BUDGET_MIN[valor]) >= SUELO, `${valor} manda ${BUDGET_MIN[valor]}: por debajo de ${SUELO} €`)
  }
})

prueba('las opciones ofrecidas son las claves de BUDGET_LABEL, salvo el valor histórico', () => {
  const ofrecidas = opciones.map(o => o.valor).sort()
  const conEtiqueta = clavesEtiqueta.filter(k => !SOLO_HISTORICO.includes(k)).sort()
  assert.deepEqual(ofrecidas, conEtiqueta)
  for (const { valor } of opciones) assert.ok(withBudget('', valor).includes('Presupuesto declarado'), `${valor} sin etiqueta`)
})

prueba('el valor histórico no se ofrece y budget.ts lo sigue entendiendo', () => {
  for (const viejo of SOLO_HISTORICO) {
    assert.ok(!opciones.some(o => o.valor === viejo), `${viejo} vuelve a estar en el desplegable`)
    assert.equal(BUDGET_MIN[viejo], '0', `${viejo} ya no se interpreta en budget.ts`)
    assert.ok(clavesEtiqueta.includes(viejo), `${viejo} ya no tiene etiqueta en budget.ts`)
  }
})

prueba('lo que se envía a Nexus no cambia para los tramos vigentes', () => {
  assert.equal(BUDGET_MIN['1200_2000'], '1300')
  assert.equal(BUDGET_MIN['mas_2000'], '2000')
  assert.equal(withBudget('Hola', '1200_2000'), 'Hola · Presupuesto declarado: 1.300 – 2.000 €/mes')
  assert.equal(withBudget('Hola', 'mas_2000'), 'Hola · Presupuesto declarado: Más de 2.000 €/mes')
})

prueba('los textos de las opciones existen en español y en inglés, y ninguno baja de 1.300 €', () => {
  for (const { clave } of opciones) {
    const fila = traducciones.match(new RegExp(`^\\s*${clave}:\\s*\\{[^\\n]*\\},?$`, 'm'))
    assert.ok(fila, `${clave} no existe en translations.ts`)
    assert.match(fila[0], /es:\s*'[^']+'/, `${clave} sin texto en español`)
    assert.match(fila[0], /en:\s*'[^']+'/, `${clave} sin texto en inglés`)
    assert.doesNotMatch(fila[0], /Menos de|Under|menos_1200/, `${clave} ofrece un tramo por debajo del servicio`)
  }
  assert.doesNotMatch(traducciones, /Menos de 1\.300|Under €1,300/, 'translations.ts conserva el tramo por debajo de 1.300 €')
})

prueba('el texto de ayuda sigue diciendo que el servicio empieza en 1.300 €/mes', () => {
  assert.match(traducciones, /form_presupuesto_hint:\s*\{\s*es:\s*'El servicio empieza en 1\.300 €\/mes'/)
})

let fallos = 0
for (const [nombre, fn] of pruebas) {
  try {
    fn()
    console.log(`ok   ${nombre}`)
  } catch (e) {
    fallos++
    console.log(`FALLA ${nombre}\n     ${e.message.split('\n')[0]}`)
  }
}
console.log(fallos ? `\n${fallos} de ${pruebas.length} pruebas fallan` : `\nverificar-presupuesto: OK (${pruebas.length} pruebas)`)
process.exit(fallos ? 1 : 0)
