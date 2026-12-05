const asset = (path) => `${import.meta.env?.BASE_URL ?? "/"}${path}`;
const logo = (file) => asset(`logos/${file}`);
const gh = (repo) => `https://github.com/${repo}`;

export const links = {
  github: "https://github.com/nicorosaless",
  linkedin: "https://www.linkedin.com/in/nicolas-rosales-gomez",
  email: "mailto:nirogo06@gmail.com",
  resume: asset(encodeURI("Nicolas Rosales Resume.pdf")),
};

// Newest first. Copy for the jobs follows LinkedIn.
export const jobs = [
  {
    date: "Jan 2027",
    upcoming: true,
    title: "Data Science Intern",
    org: "Mango",
    logos: [{ src: logo("mango.svg"), alt: "Mango" }],
    body: "Product Team.",
  },
  {
    date: "Apr – Oct 2026",
    title: "Software Engineer",
    org: "Quality Chemicals",
    logos: [{ src: logo("quality-chemicals.png"), alt: "Quality Chemicals", scale: 1.45 }],
    body: "Developed full-stack modules across quality management, document control, regulatory affairs, CRM and HR, from interfaces to backend services and data models. Integrated an AI agent that gives users business context, guides them through workflows and speeds up operational tasks.\n\nBuilt a production scheduling optimizer using CP-SAT that proposes plans minimizing late orders, total delay, changeovers and disruption to the current schedule.",
  },
  {
    date: "Jul – Sep 2025",
    title: "AI Engineer Intern",
    org: "Accenture",
    logos: [{ src: logo("accenture.svg"), alt: "Accenture" }],
    body: "Developed a system powered by AI agents that creates and updates knowledge graphs across multiple domains, with the goal of building an efficient GraphRAG system, using Neo4j as the graph framework and deploying on AWS.",
  },
  {
    date: "Jul – Sep 2024",
    title: "AI Engineer Intern",
    org: "Accenture",
    logos: [{ src: logo("accenture.svg"), alt: "Accenture" }],
    body: "Helped develop and ship an AI chatbot and generative assistant service on the OpenAI API and AWS. Did the prompt engineering and database changes that improved the experience and the accuracy of its answers.",
  },
];

// Newest first. All of these were wins: `result` says which prize; `body` says who ran it,
// what was asked and what we built, in one paragraph.
export const hackathons = [
  {
    date: "Oct 2026",
    title: "Respira Hackathon",
    result: "Winner · Early COPD challenge · AUC 0.91",
    logos: [
      { src: logo("hack/astrazeneca.svg"), alt: "AstraZeneca" },
      { src: logo("hack/ciberes.svg"), alt: "CIBERES" },
    ],
    body: "AstraZeneca and CIBERES, the Spanish respiratory research network, asked us to find COPD in chest CT before spirometry does, on 80 real patients whose data never left BSC's MareNostrum 5. Our project, MAPS, measures emphysema and the visible airway tree against what is expected for the same age, sex, height and smoking. It separates COPD from controls with an AUC of 0.91 on unseen patients, gives the same score on two scanner reconstructions (ICC 0.98, against 0.18 for the classic index) and flags 14 people as possible pre-COPD. I was invited to present it at the joint CIBERBBN and CIBERES scientific meeting in El Escorial on 20 November 2026.",
    links: {
      devpost: "https://devpost.com/software/maps-mapa-del-dano-pulmonar-en-la-epoc-precoz",
      github: gh("nicorosaless/respirahackathon2026"),
      blog: asset("maps/"),
    },
  },
  {
    date: "Nov 2025",
    title: "FME UPC Datathon",
    result: "Winner · Mango challenge",
    logos: [{ src: logo("mango.svg"), alt: "Mango" }],
    body: "At the datathon of UPC's Faculty of Mathematics and Statistics, Mango asked how many units of each garment to produce next season, from past collections and product images. We came first of 26 teams on the Kaggle leaderboard by putting the work into features rather than tuning: image embeddings compressed with PCA, aggregates by family and category, several seasons of history validated in time order, and two CatBoost models blended 60/40.",
    links: { github: gh("nicorosaless/Mango-DatathonFME25") },
  },
  {
    date: "Sep 2025",
    title: "AI Voice Hackathon",
    result: "Winner",
    logos: [{ src: logo("hack/murphy.svg"), alt: "Murphy" }],
    body: "Run by Enzo Ventures, Murphy and ElevenLabs in Barcelona. In one day we built a conversational agent on ElevenLabs that lets people practise talking with a client across different situations, shaped through prompt engineering, tool-calling definitions and hyperparameter choices.",
  },
  {
    date: "Feb 2025",
    title: "HackUDC",
    result: "Winner · Kelea challenge",
    logos: [
      { src: logo("hack/hackudc.svg"), alt: "HackUDC" },
      { src: logo("hack/kelea.png"), alt: "Kelea" },
    ],
    body: "At HackUDC, run by GPUL at the University of A Coruña, Kelea's prize went to the best LLM project on mental health. We built Sentikelia, an assistant that remembers you: a gpt-4o-mini chatbot that reads your diary (a photo of a paper page works too), Big Five and enneagram profiles from two BERT models, and a coach that breaks one goal into daily steps.",
    links: { devpost: "https://devpost.com/software/sentikelia", github: gh("derivada/sentikelia") },
  },
  {
    date: "Nov 2024",
    title: "HackEPS",
    result: "Winner · eCityclic AI challenge",
    logos: [
      { src: logo("hack/hackeps.png"), alt: "HackEPS" },
      { src: logo("hack/ecityclic.svg"), alt: "eCityclic" },
    ],
    body: "At HackEPS, run by LleidaHack, eCityclic wanted to suggest the next online procedure a citizen will need at their city council. In 24 hours we trained a transformer on past procedure sequences across 502 types at Lleida City Council. It returns the five likeliest next steps, drops any under 2% probability or out of season, and a Streamlit app on top let the jury try it.",
    links: {
      devpost: "https://devpost.com/software/ecityclic-porksinparis-submission-v2",
      github: gh("nicorosaless/ecityclic-recommender"),
    },
  },
];

// The three projects headed for Hugging Face: two models and a benchmark. A link appears only once its
// target is public: until then the row shows its status and nothing else. No numbers before there is a source to cite.
export const models = [
  {
    name: "Xerra",
    area: "Speech · distillation",
    oneLiner: "A Catalan text-to-speech model that runs on a desktop CPU, fine-tuned and distilled only on openly licensed Catalan data.",
    status: "In training",
    links: {},
  },
  {
    name: "SecreBench Open",
    area: "Agents · evals · RL",
    oneLiner:
      "A benchmark for agents that can take irreversible actions. A task gets in only if its reference solution passes three runs in a row and the agents built to fail it do fail: one that does nothing (unless doing nothing is the right answer) and at least two mutants, more on irreversible and prompt-injection tasks. It is the starting point for RL post-training of an agent that fits in 8 GB of VRAM.",
    status: "In progress",
    links: {},
  },
  {
    name: "pomelo-lm",
    area: "Pretraining · systems",
    oneLiner:
      "A small LLM pretraining stack written from scratch. It matches nanochat bit for bit on CPU and within run-to-run noise on GPU. Mid-training, compression and healing come next.",
    status: "Base model trained",
    links: {},
  },
];

// Public code. Rule: every project listed here has a public GitHub repository (`repo`).
// Check before adding one: gh repo view <repo> --json visibility
export const projects = [
  {
    name: "Muse Spark kernels",
    repo: "nicorosaless/musespark-openchallenge",
    group: "Systems and models",
    oneLiner: "Decode kernels for the Open Kernel Challenge 2026, timed on the judge's H200: 1.68× faster than SGLang on the full decoder layer.",
    featured: true,
  },
  {
    name: "LocalWhisper",
    repo: "nicorosaless/LocalWhisper",
    group: "Systems and models",
    oneLiner: "Local, low-latency speech-to-text in the macOS menu bar, with whisper.cpp and other backends to pick from at runtime.",
    featured: true,
  },
  {
    name: "SoleSpace",
    repo: "nicorosaless/manifoldvisualizer",
    group: "Systems and models",
    oneLiner: "A 2D VAE latent atlas of FashionMNIST that you can walk through.",
    links: { demo: asset("#solespace") },
  },
  {
    name: "eCityclic recommender",
    repo: "nicorosaless/ecityclic-recommender",
    group: "Systems and models",
    oneLiner: "A transformer over 502 procedure types that suggests a citizen's next procedure at Lleida City Council. Won the eCityclic challenge at HackEPS.",
  },
  {
    name: "PicSort",
    repo: "nicorosaless/PicSort",
    group: "Systems and models",
    oneLiner: "Unsupervised image clustering with ResNet50 embeddings and HDBSCAN.",
  },
  {
    name: "MAPS",
    repo: "nicorosaless/respirahackathon2026",
    group: "Data",
    oneLiner:
      "Lung damage before COPD from chest CT, measured against what is expected for age, sex, height and smoking. AUC 0.91 on unseen patients. Won Respira Hackathon 2026.",
    links: { post: asset("maps/") },
    featured: true,
  },
  {
    name: "Mango demand forecast",
    repo: "nicorosaless/Mango-DatathonFME25",
    group: "Data",
    oneLiner: "First of 26 teams in the Mango challenge at the FME UPC Datathon: units to produce per garment, from past seasons and image embeddings.",
  },
  {
    name: "Ball possession from tracking",
    repo: "nicorosaless/porks-in-barca-mtah2027",
    group: "Data",
    oneLiner: "Who has the ball in every frame of automatic football tracking data. Phase 1 of More Than a Hack 2027.",
  },
  {
    name: "CooperGraph",
    repo: "nicorosaless/CooperGraph",
    group: "Apps",
    oneLiner: "A knowledge graph of 600+ NASA space biology papers, with a voice agent to explore it.",
  },
  {
    name: "pomeloGPT",
    repo: "nicorosaless/pomeloGPT",
    group: "Apps",
    oneLiner: "A local chat app with RAG, web search and an Ollama model manager.",
  },
  {
    name: "Promptlo",
    repo: "nicorosaless/Promptlo.app",
    group: "Apps",
    oneLiner: "Rewrites the selected text in any macOS app on a hotkey, with a local Ollama model.",
  },
];

export const repoUrl = (repo) => gh(repo);
