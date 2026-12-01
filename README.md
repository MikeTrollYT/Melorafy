<p align="center">
  <img src="./public/img/logo.svg" alt="Melorafy" width="150">
</p>

<h1 align="center">Melorafy</h1>

<p align="center">
  Un reproductor minimalista para mostrar qué estás escuchando ahora mismo.
</p>

**Demo:** [melorafy.vercel.app](https://melorafy.vercel.app)

## Documentación

Consulta la [guía de Melorafy](https://miketrollyt.github.io/Melorafy). Para verla con su navegación e iconos, instala Zensical con `python -m pip install zensical` y ejecuta `zensical serve` desde la raíz del proyecto. Abre la dirección que indique la terminal.

## Qué hace

- Muestra la canción que suena en este momento (título, artista y carátula).
- Se actualiza solo, sin recargar la página.
- Incluye estilos Cuaderno, Clásico y Terminal ASCII, también en formato compacto para embeds.
- El embed del reproductor informa al sitio contenedor del estado y la pista actual mediante `postMessage` (`now-playing:state` y `now-playing:track`).
- Muestra letras sincronizadas en un panel lateral y ofrece un embed transparente en `/lyrics-embed`.
- En `/api/current-lyrics` permite consultar la letra de la canción actual.
- Comparte las consultas de reproducción entre las vistas y avisa cuando falla la conexión.
- Puede obtener la reproducción desde Lanyard o Last.fm. Si configuras ambos, Lanyard tiene prioridad y Last.fm queda como respaldo.

## Tecnologías

- [Next.js](https://nextjs.org/)
- [Lanyard API](https://api.lanyard.rest/)
- [Last.fm API](https://www.last.fm/api)
- [LRCLIB](https://lrclib.net/) para letras sincronizadas
- [Vercel](https://vercel.com/) para el despliegue

## Requisitos

- Node.js 20.9 o superior
- Elige una fuente de reproducción:
  - **Lanyard:** una cuenta de Discord, unirse al [servidor de Lanyard](https://discord.com/invite/lanyard) y mantener Discord abierto mientras se use la integración.
  - **Last.fm:** una cuenta de Last.fm con Spotify conectado (Ajustes > Aplicaciones) y una [API key de Last.fm](https://www.last.fm/api/account/create).

## Instalación en local

1. Clona el repositorio:

   ```bash
   git clone https://github.com/miketrollyt/melorafy.git
   cd melorafy
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Copia el archivo de ejemplo y configura Lanyard, Last.fm o ambos:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   # Opción 1: Lanyard
   LANYARD_USER_ID=tu_id_de_discord

   # Opción 2: Last.fm
   LASTFM_API_KEY=tu_api_key
   LASTFM_USER=tu_usuario_de_lastfm
   ```

   `LANYARD_USER_ID` es tu ID de Discord. Para que Lanyard pueda consultar tu estado de Spotify, debes estar en el [servidor de Lanyard](https://discord.com/invite/lanyard) y mantener Discord abierto. Si configuras también Last.fm, se usa como respaldo cuando Lanyard falla o no detecta que estás escuchando Spotify. Si configuras solo una fuente, se usa esa.

4. Arranca el servidor de desarrollo:

   ```bash
   npm run dev
   ```

5. Abre [http://localhost:3000](http://localhost:3000).

En la página principal puedes copiar el enlace del reproductor o el del embed de letras. Para insertarlo en una web, usa la URL de letras como `src` de un `iframe`.

Para sincronizar ambos embeds, el reproductor obtiene la letra al detectar una pista nueva y solo entonces actualiza su vista y envía `now-playing:track` con la canción, las líneas de letra y el progreso. El portfolio debe guardar ese paquete y reenviarlo al iframe de letras como `lyrics:track`. El embed de letras avisa al cargar con `lyrics:ready` para que el portfolio le envíe el último paquete, incluso si se abre después. `now-playing:state` se mantiene para indicar si hay reproducción. En modo sincronizado, letras solo pinta el paquete recibido y no consulta reproducción ni letras por su cuenta; si no recibe mensajes del portfolio, conserva el modo autónomo.

## Scripts disponibles

| Comando         | Qué hace                                  |
| --------------- | ----------------------------------------- |
| `npm run dev`   | Servidor de desarrollo en localhost:3000  |
| `npm run build` | Genera la versión de producción           |
| `npm run start` | Arranca la versión de producción          |
| `npm run lint`  | Revisa el código con ESLint               |

## Variables de entorno

| Variable         | Descripción                        |
| ---------------- | ---------------------------------- |
| `LANYARD_USER_ID` | ID de Discord. Requiere estar en el servidor de Lanyard y mantener Discord abierto. |
| `LASTFM_API_KEY` | API key de Last.fm. Necesaria si eliges Last.fm o quieres usarlo como respaldo. |
| `LASTFM_USER`    | Nombre de usuario de Last.fm. Necesario junto con `LASTFM_API_KEY`. |

## Despliegue en Vercel

1. Sube el proyecto a GitHub.
2. Impórtalo en [vercel.com/new](https://vercel.com/new).
3. En **Settings > Environment Variables** añade las variables de Lanyard, Last.fm o ambas. Lanyard requiere que estés en su servidor de Discord y mantengas Discord abierto; si configuras ambos, Last.fm será el respaldo de Lanyard.
4. Despliega. Cada `git push` a la rama principal se desplegará automáticamente.

## Licencia

MIT