---
icon: lucide/code
---

# Insertar Melorafy en una web

Abre tu instancia pública, pulsa **Estilos** y elige el diseño. Copia el **Enlace del embed** y pégalo en el atributo `src` de un `iframe` en tu HTML. Este ejemplo muestra la demo con el estilo Vinilo compacto.

```html
<iframe
  title="La canción que estoy escuchando"
  src="https://tu-url/embed?style=vinyl-compact"
  width="100%" height="220" style="border: 0">
</iframe>
```

## Mostrar solo las letras

Copia el **Enlace del embed de letras** de tu instancia y úsalo del mismo modo. El panel tiene fondo transparente y puede funcionar por sí solo.

```html
<iframe
  title="Letra de la canción actual"
  src="https://tu-url/lyrics-embed"
  width="100%" height="320" style="border: 0">
</iframe>
```

## Sincronizar ambos paneles

Si tu web controla ambos marcos, puede reenviar la pista del reproductor al panel de letras. Guarda el último paquete para que un panel abierto más tarde reciba también la canción actual.

| Mensaje | Quién lo envía | Qué hace tu web |
| --- | --- | --- |
| `now-playing:state` | Reproductor | Lee `playing` para saber si hay reproducción. |
| `now-playing:track` | Reproductor | Guarda `track` y reenvíalo al panel de letras como `{ type: "lyrics:track", track }`. Reenvía también `null` al detenerse. |
| `lyrics:ready` | Panel de letras | Si ya recibiste un paquete, vuelve a enviarlo al panel. |

Al recibir un mensaje, comprueba que `event.origin` coincide con el origen de tu instancia y que `event.source` es el marco esperado. Al reenviarlo con `postMessage`, indica ese origen como destino.

Si solo necesitas los datos, consulta `GET /api/current-lyrics` en tu instancia. Cuando hay letra, `lyrics` contiene líneas con `timeMs` y `text`.
