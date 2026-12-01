---
icon: lucide/life-buoy
---

# Resolver problemas

## Aparece la música de otra persona

Comprueba la dirección del reproductor. Si copiaste el enlace de la demo, verás las canciones que escucha el desarrollador de Melorafy. Abre tu propio despliegue y vuelve a copiar **Enlace del embed** desde allí.

## La canción no aparece

1. Reproduce una canción y comprueba que aparece en tu estado de Discord o como escucha actual en Last.fm.
2. Si usas Lanyard, comprueba que Discord sigue abierto, que perteneces al servidor de Lanyard y que copiaste tu ID numérico. Con Last.fm, revisa el nombre del perfil y la clave.
3. Si cambiaste algún valor, reinicia el servidor local o vuelve a desplegar en Vercel. [Revisar la configuración](fuentes.md)

## Hay canción, pero faltan las letras

Prueba otra canción. Melorafy necesita una letra con marcas de tiempo en LRCLIB para resaltar cada verso. Puedes comprobar qué devuelve tu instancia abriendo `/api/current-lyrics` en el mismo dominio.

## El enlace solo funciona en mi ordenador

Una dirección con `localhost` apunta al equipo de quien la abre. [Publica Melorafy](publicar.md) y copia el enlace desde ese despliegue.
