# Arquitectura de Piano Return Studio

## Visión general

Piano Return Studio es una aplicación web local de práctica pianística. El frontend React y TypeScript sirve la experiencia de curso en Vite; un servidor Node proporciona el puente MIDI por WebSocket y un proxy opcional para el profesor LLM. La aplicación prioriza el funcionamiento local: la evaluación y el profesor heurístico no necesitan conexión externa ni clave.

## Frontend

- `src/core/midi`: administra entradas MIDI, eventos de nota y pedal, conexión Web MIDI y recepción mediante el puente WebSocket; ofrece también la entrada virtual.
- `src/core/evaluator`: analiza la interpretación frente al material esperado, incluyendo precisión de notas, ritmo, velocidad y claridad del sustain.
- `src/core/audio`: motor de audio para reproducir notas y apoyar la práctica.
- `src/core/teacher`: diagnóstico, seguimiento de dominio y recomendaciones de práctica; puede consultar el proveedor LLM opcional.
- `src/curriculum`: currículo, generación de partituras MusicXML e importación de MusicXML y MIDI.
- `src/components`: interfaz React, con visor de partitura, controles de práctica, teclado virtual, currículo y panel del profesor.

## Backend

- `server/app.ts`: configura la aplicación y las rutas HTTP, incluidas las del profesor.
- `server/midiBridge.ts`: comunica por WebSocket los eventos MIDI del teclado conectado al PC con los clientes, en `/ws/midi`.
- `server/llmClient.ts`: integra los proveedores Gemini, Claude, OpenAI u Ollama usando la configuración local. Si el servicio opcional no está configurado, el motor heurístico sigue disponible.

El servidor de desarrollo se ejecuta en `:3001`; Vite sirve el frontend en `:5173` y escucha en la LAN mediante `--host`. Consulta el [README](../README.md) para el arranque y las opciones de conexión con iPad.

## Flujo de datos de una práctica

1. Al pulsar una tecla, el origen MIDI (teclado físico o virtual) entrega nota, velocidad y estado; el pedal transmite sustain mediante CC64. En Safari de iPad, el puente Wi-Fi reenvía eventos del teclado conectado al PC por `/ws/midi`.
2. El gestor MIDI normaliza y enruta esos eventos hacia la sesión de práctica.
3. `PerformanceEvaluator` compara la interpretación con las notas y el ritmo esperados, y calcula aciertos, errores, desviación temporal, balance de velocidad y uso del pedal.
4. El motor del profesor usa esa evaluación para ofrecer un diagnóstico y consejos concretos por pieza o compás. El motor heurístico funciona localmente; el proxy LLM es opcional.
5. El estado de dominio y el progreso del currículo orientan la progresión adaptativa: se refuerzan las habilidades débiles y se proponen ejercicios o material siguiente acorde con el avance.
