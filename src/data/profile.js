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

// Newest first. All of these won a prize: `result` says which one; `body` says who ran it,
// what was asked and what we built, in one paragraph.
export const hackathons = [
  {
    date: "Dec 2026",
    title: "Halo Competition",
    result: "3rd of 215 · Hugging Face post-training",
    // No logos: the competition terms (10.2) ask for written permission first.
    logos: [],
    body: "White Circle's open post-training competition drew 1,540 submissions from 694 teams. I trained Qwen3.5 9B with offline GRPO to find the code behind a GitHub issue without obeying instructions someone planted in it. On 198 issues it had never seen, violations fell from 36.9% to 1.5%. A simple filter did as well until the planted note named a real source file. Then the filter let 35.5% through and my model 3.2%. It took 3rd place in the Hugging Face post-training track, with a prize of $1,000.",
    links: {
      github: "https://github.com/nicorosaless/halo/tree/scout-ft-hf",
      blog: asset("halo-scout/"),
      results: "https://whitecircle.com/halo/competition/submissions?submission=nicorosaless%2Fhalo%40scout-ft-hf",
    },
  },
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
    links: { github: gh("frozono9/Mango-DatathonFME25") },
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

// Public code. Rule: every project listed here has a public GitHub repository (`repo`).
// Check before adding one: gh repo view <repo> --json visibility
// `started` is the month the repo was created (YYYY-MM); `origin` says where the project came from
// (a hackathon, a challenge, or a side project) and is left out when it is not known; `lang` is
// the repo's main language on GitHub. `story` is the paragraph the
// projects page shows, first person, with [words](href) links; the GitHub link goes in an icon next
// to the name.
export const projects = [
  {
    name: "Muse Spark kernels",
    repo: "nicorosaless/musespark-openchallenge",
    story: "Decode kernels for the Open Kernel Challenge 2026, timed on the judge's H200. On the full decoder layer they run 1.68× faster than SGLang.",
    started: "2026-11",
    origin: "Open Kernel Challenge",
    lang: "Python",
    oneLiner: "Decode kernels for the Open Kernel Challenge 2026, timed on the judge's H200: 1.68× faster than SGLang on the full decoder layer.",
    featured: true,
  },
  {
    name: "LocalWhisper",
    repo: "nicorosaless/LocalWhisper",
    story: "LocalWhisper is low-latency speech-to-text that runs on the Mac, from the menu bar. whisper.cpp and the other backends can be swapped at runtime.",
    started: "2025-12",
    origin: "Side project",
    lang: "Swift",
    oneLiner: "Local, low-latency speech-to-text in the macOS menu bar, with whisper.cpp and other backends to pick from at runtime.",
    featured: true,
  },
  {
    name: "eCityclic recommender",
    repo: "nicorosaless/ecityclic-recommender",
    story: "At HackEPS 2024, eCityclic wanted to suggest the next online procedure a citizen will need at their city council. We trained a transformer on past procedure sequences across 502 types at Lleida City Council and won the challenge.",
    started: "2024-11",
    origin: "HackEPS · winner",
    lang: "Jupyter",
    oneLiner: "A transformer over 502 procedure types that suggests a citizen's next procedure at Lleida City Council. Won the eCityclic challenge at HackEPS.",
  },
  {
    name: "MAPS",
    repo: "nicorosaless/respirahackathon2026",
    story: `At the Respira Hackathon 2026, AstraZeneca and CIBERES asked us to find COPD in chest CT before spirometry does. MAPS measures emphysema and the airway tree against what is expected for the same age, sex, height and smoking, and separates COPD from controls with an AUC of 0.91 on unseen patients. It won, I was invited to present it at the CIBERBBN and CIBERES scientific meeting, and I [wrote it up](${asset("maps/")}).`,
    started: "2026-10",
    origin: "Respira Hackathon · winner",
    lang: "Python",
    oneLiner:
      "Lung damage before COPD from chest CT, measured against what is expected for age, sex, height and smoking. AUC 0.91 on unseen patients. Won Respira Hackathon 2026.",
    links: { post: asset("maps/") },
    featured: true,
  },
  {
    name: "Mango demand forecast",
    repo: "frozono9/Mango-DatathonFME25",
    story: "At the FME UPC Datathon, Mango asked how many units of each garment to produce next season. Our model came first of 26 teams: image embeddings compressed with PCA, several seasons of history validated in time order, and two CatBoost models blended 60/40.",
    started: "2025-11",
    origin: "FME Datathon · winner",
    lang: "Python",
    oneLiner: "First of 26 teams in the Mango challenge at the FME UPC Datathon: units to produce per garment, from past seasons and image embeddings.",
  },
  {
    name: "Ball possession from tracking",
    repo: "nicorosaless/porks-in-barca-mtah2027",
    story: "It works out who has the ball in every frame of automatic football tracking data. It is phase 1 of More Than a Hack 2027.",
    started: "2026-11",
    origin: "More Than a Hack · phase 1",
    lang: "Python",
    oneLiner: "Who has the ball in every frame of automatic football tracking data. Phase 1 of More Than a Hack 2027.",
  },
  {
    name: "CooperGraph",
    repo: "nicorosaless/CooperGraph",
    story: "At NASA Space Apps 2025 we built CooperGraph, a knowledge graph of more than 600 NASA space biology papers, with a voice agent to explore it.",
    started: "2025-10",
    origin: "NASA Space Apps 2025",
    lang: "Python",
    oneLiner: "A knowledge graph of 600+ NASA space biology papers, with a voice agent to explore it.",
  },
];

export const repoUrl = (repo) => gh(repo);
