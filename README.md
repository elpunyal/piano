# Piano Return Studio

Piano Return Studio es un curso interactivo para pianistas de nivel intermedio que llevan tiempo sin tocar y quieren recuperar su soltura y superar el nivel que tenían. Incluye partituras, práctica guiada, seguimiento del progreso y un profesor que diagnostica dificultades. Puedes usarlo con teclado MIDI o sin instrumento.

## Arrancarlo en 1 minuto

Necesitas Node.js y npm. Desde la carpeta del proyecto:

```bash
npm install
npm run dev
```

Se inician el frontend Vite en el puerto `5173` y el servidor Node en `3001`. Vite escucha en la red local (`--host`), para que otros dispositivos de tu Wi-Fi puedan abrir la aplicación. En el ordenador, visita `http://localhost:5173`.

Para usar la dirección desde otro dispositivo, averigua la IP local del ordenador y sustituye `<IP-de-tu-PC>` en `http://<IP-de-tu-PC>:5173`. Ambos dispositivos deben estar en la misma red.

## Cómo usarlo en tu iPad

### Opción A — Cable directo al iPad (USB-C o adaptador Lightning)

Conecta el teclado MIDI al iPad mediante USB-C o un adaptador Lightning compatible. Safari en iPadOS no admite Web MIDI de forma nativa. Para disponer de MIDI completo, abre `http://<IP-de-tu-PC>:5173` en la app **Web MIDI Browser** (App Store), con el iPad y el PC en la misma red. La app admite notas, fuerza (velocity) y pedal sustain (CC64).

### Opción B — Sin cables al iPad (Safari por Wi-Fi)

Conecta el teclado al PC y ejecuta `npm run dev`. En Safari del iPad abre `http://<IP-de-tu-PC>:5173` y pulsa **Puente Wi-Fi**. El iPad recibe los eventos del teclado a través de `/ws/midi`; el teclado permanece conectado al PC.

### Opción C — Sin teclado

Usa el teclado táctil que aparece en pantalla y el botón de pedal sustain. No hace falta conectar ningún instrumento.

## Profesor IA opcional

El motor heurístico local ya ofrece diagnóstico y orientación sin internet ni clave de API. Si quieres habilitar respuestas de un proveedor LLM, crea un `.env` local en la raíz (está excluido de Git) y configura `LLM_PROVIDER` con `gemini`, `claude`, `openai` u `ollama`, además de las variables que correspondan:

```dotenv
LLM_PROVIDER=gemini
GEMINI_API_KEY=tu_clave
ANTHROPIC_API_KEY=tu_clave
OPENAI_API_KEY=tu_clave
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=nombre-del-modelo
```

No compartas ni comitees el archivo `.env`. Configura únicamente las credenciales del proveedor elegido; para Ollama usa la URL y el modelo de tu instalación local.

## Importar canciones

Desde la aplicación puedes importar partituras MusicXML (`.musicxml` o `.xml`) y archivos MIDI (`.mid`). Así puedes practicar piezas propias, incluidas partituras de MuseScore o IMSLP, siempre que tengas derecho a usar los archivos.

## Scripts disponibles

- `npm run dev`: inicia el frontend y el servidor de desarrollo.
- `npm test`: ejecuta las pruebas automatizadas.
- `npm run typecheck`: comprueba los tipos de TypeScript.
- `npm run build`: genera la compilación de producción.
