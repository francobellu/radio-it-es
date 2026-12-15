# OndaMed · Radio Italia y España (PWA)

Aplicación web progresiva (PWA) optimizada para móvil para escuchar en directo emisoras de radio de **Italia** y **España**.

## Funcionalidades

- **Catálogo en directo** conectado a Radio Browser API (con fallback entre servidores) + selección de **emisoras destacadas** de Italia (RTL 102.5, Radio Deejay, RAI Radio 1 y 2, RDS, Radio 105, Virgin Radio, Radio Monte Carlo) y España (RNE, Radio 3, Cadena SER, LOS40, COPE, Rock FM, Cadena 100, Cadena Dial).
- **Búsqueda y filtros** por país (Explorar, Italia, España) y género musical.
- **Reproductor móvil completo**:
  - Soporte para streams MP3, AAC y **HLS (`.m3u8`)** mediante `hls.js` y soporte nativo en iOS Safari.
  - **Media Session API**: controles de reproducción desde la pantalla de bloqueo, auriculares y Bluetooth del coche.
  - **Temporizador de apagado** (15, 30, 45 y 60 minutos).
- **Favoritos e historial reciente** guardados en el dispositivo (`localStorage`).
- **Instalable como PWA** (`manifest.webmanifest`, iconos iOS/Android y Service Worker).

## Cómo ejecutarla

```bash
npm install
npm run dev
```

Para probarla en tu móvil en la misma red Wi-Fi, abre la dirección `Network` que muestra Vite (por ejemplo `http://192.168.x.x:5173`).

> **Nota sobre instalación PWA en móvil:** Para que Android e iOS permitan instalar la app y activar el Service Worker, despliega la carpeta `dist/` en un hosting HTTPS gratuito como **Vercel**, **Netlify** o **Cloudflare Pages** (`npm run build`).
