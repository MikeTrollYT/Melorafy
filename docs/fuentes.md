---
icon: lucide/radio
---

# Conectar una cuenta

Elige cómo sabrá Melorafy qué canción estás escuchando. Guarda los valores en `.env.local` para trabajar en tu equipo o en las variables de entorno de tu despliegue.

## Discord con Lanyard

1. Vincula Spotify desde **Conexiones** en los ajustes de Discord y activa la opción de mostrar Spotify como estado.
2. Únete al [servidor de Lanyard](https://discord.com/invite/lanyard). Mantén Discord abierto mientras escuchas música.
3. En los ajustes avanzados de Discord, activa el **modo desarrollador**. Abre el menú de tu perfil y copia tu ID de usuario.
4. Guarda el identificador numérico como valor de esta variable.

```dotenv
LANYARD_USER_ID=tu_id_de_discord
```

## Last.fm

1. En [las aplicaciones de Last.fm](https://www.last.fm/settings/applications), conecta Spotify para que Last.fm registre tus escuchas.
2. Reproduce una canción y comprueba que aparece como escucha actual en tu perfil.
3. [Crea una clave de API](https://www.last.fm/api/account/create) y guarda estos dos valores. Usa el nombre de usuario de ese perfil.

```dotenv
LASTFM_API_KEY=tu_clave_de_api
LASTFM_USER=tu_usuario_de_lastfm
```

Si configuras las dos fuentes, Melorafy consulta primero Lanyard y recurre a Last.fm cuando Lanyard falla o no detecta una canción. Mantén la clave de API en el servidor.
