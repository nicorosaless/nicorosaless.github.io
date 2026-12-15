# Reglas del repo

Web personal y blog de Nico (React + Vite, GitHub Pages). Cómo publicar y qué
sintaxis admite un post: [README.md](README.md). Aquí está lo que Nico ha
decidido sobre la forma de los posts; respétalo al escribir o tocar uno.

## Comprobar y publicar

- `npm test` y `npm run build` antes de dar nada por hecho. El build falla con
  LaTeX roto, un fichero que falta o un enlace de cabecera mal puesto.
- Mira el post en el navegador a 1440 px y a 390 px, en claro y en oscuro.
- Un push a `main` despliega la web. Solo con permiso de Nico.

## Estructura de un post

De arriba abajo, y nada más:

1. **Fecha.** Sin tiempo de lectura ni otros metadatos.
2. **Título.**
3. **GitHub y Hugging Face**, con su icono, desde el frontmatter:
   - `github:` es obligatorio: el repo del trabajo.
   - `huggingface:` es opcional y apunta a los **pesos o datos**, nunca a una
     demo. Si hay varios modelos o datasets, crea una Collection de Hugging
     Face que los agrupe (con el Space dentro) y enlaza la Collection.
     Ejemplo: `https://huggingface.co/collections/nicorosales/halo-scout`.
4. **Índice**, generado solo a partir de los `##`: una lista plana de títulos,
   sin la palabra «Contents», sin números y sin caja. Sale con dos o más `##`,
   así que un post largo se escribe en secciones `##` (y `###` dentro).
5. **El texto.**

En pantallas anchas, una barra de rayas a la izquierda (una por `##` y `###`)
marca la sección que se lee y despliega los títulos al pasar el ratón. Es
automática; no hay que hacer nada en el post.

## Enlaces

- Arriba solo van GitHub y Hugging Face. No añadas bloques ni tablas de
  enlaces, ni otras plataformas en la cabecera.
- El resto (demos y Spaces, otros modelos, datasets, issues, informes,
  instrucciones para reproducir) va **dentro del texto**, en la frase que lo
  usa. Ejemplo: «You can [replay the searches on Hugging Face](…)».
- Nada de líneas sueltas de enlaces que repiten la cabecera («Code on
  GitHub» al final).
- No enlaces otro post con una frase que no tiene que ver con el tema del que
  estás leyendo.

## Diseño

Minimalista. Ante la duda, quita: sin títulos de sección para los bloques de
navegación, sin cajas de color, sin numeración. Los proyectos de la portada no
se ordenan por los intereses del momento.
