---
title: "Guía de estilo del blog"
date: 2026-11-09
description: "Todo lo que se puede escribir en un post: código, fórmulas, audio, notas al pie, gráficas, callouts e imágenes."
lang: es
draft: true
---

Este post es `draft: true`: solo se ve en `npm run dev`, nunca en producción. Úsalo como chuleta y como prueba del pipeline (`npm test` lo renderiza entero). Puedes enlazar otros posts con wikilinks, como [[maps|el post de MAPS]], ==resaltar texto== y dejar %%comentarios que no se publican%%.

## Fórmulas

KaTeX, con la misma sintaxis que Obsidian. En línea: el factor de tiempo real es $\mathrm{RTF} = t_{\text{gen}} / t_{\text{audio}}$ y la recompensa vale $r = 0{,}6\,h + 0{,}4\,s$. Un `$` suelto, como en «cuesta 5 $», no abre una fórmula.

En bloque:

$$
\text{pass}^k = \frac{\binom{c}{k}}{\binom{n}{k}}
\qquad
\text{MFU} = \frac{\text{FLOPs por token} \times \text{tok/s}}{\text{pico}}
$$

Las tildes dentro de `\text{}` funcionan: $t_{\text{máx}} = \text{tamaño} / \text{señal}$. Una fórmula mal escrita rompe el build con el error de KaTeX, así que nunca se publica a medias.

## Código

Bloque con título y líneas resaltadas (`{2-3}` tras el título):

```python title="train.py" {2-3}
def train(model, loader, opt):
    for x, y in loader:
        loss = model(x).cross_entropy(y)
        opt.zero_grad()
        loss.backward()
        opt.step()
```

Diffs y resaltado con comentarios mágicos:

```ts
export function score(a: number, b: number) {
  return a + b // [!code --]
  return Math.hypot(a, b) // [!code ++]
}

const cache = new Map<string, number>() // [!code highlight]
```

## Audio

Un reproductor por línea. Sirve el embed de Obsidian con etiqueta tras la barra, o la sintaxis de imagen de Markdown con un fichero de audio:

![[tono-440.mp3|Sistema A · la 440 Hz]]
![Sistema B · mi 660 Hz](tono-660.mp3)

Los ficheros van en `public/posts-media/`. Si falta uno, el build falla.

## Diapositivas

Un deck que vive en `public/` (una carpeta con su `index.html`) se incrusta con un bloque `slides`. Lleva un botón de pantalla completa y un enlace para abrirlo aparte. `ratio` es opcional (16/9 por defecto). Si la carpeta no existe, el build falla.

```slides
src: /maps/slides/
title: Diapositivas de MAPS
```

## Notas al pie

Cada cifra lleva su fuente[^fuente]. Las notas se numeran solas y se juntan al final del post[^dos].

[^fuente]: Por ejemplo, el commit, el fichero o el job de donde sale el número.
[^dos]: Una nota puede llevar `código` y [enlaces](https://github.com/nicorosaless).

## Gráficas

Una gráfica es un bloque `chart` con YAML. Colores, tipografía y modo claro/oscuro salen del sistema de diseño de la web.

Líneas con barras de error (`error` admite un número para ±, o `[lo, hi]`):

```chart
type: line
title: Pérdida de validación
x: [1, 2, 3, 4, 5, 6, 7, 8]
series:
  - name: baseline
    data: [2.31, 1.92, 1.71, 1.60, 1.55, 1.52, 1.51, 1.50]
    error: [0.05, 0.04, 0.04, 0.03, 0.03, 0.03, 0.02, 0.02]
  - name: con warmup
    data: [2.20, 1.70, 1.48, 1.37, 1.31, 1.28, 1.26, 1.25]
x_label: época
y_label: loss
```

Barras verticales:

```chart
type: bar
title: Tokens por segundo
x: [A100, H100, B200]
series:
  - name: fp16
    data: [1450, 3100, 5200]
  - name: fp8
    data: [null, 4800, 8900]
caption: Batch 32, secuencia 2k. Datos de ejemplo.
```

Barras horizontales con intervalo, línea de referencia y valores impresos:

```chart
type: hbar
title: Acierto por pares frente a la escucha humana
x: [Juez A, Juez B, Juez C, Control]
data: [0.42, 0.47, 0.51, 0.61]
error: [[0.32, 0.52], [0.37, 0.57], [0.41, 0.61], [0.51, 0.70]]
ref_line: { value: 0.5, label: azar }
x_min: 0
x_max: 1
show_values: true
caption: Datos de ejemplo.
```

Escala logarítmica (`x_log` en `hbar` y `scatter`, `y_log` en `line`, `bar` y `scatter`):

```chart
type: hbar
title: Factor de tiempo real con 1 hilo (menos es mejor)
x: [Modelo pequeño, Modelo mediano, Modelo grande, Modelo en fp32]
data: [0.076, 0.24, 0.59, 2.7]
x_log: true
ref_line: { value: 1, label: tiempo real }
show_values: true
caption: Datos de ejemplo.
```

Dispersión con etiquetas por punto, una serie unida por líneas y ejes log:

```chart
type: scatter
title: Rendimiento frente a intensidad aritmética
x_log: true
y_log: true
series:
  - name: kernels
    data: [[0.5, 120, "norm"], [8, 650, "attn"], [200, 900, "matmul"]]
  - name: techo
    line: true
    data: [[0.1, 33], [30, 989], [1000, 989]]
x_label: FLOP/byte
y_label: TFLOP/s
caption: Datos de ejemplo.
```

## Callouts

> [!note] Nota
> Los callouts de Obsidian funcionan tal cual.

> [!warning]
> Y el tipo `warning` usa el naranja.

## Imágenes

Pon la imagen en `public/posts-media/` y enlázala por nombre (`![[captura.png]]` o `![texto](captura.png)`). Con `npm run sync`, las imágenes pegadas en Obsidian se copian solas.

| modelo | params | MMLU |
| --- | ---: | ---: |
| small | 125M | 31.2 |
| base | 1.3B | 48.9 |
