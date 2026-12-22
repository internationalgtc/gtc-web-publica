# CLAUDE.md — mockup-gtc-azul / Global Talent Connections Website

## Regla principal

Este proyecto tiene un design system definido y aprobado. Toda modificación — sin excepción — debe respetar ese sistema. Nunca introducir colores, tipografías o estilos distintos a los documentados.

El sistema vigente es el **editorial «A · Revista»** (cream/navy/coral), documentado abajo. Todas las páginas de `main` están en él, salvo `/politica-de-privacidad` y el `ChatWidget`, que siguen con el sistema anterior (azul, blanco, sombras). No usar esas dos como referencia visual.

Este repo tiene dos caras en dos ramas y las dos comparten este `CLAUDE.md`:
- `main` → web de empresas (`globaltalent-connections.com`).
- `candidatos` → portal de talento (`empleos.globaltalent-connections.com`). Sus textos son de «colaboración» e «independiente», no de empresa.

Antes de afirmar cómo se ve algo, mirar `origin/main` (o `origin/candidatos`), no una copia local atrasada.

---

## Paleta de colores — Sistema editorial (vigente)

| Token Tailwind | Hex | Uso |
|---|---|---|
| `bg-navy` / `text-navy` | `#062E55` | Paneles oscuros (proceso, contacto, cierres), botón principal, títulos |
| `bg-navy-deep` | `#041E3A` | Footer, hover del botón navy, barras fijas móviles |
| `bg-coral` / `text-coral` | `#FF5A39` | Solo conversión (CTA del header, envío de formularios, cierres sobre navy, «Postular»), índices y subrayado. Nunca texto largo. **Siempre con texto navy, nunca blanco** (el blanco sobre coral no llega al contraste). |
| `bg-coral-hover` | `#E8482A` | Hover del coral |
| `text-gold-deep` | `#C98A2B` | Énfasis itálico, números romanos y estrellas sobre fondos claros |
| `text-gold` | `#F59E0B` | Énfasis itálico y números sobre fondos navy |
| `bg-cream` | `#F6F3EC` | Fondo base del sitio (cada página abre con `bg-cream text-ink`) |
| `bg-cream-2` | `#EFEAE0` | Franjas alternas (testimonios, bandas redondeadas, hover de celdas) |
| `text-ink` | `#0E2A47` | Texto principal sobre cream |
| `text-ink-soft` | `#48596D` | Texto secundario sobre cream, `.ed-label` |
| `text-sand` | `#8A948F` | Placeholders y metadatos (no llega a 4,5 de contraste: no para texto de cuerpo) |
| Hairlines | `border-navy/15` (cabecera y secciones), `border-navy/20` (listas e índices), `border-navy/25` (inputs), `border-cream/20` (sobre navy) | Líneas de 1 px. Línea gruesa de índice: `border-t-[1.5px] border-navy`. |

Fuera de token, a propósito: `#2fae6b` (punto verde «activos»), `#25D366` (botón WhatsApp del chat), `bg-white` (campos y tarjeta del formulario de `/contacto`).

Tokens del sistema anterior (`blue-prime`, `blue-deep`, `blue-light`, `navy-soft`, `off-white`, `dark-gray`, `border-soft`): solo sobreviven en `/politica-de-privacidad` y `ChatWidget`. No usarlos en piezas nuevas.

**Filas y listas sin cards ni sombras**: ahí se usan hairlines y espacio. Los paneles y tarjetas puntuales sí existen y son parte del sistema: imágenes 3D `rounded-3xl`, tarjetas crema `rounded-[22px]` sobre bandas `cream-2`, bandas y paneles navy redondeados, tarjeta del formulario (`rounded-[24-28px]`, y blanca con sombra en `/contacto`). Sombras reales solo en: glow del `.ed-btn-primary`, tarjeta de `/contacto`, ficha sticky del portal, barras fijas móviles y `ChatWidget`. No agregar sombras nuevas.

---

## Tipografía — Sistema editorial (vigente)

Dos familias propias en woff2 (`public/fonts/`). No se cargan ni se usan Lato, Inter ni Poppins.

```
Fraunces   → Títulos, cifras, citas, índices, nombres → font-display (pesos 280-360, casi siempre 320-340)
Montserrat → Todo lo demás: cuerpo, etiquetas, botones, nav, formularios → font-body / font-headline / font-subtitle / font-label (los cuatro apuntan a Montserrat)
```

Patrones tipográficos del sistema:
- Énfasis en un titular: la última palabra o el tramo final en `<span className="ed-serif-it">` (Fraunces itálica). Color gold-deep solo en índices y romanos; `text-gold` sobre navy; en los H2 sobre cream queda del color navy del titular. La palabra clave del H1 puede llevar `.ed-subraya` (banda coral).
- Escala real de títulos (todos `leading` 0,98-1,02 y tracking -0.02/-0.025em):
  - H1 de la home: `clamp(40px,10.6vw,60px)` → `sm:clamp(56px,8.4vw,80px)` → `lg:clamp(60px,6.8vw,98px)`, peso 330.
  - H1 de páginas internas: `clamp(44px,12vw,64px)` → `clamp(64px,10vw,88px)` → `lg:clamp(80px,7.8vw,112px)` (Blog hasta 120).
  - H2 de sección: `clamp(40px,6.1vw,88px)`, peso 320, `[text-wrap:balance]`. En paneles navy: `clamp(38px,5.6vw,80px)`, peso 300.
  - H3 de tarjeta: `clamp(28px,2.8vw,40px)`; filas de índice 26/34 px.
  - Cifras escalonadas: `clamp(48px,6.1vw,88px)`, peso 300. Cita destacada: Fraunces itálica `clamp(28px,4vw,58px)`.
  - Cuerpo 16-17 px (`leading-[1.6]`); subtítulo de hero 17-21 px.
- `.ed-label`: Montserrat 500, 11 px, tracking .16em, mayúsculas. Es la etiqueta estándar (sec-tags, metas, roles).
- `.ed-caps`: Montserrat 600, tracking .22em, mayúsculas. Header, footer, cookies, 404.
- Sec-tag: componente `SecTag` (`NN` en semibold navy, o gold sobre navy, + nombre + `· meta`, en `.ed-label`). La versión vieja `.ed-sec-tag` solo sigue en 404.

---

## Reglas de implementación

1. Antes de crear cualquier componente nuevo: verificar si ya existe en `src/components/ui/` o `src/components/shared/`. Las piezas editoriales `Wrap`, `SecTag`, `SecHead` e `Img3D` viven en `src/components/shared/EditorialPiezas.tsx`: **importarlas, no redefinirlas** (hoy `Index.tsx` y `AsistenteVirtual.tsx` las duplican; no copiar ese error).
2. Las filas y listas usan hairlines y espacio, no cards ni sombras. Patrón central: **fila-índice** con hairline `border-navy/20` arriba y abajo, índice a la izquierda (`/01`, `0N/`, `i. ii. iii.`), título en Fraunces en el centro y descripción en `ink-soft` a la derecha.
3. Botones: el principal es `.ed-pill .ed-pill-navy` (navy lleno, texto cream, flecha que se mueve); el secundario es `.ed-pill-line`. El coral es solo para conversión: `ed-pill bg-coral text-navy hover:bg-coral-hover hover:text-navy`. `.ed-btn` (`.ed-btn-primary` coral con glow, `.ed-btn-outline`) queda solo en header, envío de `FormularioLead`, aviso de cookies y 404.
4. Clases editoriales en `src/styles/globals.css` con prefijo `ed-`. Vivas: `.ed-pill*`, `.ed-label`, `.ed-caps`, `.ed-serif`, `.ed-serif-it`, `.ed-subraya`, `.ed-3d`, `.ed-field`, `.ed-logos`, `.ed-foot-word`. **Sin uso en `main`** (no usarlas ni copiarlas): `.ed-prow`, `.ed-area-row`, `.ed-marquee` (la marquee navy y las filas de Áreas solo viven en la rama `candidatos`).
5. Formularios: un único componente, `src/components/shared/FormularioLead.tsx`. No crear otro formulario de contacto. Casilla de privacidad obligatoria y aviso «Respuesta en menos de 24 horas».
6. Motion: **framer-motion** (ya instalado), con `EditorialReveal.tsx`. El estado oculto lo pone el JS, nunca el CSS; el contenido es visible por defecto y se respeta `useReducedMotion`. No agregar GSAP/Lenis.
7. Header: fijo, cream 85% + blur, logo negro (`src/assets/logos/logo-gtc-negro.png`), hairline inferior. Footer: navy-deep, logo blanco (`logo-gtc-blanco.png`), wordmark gigante "Global Talent". Contenedor de contenido: `Wrap` (`max-w-[1440px]`, `px-5 sm:px-8 lg:px-[72px]`).
8. Imágenes: objetos 3D (`public/img/3d/*.webp` con `.ed-3d`), fotos de equipo y vídeos de cliente; hay vídeo de fondo en el hero de la home. Nada de fotos de stock.

---

## Voz y textos

- Español de España con **tuteo** («Cuéntanos qué quieres delegar»). Nunca voseo (`contanos`, `hacé`, `querés`).
- Todo texto visible vive en `src/lib/translations.ts` (ES + EN), con `useT()`.
- Global Talent Connections presta un **servicio gestionado**: no contrata ni cede personas. Hay una guardia automática, `scripts/verificar-vocabulario.mjs` (se corre en `npm test` y en CI), con las palabras prohibidas en la web de empresas. Correrla antes de cada PR que toque textos.
- Cifras de la empresa solo desde `src/data/cifras.ts` («Más de», nunca el número exacto). Teléfono desde `src/data/contacto.ts`.
- No usar la palabra «garantía» (decisión del 12-nov-2026): decir «servicio medido y con seguimiento».
- En público, siempre «Global Talent Connections»; nunca «GTC» (regla de Ariel). Aplica a títulos, metadatos y cuerpo.
- Empleos, beneficios y calculadora **no existen** en la web de empresas: no se enlazan ni se redirigen al portal. El portal de talento es la rama `candidatos`.

---

## Stack

- React + TypeScript estricto (sin `any`)
- Vite + Tailwind CSS
- Componentes compartidos: `src/components/shared/`
- Datos estáticos: `src/data/`
- i18n: todas las cadenas en `src/lib/translations.ts` (ES + EN), consumidas con `useT()`

## Deploy

- Proyecto Vercel: `gtc2/mockup-gtc-azul`
- URL producción: `https://globaltalent-connections.com`
- Antes de deployar: `npm run build` debe pasar sin errores TypeScript
- Comando deploy: `vercel --prod --yes --scope gtc2` (con nvm node v20.20.2 activo). El webhook de Vercel NO funciona: el deploy es siempre manual por CLI.
