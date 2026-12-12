---
title: "Diuclar: un agente de voz para el 012"
date: 2026-12-12
description: "Lo que construimos en el Aina Hack 2026: un agente que atiende el teléfono en catalán con Salamandra, y cómo medimos si funciona."
lang: es
draft: false
---

El Aina Hack 2026 se celebró en Barcelona el 11 y el 12 de diciembre: 24 horas para construir algo con los modelos en catalán del Projecte Aina. Elegimos el reto de preguntar datos públicos en lenguaje natural, y lo llevamos al teléfono. El 012, el teléfono de información de la Generalitat, atendió 2,32 millones de llamadas en 2025 con unos 350 agentes, y de noche y en festivos no contesta nadie.

Diuclar descuelga, entiende la pregunta y responde en catalán con lo que dice la ficha oficial del trámite. Si la persona lo pide, pasa la llamada a un operador, que recibe la conversación ya transcrita. Por dentro escucha con Whisper, decide con Salamandra 7B y consulta los datos abiertos de la Generalitat a través de un MCP con nueve herramientas.

Para saber si funcionaba escribimos 76 llamadas de prueba con un ciudadano simulado. Una llamada aprueba solo si el modelo abre la ficha correcta, dice los pasos clave, no se inventa ninguna cifra y confirma antes de enviar nada. Salamandra aprobaba el 33 %. Con un LoRA entrenado en 22 minutos sobre 380 llamadas aprobadas de otros modelos, aprueba el 67 %.

```slides
src: /diuclar/slides/
title: Diapositivas de Diuclar (en catalán)
```

Lo hicimos Hugo Juanola, Alex Latorre, Robert Ostrozhinskiy y yo. [Código en GitHub](https://github.com/frozono9/Diuclar-Ainahack2026)
