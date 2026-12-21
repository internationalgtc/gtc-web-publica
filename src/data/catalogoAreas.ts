import { CIFRAS } from './cifras'

/**
 * Catálogo de áreas profesionales — FUENTE ÚNICA de los nombres.
 *
 * La home, /servicios, los datos estructurados, las preguntas frecuentes y
 * /llms.txt leen los nombres de acá. Nadie vuelve a escribir la lista a mano:
 * si cada página tuviera la suya, la web diría dos cosas distintas del mismo
 * servicio (diagnóstico de presencia online del 21-dic-2026).
 *
 * Catálogo canónico = las 11 áreas de /servicios (decisión D4, por confirmar
 * por Ariel). El orden es el de /servicios. Import relativo: vite.config
 * también carga este archivo (por scripts/llms.ts).
 */

type Texto = { es: string; en: string }

export type AreaId =
  | 'admin' | 'marketing' | 'finanzas' | 'dev' | 'diseno' | 'atencion'
  | 'ia' | 'arq' | 'ecommerce' | 'gestion' | 'tecnico'

export const CATALOGO_AREAS: ReadonlyArray<{ id: AreaId; nombre: Texto }> = [
  { id: 'admin', nombre: { es: 'Administrativo', en: 'Administrative' } },
  { id: 'marketing', nombre: { es: 'Marketing Digital', en: 'Digital Marketing' } },
  { id: 'finanzas', nombre: { es: 'Financiero / Contable', en: 'Finance / Accounting' } },
  { id: 'dev', nombre: { es: 'Desarrollo Web', en: 'Web Development' } },
  { id: 'diseno', nombre: { es: 'Diseño Gráfico', en: 'Graphic Design' } },
  { id: 'atencion', nombre: { es: 'Atención al Cliente', en: 'Customer Service' } },
  { id: 'ia', nombre: { es: 'Automatización / IA', en: 'Automation / AI' } },
  { id: 'arq', nombre: { es: 'Arquitectura', en: 'Architecture' } },
  { id: 'ecommerce', nombre: { es: 'E-commerce / Ventas', en: 'E-commerce / Sales' } },
  { id: 'gestion', nombre: { es: 'Gestión Operativa', en: 'Operations Management' } },
  { id: 'tecnico', nombre: { es: 'Técnico Especializado', en: 'Technical Specialist' } },
]

// La cifra pública («11 áreas») sale de cifras.ts: si no cuadra con la lista, el build se para.
if (CATALOGO_AREAS.length !== CIFRAS.areas) {
  throw new Error(`catalogoAreas.ts tiene ${CATALOGO_AREAS.length} áreas y cifras.ts dice ${CIFRAS.areas}: hay que decidir cuál vale.`)
}

/** Los nombres en un idioma, en el orden del catálogo. */
export const nombresAreas = (lang: 'es' | 'en'): string[] => CATALOGO_AREAS.map(a => a.nombre[lang])
