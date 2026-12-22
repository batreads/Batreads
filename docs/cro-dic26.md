# CRO de diciembre de 2026 · La telaraña del silencio

Referencia facilitada antes del cambio en los últimos 28 días — 8 clics a Amazon en Batreads, 3 desde /sagas/la-telarana-del-silencio. Sin datos previos de exposición, no se puede calcular la tasa anterior.

## Activación

En GA4 (G-8JDPRM1WFL), registrar book_title y cta_location como dimensiones personalizadas de evento. Usar las dimensiones nativas de ruta de página y categoría de dispositivo. Los eventos incluyen también page_path. Filtrar por amazon_click sin sumar el evento automático click de enlaces salientes.

En www.batreads.com con consentimiento, validar en DebugView desde móvil y escritorio. Comprobar una impresión amazon_view al mostrar al menos el 50 % del botón en pestaña visible, sin repetición al volver a verlo mientras siga montado. Un clic rápido también acredita la vista. Comprobar un amazon_click por pulsación, incluido el icono. Al rechazar, no debe haber eventos. Verificar cabecera y tarjeta de Little Stranger (B0FRM3D17G), tarjeta de Little Liar (B0GQZRVPQB) y salto a #orden sin evento de Amazon.

## Lectura a los 28 días

Anotar la fecha de activación tras publicar y validar. En una exploración, separar por ruta, libro, ubicación y categoría de dispositivo. Dividir el recuento de amazon_click entre los usuarios totales distintos con amazon_view del mismo grupo y multiplicar por 100. No sumar usuarios entre grupos. Conservar también los recuentos brutos. Si solo hay uno o dos clics de diferencia, ampliar el periodo. La referencia histórica permite comparar volumen, sin atribuir causalidad al texto.

## P2 · Pruebas por plantilla

- A oscuras y El olvido más dulce usan una única cabecera sin botón fijo y trasladan el enlace de los detalles a despues_es_para_ti. Si faltan el texto o la URL, se conserva la plantilla habitual.
- En la lista de A oscuras, cada acceso apunta al bloque de acecho o humor negro y ofrece la primera ficha enlazada del bloque. En Comerás flores, las opciones proceden de la primera columna de la tabla y los enlaces a libros de cada fila. Mantener los títulos de sección con el nombre del libro seguido de dos puntos.
- En Rina Kent se conserva la recomendación de inicio definida en Notion y un enlace al catálogo en Libros.

## P3 · Newsletter

Filtrar newsletter_click en GA4 por ruta y registrar placement y destination como dimensiones de evento. Separar footer/read, footer/subscribe y popup/subscribe. La lectura consulta el RSS de Batreads con una hora de caché y abre el archivo si Substack no responde. No se añade otro popup.

En Substack revisar las altas confirmadas del mismo periodo por campaña (bellos_villanos, herederas_mafia) y contenido (footer_read, footer_subscribe, popup_subscribe), cuando se conserve la atribución. No imputar altas sin atribución a una variante ni contar clics como altas.
