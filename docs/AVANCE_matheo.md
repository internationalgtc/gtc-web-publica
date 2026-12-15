# Avance — Matheo

Dos líneas al cerrar cada sesión: hecho y verificado, siguiente paso exacto, decisiones tomadas. Lo lee Ariel al día siguiente. Orden de trabajo: `spec-webs-al-100-matheo-2026-10-16.pdf`.

## 2026-10-16

- **Hecho y verificado.** PR 0: #61 mergeado y publicado con `npm run deploy:prod` (#63 sacó /calculadora-ahorro del prerender y puso 301 a /servicios). Comprobado: /, /contacto, /servicios, /nosotros, /que-es-gtc y /asistente-virtual entre 30 y 80 KB con `<h1>`; el JS publicado sin «52 %». PR 1: #62 (contra `candidatos`) publicado en gtc-empleos; `curl -sL https://empleos.globaltalent-connections.com/ | grep -c "GTM-W66\|AW-18022"` → 0, solo G-J6SJCJ1PK7; evento `candidato_postula` en los 5 enlaces a Nexus.
- **Siguiente paso.** Lunes 19: PR 2 (vocabulario del portal con el archivo de Antonio y las `etiquetas` de la API) y PR 3 (restos de vocabulario en la pública), con la prueba automática de vocabulario copiada de Nexus.
- **Decisiones.** Ramas (sección 5): `git diff --stat origin/main origin/candidatos -- src/components` → 13 de 16 archivos distintos, lejos del 80 % compartido ⇒ opción B, dos ramas sincronizadas con check de rama atrasada (PR 7). En el portal no va ninguna conversión de Ads, solo GA4.

### Cierre del día (v2 del spec: los 7 PRs iban hoy)

- **Hecho y verificado.** PR 2 (#65): vocabulario del portal con el archivo de Antonio (REDACCIÓN tal cual; en las filas OPERATIVA solo la palabra, con la propuesta del spec), etiquetas `disponibilidad`/`requisitos` desde la API, JobPosting `CONTRACTOR` con fechas reales, prueba `npm run verificar:vocabulario` + workflow. PR 3 (#66): lo que quedaba en la web pública (subtítulo y descripción de Google, chatbot, FAQ, Nosotros) + prueba y workflow. PR 4 (#67/#69 web, #68 portal, #74): contenido visible por defecto (0 bloques con `opacity: 0` en el HTML, antes 65), Fraunces + Montserrat en woff2 propias (fuera Google Fonts, Lato, Inter y Poppins), og-image JPG de 93/98 KB, cabeceras de seguridad en la pública, favicon, póster del hero precargado, fotos del equipo en WebP. PR 5 (#71/#72/#73): prerender de las 11 oportunidades (datos de la API inyectados en el build), sitemap generado con las 11, URL por slug con 301 desde las numéricas, `deploy:prod` del portal, build diario 07:00, 404 real. PR 6 (#70): casilla de protección de datos en los formularios (sin casilla 0 envíos; con casilla el lead lleva `acepta_privacidad` y la fecha), sitemap con fechas de git, blog fuera del robots.
- **Lighthouse móvil al cierre.** Web pública: portada 79 (LCP 3,1 s, CLS 0,197), /contacto 91. Portal: portada 90, /empleos 80, ficha 83. Pendiente para llegar a ≥ 90 en todas: CLS de la portada pública y LCP de /empleos y la ficha (render-blocking del CSS, ~300 ms).
- **No entró.** PR 7: solo el check `rama-atrasada.yml`. Traer `main` a `candidatos` da 29 conflictos (modify/delete en jobs.ts, Empleos, DetallesDeEmpleo, vacantes-nexus…): sigue la opción B, lo de `main` se trae a mano y el check avisa si `candidatos` queda > 10 commits atrás. Web Analytics de Vercel está apagado en los dos proyectos (consola: `/_vercel/insights/script.js` 404): un clic en el panel, no es código.
- **Necesita de otros.** Secretos del repo para el build diario del portal: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`. Javier: campo `acepta_privacidad` en `/api/leads/public` (ya viaja). Antonio: validar los textos publicados del portal (mensaje enviado con la lista).

### Cierre definitivo (segunda tanda de la tarde)

- **Hecho y verificado.** PR 7 (#77/#78): `main` traído a `candidatos` con los 31 conflictos resueltos a favor del portal (lo de `main` que el portal no usa no entra); `candidatos` queda 1 commit detrás y el check `rama-atrasada` en verde. PR 4 hasta ≥ 90 en las cinco páginas (#76 a #90, mismos cambios en las dos ramas): respaldos de fuente con métricas medidas renderizando texto real, CSS principal en línea, póster del hero como imagen y el mp4 solo en escritorio tras `load`, aviso de cookies sin reaparecer, oportunidades del portal embebidas en el HTML del build, fuentes aplicadas después del primer pintado (`html.fuentes-listas`), y sin `modulepreload` ni precarga de fuentes para que solo el póster compita por el ancho de banda.
- **Lighthouse 12 móvil al cierre** (dos corridas cada una, máquina sin otra carga): web pública portada 98 y 100, /contacto 99 y 95; portal portada 98 y 87, /empleos 92 y 93, ficha 100 y 100. CLS entre 0 y 0,06. Nota: dos corridas seguidas en la misma máquina pueden diferir 10 puntos por la calibración de CPU de Lighthouse; medir con el equipo sin otra carga.
- **Decisión que se aparta del spec y por qué.** El spec pedía `font-display: swap` con precarga de las fuentes. Con eso el primer pintado dependía de 180 KB de fuentes y Lighthouse daba 79-89. Las fuentes siguen siendo las dos propias en woff2 y siguen con `swap`, pero se aplican después del primer pintado y no se precargan; el respaldo tiene las mismas métricas, así que no hay salto. En la misma sesión no hay parpadeo entre páginas.
- **Sigue necesitando de otros.** Web Analytics de Vercel (un clic, dos proyectos), secretos de GitHub para el build diario del portal, Javier para `acepta_privacidad`, Antonio para validar los textos del portal.

## 2026-10-26

- **Hecho y verificado.** #96: foto de Carolina en /nosotros, con el mismo fondo y encuadre que el resto del equipo. #97: título y descripciones para Google de /, /contacto, /servicios y /asistente-virtual con los textos de Antonio (T36, T37, T47, T20, T14; Ariel lo marcó como corrección urgente en la reunión del 26-oct). Publicado con `npm run deploy:prod` y comprobado en vivo. En la planilla esas filas eran «CON LA OPERATIVA» (31-oct) y salieron antes.
- **Siguiente paso.** #98 (blog, T76/T77) abierto sin publicar hasta que lo pidan. El artículo de Leax «Ahorro con un asistente virtual» queda para la auditoría de Leax. Los videos de clientes no se tocan (T28, decisión 6.4). Los títulos de /servicios y /asistente-virtual no tienen texto en la planilla.

## 2026-10-27

- **Hecho y verificado.** #98 (blog, T76 y T77 de la planilla de Antonio) quedó mergeado el 26 sin querer al cortar el comando; Matheo decidió dejarlo porque suma y hoy se publicó con `npm run deploy:prod` desde `origin/main` (vocabulario OK). Comprobado en vivo en /blog/roi-talento-remoto: ya no dice «cubrimos posiciones» ni «empleados adicionales».
- **Siguiente paso.** Nada abierto en la web. El mail de primer contacto en HTML para Criterian (pedido de Ariel en la reunión del 27-oct) está con Ariel para revisión; le faltan el link al calendario y la firma.

## 2026-11-06

- **Hecho y verificado.** Web Analytics de Vercel prendido en `mockup-gtc-azul` (plan incluido, sin gasto nuevo) y republicado con `npm run deploy:prod` desde `origin/main` (61d2c37, «✅ publicado»); el script de analítica responde 200. Visitas sin cookies medidas con `form_events` sin el robot que abre home y /contacto cada 15 min desde el 8-sep: unas 2.360 IP distintas en octubre y 2-3 empresas reales por mes.
- **Siguiente paso.** Ver en una semana los números de Web Analytics contra `form_events`. Falta decidir si se prende también en el proyecto del portal de empleos. Sin cambios de código abiertos en la web.

## 2026-11-19

- **Hecho y verificado.** Chequeo de SEO tras el aviso de Daniel: en Google España salimos 9.º con «global talent», 1.º con «Global Talent Connections» y 27.º con «asistente virtual para empresas»; `/servicios` y `/contacto` no están indexadas. PR técnico sin cambios de texto visible: 301 de la portada sin `www`, fuera la etiqueta de idioma inglés (no hay URL en inglés), etiquetas og:/twitter: sin duplicar en el HTML prerenderizado (las de `index.html` se quedan: las usan `spa.html` y los artículos de Leax), caché larga en `/assets`, logo propio en los datos estructurados y datos de artículo en los 2 artículos propios. Build con prerender revisado ruta por ruta; vocabulario OK.
- **Siguiente paso.** Publicar con `npm run deploy:prod` y comprobar con `curl -I https://globaltalent-connections.com/` que la portada sin `www` responde 308 (no se puede probar en una vista previa). Pendiente con Antonio: páginas por área de servicio gestionado y el catálogo de los datos estructurados, que hoy nombra perfiles. Pendiente con Ariel: acceso a Search Console para la cuenta de Matheo.

## 2026-12-04

- **Hecho y verificado.** El tramo «1.300 – 2.000 €» del formulario mandaba `budget_min` 1200 a Nexus y ahora manda 1300, igual que `/solicitar-asistente` de Nexus (#4432). Mergeado (#117) y publicado con `npm run deploy:prod` desde `origin/main` (bbc24ef, «✅ publicado»); el chunk `FormularioLead` en vivo ya trae 1300 y la opción se ve en `/contacto`. No mandé el formulario para no crear un lead real.
- **Siguiente paso.** Confirmar con el próximo lead que entre por ese tramo que en Nexus llega con 1.300. Sin cambios de código abiertos en la web.
