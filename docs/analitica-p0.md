# Analítica de navegación

Los seis eventos requieren consentimiento en www.batreads.com. Validar en DebugView después de publicar. Las pruebas locales no envían datos a Google.

| Acción | Evento | Comprobación |
|---|---|---|
| Abrir ficha | open_story | page_path, link_location, destination_path y story_slug |
| Abrir recomendación | click_related_story | Mismos parámetros. También se genera open_story. No sumar ambos para contar aperturas. |
| Usar índice o selector de lectura | click_list_index | Página, ubicación, destino y section_id |
| Usar tabla de lectura | click_list_table | Página, ubicación, destino y section_id. Un enlace a una ficha también genera open_story. |
| Elegir mood | select_mood | mood y result_count según el catálogo de portada |
| Cambiar filtros | apply_filter | filter_type y result_count al cargar el catálogo de destino, incluido cero. No contar ordenación ni paginación. |

Probar con consentimiento aceptado, rechazado y retirado. Probar también el icono de un enlace, una recarga y una navegación atrás. La atribución de filtros usa sessionStorage durante la navegación y descarta acciones de más de dos minutos. Sin almacenamiento no se mide esa acción.

En GA4 revisar las dimensiones personalizadas para los parámetros de texto y la métrica result_count. Para los clics a Amazon usar solo amazon_click. No sumar el evento automático click.
