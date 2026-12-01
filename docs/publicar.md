---
icon: lucide/cloud-upload
---

# Publicar en Vercel

Para que otras personas vean tu música, necesitas una dirección pública para tu instancia de Melorafy.

1. Guarda una copia del proyecto en tu cuenta de GitHub. Puedes usar **Fork** desde el [repositorio de Melorafy](https://github.com/miketrollyt/melorafy).
2. Abre [Nuevo proyecto en Vercel](https://vercel.com/new), importa ese repositorio y selecciona **Next.js** si te pide el framework.
3. En **Environment Variables**, añade las variables de [tu fuente de reproducción](fuentes.md) con los mismos nombres y valores que usarías en local.
4. Pulsa **Deploy**. Cuando termine, abre la URL que te asigna Vercel y reproduce una canción para comprobar que aparece.

Copia los enlaces del reproductor desde esa página pública para [insertarlos en tu web](integracion.md). Si después cambias las variables en Vercel, vuelve a desplegar para aplicar los valores nuevos.
