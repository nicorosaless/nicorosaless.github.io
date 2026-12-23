---
title: "Diuclar: un agente de voz para el 012"
date: 2026-12-12
description: "Lo que construimos en el Aina Hack 2026: un agente que atiende el teléfono en catalán con Salamandra, y cómo medimos si funciona."
lang: es
github: "https://github.com/nicorosaless/diuclar"
draft: false
---

El [Aina Hack 2026](https://eurecat.org/calendari/aina-hack-2026/) se celebró en Barcelona el 11 y el 12 de diciembre: 24 horas para construir algo con los modelos en catalán del Projecte Aina. Elegimos el reto de preguntar datos públicos en lenguaje natural, y lo llevamos al teléfono. El 012, el teléfono de información de la Generalitat, atendió 2,32 millones de llamadas en 2025 con unos 350 agentes, y de noche y en festivos no contesta nadie.

Diuclar descuelga, entiende la pregunta y responde en catalán con lo que dice la ficha oficial del trámite. Si la persona lo pide, pasa la llamada a un operador, que recibe la conversación ya transcrita. Por dentro escucha con Whisper, decide con [Salamandra 7B FC](https://huggingface.co/BSC-LT/salamandra-7b-fc-2607) y consulta los datos abiertos de la Generalitat a través de un MCP con nueve herramientas.

Para saber si funcionaba escribimos 76 llamadas de prueba con un ciudadano simulado. Una llamada aprueba solo si el modelo abre la ficha correcta, dice los pasos clave, no se inventa ninguna cifra y confirma antes de enviar nada. Salamandra aprobó el 33 % de las llamadas de prueba.

Para el entrenamiento, de las 720 llamadas simuladas que atendieron Qwen y Mistral nos quedamos con las 380 que superaron las pruebas. Entrenar un adaptador LoRA con esos ejemplos nos llevó **22 minutos en una sola [NVIDIA H100](https://www.nvidia.com/en-us/data-center/h100/)**. Con el adaptador, Salamandra aprobó el 67 % de las llamadas de prueba.

Las diapositivas llevan dos vídeos, los dos en catalán. En la portada, pulsa reproducir en el [vídeo de presentación](/diuclar/slides/#2) (1:12) o en las [llamadas de demostración](/diuclar/slides/#9) (2:12). El resto se pasa con las flechas de la esquina o las del teclado.

```slides
src: /diuclar/slides/
title: Diapositivas de Diuclar (en catalán)
```

Lo hicimos Hugo Juanola, Alex Latorre, Robert Ostrozhinskiy y yo.
