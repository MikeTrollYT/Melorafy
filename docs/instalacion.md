---
icon: lucide/download
---

# Instalar Melorafy

Necesitas Git, Node.js 20.9 o posterior y una cuenta que pueda comunicar qué canción estás escuchando. Si solo quieres probar los estilos, puedes abrir la [demo](https://melorafy.vercel.app).

## 1. Descargar el proyecto

Abre una terminal y ejecuta estos comandos.

```sh
git clone https://github.com/miketrollyt/melorafy.git
cd melorafy
npm ci
```

## 2. Conectar tu música

En la carpeta `melorafy`, duplica `.env.example` y llama a la copia `.env.local`. Ábrela con un editor, deja solo las variables de la fuente elegida y sustituye los valores de ejemplo por los tuyos. [Configurar Discord o Last.fm](fuentes.md)

## 3. Ver tu primera canción

```sh
npm run dev
```

Pon una canción en Spotify y abre la dirección local que indique la terminal, normalmente [localhost:3000](http://localhost:3000). Deberías ver su título y artista. Si cambias `.env.local`, detén el servidor con **Ctrl+C** y vuelve a arrancarlo.

Cuando quieras compartir el reproductor fuera de tu equipo, [publica tu instancia](publicar.md).
