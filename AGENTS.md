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
2. **Título**, con una línea fina debajo.
3. **Resumen**: la `description` del frontmatter, en tiras grises.
4. **GitHub y Hugging Face**, como botones con su icono, desde el frontmatter:
   - `github:` es obligatorio: el repo del trabajo.
   - `huggingface:` es opcional y apunta a los **pesos o datos**, nunca a una
     demo. Si hay varios modelos o datasets, crea una Collection de Hugging
     Face que los agrupe (con el Space dentro) y enlaza la Collection.
     Ejemplo: `https://huggingface.co/collections/nicorosales/halo-scout`.
5. **Índice**, solo en pantallas estrechas y generado a partir de los `##`: una
   lista plana de títulos, sin la palabra «Contents», sin números y sin caja.
   Sale con dos o más `##`, así que un post largo se escribe en secciones `##`
   (y `###` dentro).
6. **El texto.** Todo a la vista: nada de `<details>` ni partes opcionales. Las
   mates van en el texto, explicadas, con un ejemplo hecho con números del post.
7. **Botones finales**, en lugar del pie de la web: lo que se puede probar
   (`main: true`), GitHub, Hugging Face y los demás de `links:`. Debajo, el
   enlace «← Back to blog».

En pantallas de 1100 px o más, el índice es una barra de rayas a la izquierda
(una por `##` y `###`). Al pasar el ratón descubre los títulos junto a sus
rayas, sin cabecera ni recuadro; solo la sección actual lleva un bloque gris.

## Enlaces

- Arriba solo van GitHub y Hugging Face. No añadas bloques ni tablas de
  enlaces, ni otras plataformas en la cabecera.
- Al final van esos dos y los de `links:`: la demo, los resultados completos,
  cómo reproducirlo. Un «Soon» solo si de verdad va a salir.
- El resto (otros modelos, datasets, issues) va **dentro del texto**, en la
  frase que lo usa. Ejemplo: «You can [replay the searches on Hugging Face](…)».
- Nada de líneas sueltas de enlaces en el texto («Code on GitHub», «Full
  results · Reproduce»): eso son los botones finales.
- No enlaces otro post con una frase que no tiene que ver con el tema del que
  estás leyendo.

## Diseño

Minimalista. Ante la duda, quita: sin títulos de sección para los bloques de
navegación, sin numeración. Los proyectos de la portada no se ordenan por los
intereses del momento.

La referencia es <https://spacexsi.com/news/grok-4-7>. Los tokens están al
principio de `src/styles.css`; no escribas colores sueltos.

- **Esquinas rectas y paneles planos**, sin bordes ni sombras. Cada caja y cada
  sección se abre con una línea muy sutil y una marca corta de color.
- **Negro puro** en oscuro, **crema** en claro. El modo claro tiene que leerse
  igual de bien: todo texto, contraste de 4,5 o más.
- **Turquesa** para el protagonista. **Amarillo ácido** solo para lo que sale
  mal (el ataque, un aviso). Ni naranja ni salmón.
- **La mono es solo para código.** Etiquetas, fechas, ejes y números van en la
  letra principal, sin mayúsculas forzadas.
- **Jerarquía clara en las figuras:** título a 20 px, debajo qué se mide, y las
  etiquetas de dentro pequeñas. La métrica se entiende sin leer el pie.
- **Arquitecturas con ` ```diagram `**, no con HTML a mano ni imágenes. Sin
  curvas ni adornos.
