# Pruebas WebMCP de Ucihuen

## Build y Chromium real

Usá Node 24.20.0 y pnpm 10.32.1.

```sh
pnpm install --frozen-lockfile
npm run lint
npm run build
npm run test:agent-readiness
export WEBMCP_CHROME_PATH="$(bash tests/webmcp/install-chrome.sh)"
npm run test:webmcp:smoke
```

Los tests Node cubren los datos publicados, los callbacks y la negociación HTTP. El smoke ejecuta las llamadas concretas de [evals.json](evals.json) mediante WebMCP nativo en Chrome for Testing 162.0.8250.0. Repite las llamadas en las portadas ES, EN y PT. El caso que espera que el modelo pida corregir las fechas queda para `browser` y `simulate`; la validación de esos argumentos se comprueba en Node. El smoke comprueba ejecución y divide el resultado en pasos que pasan o fallan. Los valores devueltos se comprueban en Node.

La versión publicada de [WebMCP Evals](https://github.com/GoogleChromeLabs/webmcp-tools/tree/main/webmcp-evals) se fija en 0.2.2. El parche del repositorio permite seleccionar el binario reproducible con `WEBMCP_CHROME_PATH` y habilita `WebMCPTesting` para Chrome local. La herramienta conserva Chrome Canary como canal predeterminado si la variable está ausente. En Chrome compatible, DevTools → Application → WebMCP permite inspeccionar los esquemas y probar las llamadas. [Guía de DevTools](https://developer.chrome.com/docs/devtools/application/webmcp)

GitHub Actions ejecuta ambos niveles en PRs, contra el build de la revisión, con un job explícito para Chrome nativo. `WEBMCP_SITE_URL` permite apuntar al origen de un preview o a producción. El servidor local lee las rutas de negociación y los archivos estáticos que genera el adapter de Vercel. El CDN de un preview se puede comprobar una vez publicado alternando `Accept: text/markdown` y `Accept: text/html` sobre la misma URL canónica y comprobando estado, MIME, `Vary: Accept` y cuerpo.

## Evaluaciones con modelos

`browser` verifica selección, argumentos y secuencia de herramientas. `simulate` usa las mismas preguntas y evalúa las respuestas mediante [rúbricas](simulations.json). Ambos corren cinco repeticiones por defecto y requieren acceso al proveedor elegido. Ejecutalos al cambiar herramientas o antes de una publicación relevante.

```sh
export WEBMCP_MODEL='openai:gpt-5.4-mini'
export WEBMCP_JUDGE_MODEL='openai:gpt-5.4'
export WEBMCP_RUNS=5
npm run eval:webmcp:browser -- --open
npm run eval:webmcp:simulate -- --open
```

Configurá las credenciales en el entorno o en un archivo `.env` local ignorado por Git. Elegí un modelo con soporte de tool calling y, para el juez, salida estructurada. Los ejemplos de modelo son configurables.

| Proveedor | Prefijo del modelo | Variables de acceso                                                 |
| --------- | ------------------ | ------------------------------------------------------------------- |
| OpenAI    | `openai:`          | `OPENAI_API_KEY`, opcionalmente `OPENAI_BASE_URL`                   |
| Anthropic | `anthropic:`       | `ANTHROPIC_API_KEY`, opcionalmente `ANTHROPIC_BASE_URL`             |
| Gemini    | `google:`          | `GEMINI_API_KEY`, opcionalmente `GOOGLE_GENERATIVE_AI_BASE_URL`     |
| Ollama    | `ollama:`          | `OLLAMA_HOST` opcional, con la base de la API compatible con OpenAI |

Para Bifrost, usá la base que expone `/chat/completions` en tu instalación, por ejemplo `OPENAI_BASE_URL=https://bifrost.example/openai`. Cargá tu clave virtual como `OPENAI_API_KEY` y configurá el modelo que admite tu gateway, por ejemplo `WEBMCP_MODEL=openai:openai/gpt-5.4-mini`. El prefijo hasta los dos puntos selecciona el adaptador del CLI y el resto se envía como identificador a Bifrost. `WEBMCP_JUDGE_MODEL` acepta el mismo formato. El transporte predeterminado es Chat Completions. Para un gateway que expone Responses y un modelo que lo necesita, usá `WEBMCP_EVALS_OPENAI_API=responses`. [Integración OpenAI de Bifrost](https://docs.getbifrost.ai/integrations/openai-sdk/overview)

El runner agrupa los casos por idioma y abre la portada correspondiente. Para una ejecución acotada, usá `WEBMCP_LOCALE=es WEBMCP_RUNS=1 npm run eval:webmcp:browser -- --filter 'Familia de seis'`. Para validar la reserva con fechas futuras después de 2030, actualizá las fechas de ambas suites.

### Lectura de reportes

Los reportes HTML y JSON quedan en `.evals/browser` y `.evals/simulate`. Registrá revisión, fecha, navegador, proveedor, modelo, juez y repeticiones.

- **Selección de herramienta.** En `browser`, compará Expected Function con Actual Function. Dividí los pasos con nombre correcto por los pasos esperados, e informá aparte las llamadas adicionales. El porcentaje de éxito del CLI incluye argumentos y orden.
- **Argumentos.** Usá Argument Accuracy de los reportes de trayectoria y revisá los fallos en los campos. Contá cada repetición una vez para los agregados.
- **Respuesta fundamentada.** En `simulate`, registrá el porcentaje de casos aprobados y el porcentaje por rúbrica. Leé la respuesta, el juicio y la evidencia en los desacuerdos. El caso puede aprobar la trayectoria y fallar la respuesta.
- **Errores, latencia y tokens.** Usá Case / Tool Metrics y `caseMetricsSummary` en JSON. Registrá fallos del proveedor aparte de los errores de herramienta. Para comparar tiempos informá mediana por repetición y reportá tokens de entrada y salida cuando el proveedor los mida. El recuento de `simulate` cubre al agente. Las métricas que falten quedan sin medir.

[Documentación y formatos de WebMCP Evals](https://github.com/GoogleChromeLabs/webmcp-tools/tree/main/webmcp-evals)
