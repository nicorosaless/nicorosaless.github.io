---
title: "Diuclar: a voice agent for the 012 line"
date: 2026-12-12
description: "What we built at Aina Hack 2026: an agent that answers the phone in Catalan with Salamandra, and how we measured whether it works."
lang: en
github: "https://github.com/nicorosaless/diuclar"
draft: false
---

[Aina Hack 2026](https://eurecat.org/calendari/aina-hack-2026/) took place in Barcelona on December 11 and 12: 24 hours to build something with the Catalan models of Projecte Aina. We picked the challenge of asking public data questions in natural language, and took it to the phone. The 012, the Catalan government's information line, answered 2.32 million calls in 2025 with about 350 agents, and nobody picks up at night or on public holidays.

Diuclar picks up, understands the question and answers in Catalan with what the official record of the procedure says. If the caller asks, it hands the call to an operator, who gets the conversation already transcribed. Inside, it listens with Whisper, decides with [Salamandra 7B FC](https://huggingface.co/BSC-LT/salamandra-7b-fc-2607) and reads the government's open data through an MCP server with nine tools.

To know whether it worked, we wrote 76 test calls with a simulated citizen. A call passes only if the model opens the right record, says the key steps, makes up no figure and confirms before sending anything. Salamandra passed 33% of the test calls.

For training, we kept the 380 calls that passed our checks out of 720 simulated calls handled by Qwen and Mistral. Training a LoRA adapter on those examples took **22 minutes on a single [NVIDIA H100](https://www.nvidia.com/en-us/data-center/h100/)**. With the adapter, Salamandra passed 67% of the test calls.

The slides have two videos, both in Catalan. On the cover, press play for the [presentation video](/diuclar/slides/#2) (1:12) or the [demo calls](/diuclar/slides/#9) (2:12). The arrows in the corner, or on your keyboard, move through the rest.

```slides
src: /diuclar/slides/
title: Diuclar slides (in Catalan)
```

We were Hugo Juanola, Alex Latorre, Robert Ostrozhinskiy and me.
