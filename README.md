# nicorosaless.github.io

Web personal y blog. React 18 + Vite 5, desplegada en GitHub Pages por
`.github/workflows/deploy-pages.yml` en cada push a `main`.

## Publicar un post en 3 pasos

1. **Escribe el post** en `content/posts/<slug>.md` con este frontmatter:

   ```markdown
   ---
   title: "Reproducing nanochat bit for bit"
   date: 2027-01-10
   description: "Una frase. Sale en Google, en LinkedIn y en el feed RSS."
   lang: en
   draft: false
   ---

   El texto, en Markdown.
   ```

   La URL será `/<slug>/` (el nombre del fichero, o `slug:` en el frontmatter).
   Una traducción va en `<slug>.es.md` o `<slug>.en.md` y comparte URL.

2. **Pon los ficheros** (imágenes, audio) en `public/posts-media/` y
   compruébalo en local:

   ```bash
   npm run dev     # http://localhost:5173/<slug>/, con borradores
   npm test        # renderiza la guía de estilo y los posts publicados
   npm run build   # falla si hay LaTeX roto, un fichero que falta o un post sin description
   ```

3. **Haz commit y push a `main`.** GitHub Actions construye y despliega en un
   par de minutos.

   ```bash
   git add content/posts public/posts-media
   git commit -m "post: <título>"
   git push
   ```

Mientras `draft: true`, el post solo se ve en `npm run dev`.

Si escribes en Obsidian, `npm run sync` copia la carpeta del vault a
`content/posts` y sus adjuntos a `public/posts-media`, y `npm run publish` hace
además el build, el commit y el push. Solo añade y sobrescribe: para borrar un
post, borra su fichero de `content/posts`.

## Qué se puede escribir

[`content/posts/guia-de-estilo.md`](content/posts/guia-de-estilo.md) tiene un
ejemplo de cada cosa. Resumen:

| Qué | Sintaxis |
|---|---|
| Fórmula en línea | `$\mathrm{RTF} = t_s / t_a$` |
| Fórmula en bloque | `$$ … $$` en su propio párrafo |
| Audio | `![[clip.mp3\|Xerra v4s]]` o `![Xerra v4s](clip.mp3)`, uno por línea |
| Nota al pie | `texto[^1]` y, en cualquier sitio, `[^1]: fuente` |
| Gráfica | bloque ` ```chart ` con YAML: `line`, `bar`, `hbar`, `scatter` |
| Diapositivas | bloque ` ```slides ` con YAML: `src` (carpeta bajo `public/`, con su `index.html`), `title`, `ratio` |
| Código | bloque con lenguaje; `title="f.py"`, `{2-3}`, `// [!code ++]` |
| Callout | `> [!note] Título` |
| Enlace a otro post | `[[slug\|texto]]` |
| Imagen de previsualización | `image: figura.png` en el frontmatter (de `public/posts-media/`) |
| Enlaces del post | `github:` y `huggingface:` en el frontmatter (ver abajo) |

### Enlaces e índice

Bajo el título, el post lleva como mucho dos enlaces con icono: su repo y su
página de Hugging Face (modelo, dataset o Space). Van en el frontmatter:

```yaml
github: "https://github.com/nicorosaless/halo/tree/scout-ft-hf"
huggingface: "https://huggingface.co/collections/nicorosales/halo-scout"
```

Todo post publicado lleva `github:`. El resto de enlaces (otros modelos,
datos, issues, documentación) van en el texto, en la frase que los usa.

El índice sale solo: con dos o más `##`, el post empieza con la lista de sus
secciones y, en pantallas anchas, una barra de rayas a la izquierda (una por
`##` y `###`) marca la sección que se está leyendo y despliega los títulos al
pasar el ratón.

## Cómo funciona

- `scripts/blog/render.js` pasa el Markdown a HTML en el build: markdown-it,
  Shiki, KaTeX (HTML + MathML), notas al pie, callouts y embeds de Obsidian.
  En el navegador no se carga nada de eso, solo el CSS.
- `scripts/blog/vite-plugin-blog.js` expone los posts como `virtual:blog` y
  escribe un HTML por página y post, con `<title>`, `description`, canonical y
  OpenGraph, además de `feed.xml`, `sitemap.xml` y `robots.txt`.
- `scripts/prerender.mjs` renderiza cada página con React en el servidor y mete
  el resultado en su HTML, así que buscadores y previsualizaciones ven el texto
  sin ejecutar JavaScript.
- Las páginas que no son posts (`/`, `/projects/`, `/blog/`) se declaran en
  `scripts/blog/site.js`.
- Los proyectos y modelos de la portada están en `src/data/profile.js`. Regla:
  un proyecto solo aparece como publicado si tiene un repo público en GitHub, y
  un modelo solo lleva enlaces cuando existen.

`BLOG_DRAFTS=1 npm run build` construye también los borradores, para
comprobar uno de punta a punta. Ese build no se despliega.
