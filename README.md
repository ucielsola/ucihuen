# Cabañas Ucihuen - [Ucihuen.com.ar](https://ucihuen.com.ar)

Astro 5 con páginas estáticas, rutas SSR puntuales e islas Svelte 5. El alojamiento se publica en Vercel y recibe consultas por WhatsApp.

### Mapa de ubicación

El mapa usa Maps Embed API con `PUBLIC_API_KEY`. Google requiere que la API y la facturación estén habilitadas en el proyecto, aunque las solicitudes de Maps Embed no tienen cargo. Restringí la clave a los dominios y las API necesarias en Google Cloud.

### Información para agentes

El sitio Astro publica HTML, Markdown, JSON-LD y datos WebMCP en español, inglés y portugués. Los resúmenes de `/llms.txt`, `/llms-full.txt` y `/agent-home.md` están en español. [Recursos para agentes](https://ucihuen.com.ar/agents)

- [Validación determinista, smoke nativo y evaluaciones con IA](tests/webmcp/README.md)
- [Benchmark de descubrimiento orgánico](tests/webmcp/discovery.md)
- [Comparación de documentos para agentes](tests/agent-evaluation.md)
