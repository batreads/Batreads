# Batreads

Batreads es un sitio editorial de dark romance centrado en el descubrimiento de
historias mediante valoraciones de intensidad, tropes, warnings y recomendaciones
editoriales.

## Estado del proyecto

El proyecto está en desarrollo del MVP.

- Marca pública: **Batreads**
- Fuente editorial: Notion
- Repositorio: GitHub
- Aplicación web: Next.js + TypeScript + App Router
- Despliegue: Vercel desde `main`

## Desarrollo local

Requiere Node.js 20.9 o posterior y pnpm.

```bash
pnpm install
pnpm dev
```

Con Node.js 24 puedes ejecutar las pruebas con `node --run test` y la comprobación
de tipos con `node --run typecheck`. Las pruebas usan datos de ejemplo y no necesitan
credenciales de Notion.

La aplicación usa Next.js con App Router en `app/`. Las variables locales se
guardan en `.env.local`, que está excluido de Git.

## Variables de entorno locales

`.env.example` enumera `NOTION_TOKEN`, los IDs de las fuentes **Historias**,
**Autoras**, **Sagas** y **SEO/Listas**, y `NEXT_PUBLIC_SITE_URL`. Configura el
token y los IDs en `.env.local` y en las variables del proyecto en Vercel. No
compartas ni subas el token a GitHub.

Los IDs son de **fuentes de datos** de Notion, que son los que se usan para
consultar los registros. `NEXT_PUBLIC_SITE_URL` figura en `.env.example`, pero
el código actual no la utiliza. Las URLs canónicas y del sitemap se fijan en
`https://www.batreads.com` mediante `lib/site-url.ts`. Si se cambia de dominio,
hay que revisar ese archivo y la configuración del dominio en Vercel.

## Publicación desde Notion

Las páginas se generan desde `lib/notion`. Añadir un registro publicado no
requiere crear un archivo de ruta. La portada, los cuatro catálogos, las fichas,
las listas y el sitemap se revalidan a partir de las 6 horas. Apoya y las dos
páginas legales se revalidan a partir de las 24 horas. La primera visita tras
ese intervalo puede recibir la versión anterior mientras se regenera la página.
Las consultas con filtros o paginación siguen siendo dinámicas y reutilizan
los datos de Notion de los catálogos.

Las imágenes para compartir (Open Graph) solo leen portadas del repositorio,
con rutas `/images/...` dentro de `public/images/` y un máximo de 5 MB por
archivo. No descargan portadas externas. Si el archivo falta, supera ese
límite o queda fuera de esa carpeta (también mediante enlaces simbólicos),
la imagen para compartir se genera sin esa portada.

- **Historias:** deben tener `Estado ficha = Publicada` y
  `Publicación Batreads = Publicar`.
- **Autoras:** aparecen si `Estado = Publicada`. Como excepción de continuidad,
  nueve fichas concretas que ya eran públicas siguen apareciendo mientras su
  estado no sea `Descartada`. Tener una historia publicada no publica por sí
  solo una ficha nueva de autora. La biografía y la introducción se muestran
  cuando esos campos tienen contenido. La tarjeta «Por dónde empezar» se configura
  manualmente con la relación `Libro para empezar` (un único libro) y el texto
  `Por qué empezar aquí`. Solo se muestra cuando ambos están completos y el libro
  tiene una ficha publicada de la autora. No se deduce de la tabla de lectura.
- **Sagas:** solo aparecen si `Estado ficha = Publicada`; relacionarlas con una
  historia publicada no basta. La publicación se decide manualmente en Notion:
  no hay una regla automática basada en el número de libros. La descripción y
  la introducción se muestran cuando esos campos tienen contenido. Para mostrar
  libros que aún no tienen ficha en Batreads,
  añade a la saga una propiedad de texto `Títulos en orden` en Notion, con un
  título por línea (en orden de lectura). La posición de cada línea corresponde
  al `N.º en saga`; los títulos aparecen aunque no exista edición en español.
  La ficha publicada, si existe, prevalece sobre el título de esa lista.
- **SEO/Listas:** se incluyen los registros con `Estado = Publicado` que estén
  identificados como listas por `Sección web`, `Ruta` o su plantilla. Su URL
  canónica es `/listas/<Slug>`; si `Ruta` contiene otro camino válido, ese
  camino redirige permanentemente a la URL canónica. Las listas publicadas
  aparecen en `/listas`. Las colecciones dinámicas utilizan los filtros
  configurados en Notion y solo muestran historias publicadas.

### Listado de sagas

`/sagas` muestra diez sagas por página. Cada tarjeta usa el texto de
`Resumen cards` y muestra el `Título original` cuando es distinto del nombre.
El resumen completo se incluye en el HTML y se limita visualmente a tres líneas
en escritorio y dos en móvil. El buscador incluye títulos originales, autoras
y libros en orden. Solo hay enlaces a fichas publicadas. Si hay una precuela
con `N.º en saga = 0,5`, la tarjeta muestra la precuela y el libro 1 juntos
sin cambiar la numeración de la saga.
El estado y los filtros se obtienen de `Estado saga`, `Orden de lectura` y
`¿Autoconclusivos?`. Al filtrar o buscar, la URL conserva la selección y la
vista filtrada se marca como no indexable.

Debajo de la paginación se muestra como máximo una lista por saga visible, sin
repeticiones. Se prioriza la lista de libros parecidos cuyo libro principal
pertenece a la saga. Las recomendaciones utilizan los títulos, descripciones
y portadas de las tarjetas de Listas.

### Tarjetas de listas

En la vista **Tarjetas de listas** de SEO, edita estos campos para cambiar
el índice `/listas` sin modificar la página de detalle ni sus metadatos.

- **Título card** admite un título corto. Si está vacío se usa el H1 o
  el título. En «Libros parecidos» se usa el nombre del libro.
- **Descripción card** admite negrita, cursiva y enlaces. Selecciona el texto
  en Notion y pulsa Cmd+K o Ctrl+K para enlazar una URL de Batreads. Solo
  se activan los enlaces a los catálogos y fichas publicadas. Al dejarla
  vacía, se usa `Resumen / entradilla` y después `Meta description`.
- **Portadas card** permite elegir hasta tres historias publicadas con
  portada. Si no hay ninguna válida, se utiliza el libro de referencia
  o las primeras portadas de la lista. Esta elección solo cambia las imágenes.
- **Etiqueta card** permite personalizar textos como «Premios» y «Selección».
  En las tarjetas con recuento siempre se calcula el número de libros a
  partir de la selección publicada. La etiqueta no lo puede sustituir.

### Enlaces e indexación

Las relaciones de Notion generan enlaces entre historias, autoras, sagas y
listas. La publicación en Notion y la inclusión en buscadores son cuestiones
distintas: `robots.txt` permite el rastreo general y anuncia `/sitemap.xml`.
El sitemap incluye las rutas públicas de historias, autoras y sagas; de las
páginas SEO/Listas solo incluye aquellas con `Indexable` activado. **Desactivar
`Indexable` no añade una metaetiqueta `noindex` ni impide acceder a la página**:
solo la omite del sitemap. Actualmente `/componentes` sí declara `noindex` de
forma explícita. No hay un `noindex` global para la web o las vistas previas.

## Estadísticas de tráfico

Vercel Web Analytics está integrado con `@vercel/analytics/next` y se carga
solo cuando `VERCEL_ENV=production`, sin vincularlo al consentimiento de GA4.
Se eliminan los parámetros y fragmentos de las URLs enviadas y no se añaden
eventos personalizados. No requiere una base de datos propia.

Para recibir estadísticas, habilita **Web Analytics** en el panel del proyecto
en Vercel y despliega esta rama. Comprueba el plan y sus límites antes de
activarlo. Los datos se consultan en ese panel, no en Google Analytics.
La integración no certifica por sí misma una exención de consentimiento:
la revisión de las condiciones y configuración del proveedor sigue pendiente.

## Comprobación de acceso a Notion

Durante la compilación, `scripts/check-notion.mjs` lee una página autorizada si
están definidas `NOTION_TOKEN` y `NOTION_TEST_PAGE_ID`. Una respuesta incorrecta
detiene la compilación sin mostrar el token ni el contenido de la página.

`NOTION_TEST_PAGE_ID` es una variable opcional con el identificador que
aparece al final del enlace de una página de Notion. Si falta alguna variable,
la comprobación se omite para permitir el desarrollo local sin credenciales.

El alcance aprobado del primer lanzamiento se encuentra en
[`docs/mvp-scope.md`](docs/mvp-scope.md).
