# Medpath Interaction Atlas

ok lets build it — "it" is MedPath, my entry for the Relate by Neo4j Hackathon (deadline Dec 11, 2026, 6:00pm PST). The full spec is attached (MedPath_spec_and_win_strategy.md).

Idea in my words (from the chat): MedPath: hidden drug interactions. It runs in the browser: you enter your meds and supplements, and it finds indirect interactions through shared liver enzymes and shows the path. Pitch: "Each of your medicines can pass a pairwise check and still be risky together. MedPath finds the hidden path (Drug A blocks the liver enzyme that clears Drug B) and shows it to you, running entirely in your browser."

## Locked
- **Product and user:** primary user is a caregiver or patient managing several prescriptions, OTC medicines, supplements and foods (persona: a caregiver managing an elderly parent's 6+ medicines). Secondary user is an AI agent querying the same graph over MCP.
- **Core flow (MVP, must work perfectly):** 1) add medicines with autocomplete over generic names and synonyms, including foods and supplements from the FDA table (grapefruit juice, St John's wort, curcumin, diosmin, tobacco); 2) a ranked list of flagged combinations, each with a severity badge, a plain-English sentence (e.g. "Clarithromycin strongly blocks CYP3A4, the main enzyme that clears simvastatin, so simvastatin levels may rise.") and the source of each edge (FDA / DDInter); 3) click a warning to see the highlighted subgraph (Drug → Enzyme ← Drug) and a collapsible "Cypher used" panel; 4) a "safer alternative" that suggests drugs in the same ATC class that don't depend on the blocked enzyme; 5) a disclaimer on every result screen: informational, not medical advice; absence of a warning does not mean a combination is safe; ask your pharmacist.
- **Detection rules, all as Cypher over the graph:** R1 enzyme inhibition `(a)-[:INHIBITS]->(e)<-[:SUBSTRATE_OF]-(b)`; R2 enzyme induction (loss of effect); R3 stacked inhibitors (2+ meds inhibit the same enzyme clearing b); R4 "blocked escape route": every enzyme that clears b is inhibited by something else on the list (the headline/creativity feature); R5 known direct interaction from DDInter. Each result carries rule, path, severity and sources. Severity comes from inhibitor strength × substrate sensitivity (FDA definitions), plus the DDInter level where available.
- **Graph model:** nodes Drug {id, name, synonyms, kind: drug|food|supplement}, Enzyme, Transporter (stretch), AtcClass, MedList. Relationships SUBSTRATE_OF {sensitivity, source}, INHIBITS {strength, source}, INDUCES {strength, source}, INTERACTS_WITH {level, source:'DDInter'}, IN_CLASS, and (MedList)-[:TAKES]->(Drug), written at runtime.
- **Database:** Relate by Neo4j (open-source embedded graph DB). The browser uses `@relate/relate-wasm` running in-memory in a worker, with optional OPFS persistence for the user's list. Health data never leaves the device. No server, and **no LLM or API key** for the core app.
- **Data:** FDA "Table of Substrates, Inhibitors and Inducers" and FDA "Examples of drugs that interact with CYP enzymes and transporter systems" (US government work, cite it). DDInter (CC BY-NC-SA 4.0): attribute it, and license the derived data separately from the code (code Apache-2.0, data CC BY-NC-SA).
- **Hackathon requirements the repo must meet:** a public GitHub repo with the topic `relate` (plus `relate-neo4j-hackathon`); a README that follows the template (one-line pitch / Use case / How it uses Relate: mode = single file, why this mode, what the graph models / Setup and run / Where the data lives); a persistent store `data/medpath.rl` committed; working code with Relate actually running; and a statement of Relate capabilities, third-party tools, data sources and AI tools used.
- **Repo layout:** README.md, LICENSE + DATA_LICENSE, data/ (raw, curated/*.csv, medpath.rl), etl/build_graph.py (Python, pandas + `relate-db`, raw → curated → medpath.rl, then export the browser seed), queries/*.cypher (R1–R5 + alternatives), eval/validate.py (metrics vs DDInter: % of graph-predicted pairs DDInter confirms, explainability coverage, and the count of R3/R4 multi-drug patterns), web/ (the app), mcp/README.md (`relate serve --database data/medpath.rl --mcp 7475`, a paste-ready MCP config, 3 example agent prompts), tests/ (known pairs must fire, e.g. clarithromycin + simvastatin).
- **Out of scope (say so in the README):** dosing, renal/hepatic adjustment, pharmacogenomics, pharmacodynamic effects such as QT stacking, and broad brand-name coverage.

## Open
- The visual look (no look has been picked), the layout of the app screens, and the graph visualisation library.
- How the browser loads the graph: the WASM build has only a JSON snapshot codec and opens `:memory:` or OPFS stores, so it likely can't open the `.rl` file directly. Load a seed (Cypher or JSON) exported from the same curated data at startup, and verify this first since it's the #1 technical risk. If any Cypher feature is missing in Relate (e.g. `EXISTS {}` for R4), compute it in app code and note it.
- Curating the drug/enzyme edge data: prefer quality over coverage (around 100 common drugs is fine). Ship curated CSVs and a seed in the repo so the web app works without running the Python ETL. Keep the Python ETL, eval and MCP docs as runnable scripts for local use.
- Empty, loading and no-results states (a no-results state must still show the disclaimer), autocomplete misses, accessibility, and responsive layout.
- Hero example med lists that demonstrate R1, R4 and a food/supplement interaction, preloadable with one click for judges.

Build a real working app, not a clickable prototype. Before building, walk through each flow as its user would and design what's missing, including waiting and finding nothing. Add nothing a user of this product would never meet, and keep it simple. Never leave a core step as "coming soon". Where something needs a step outside this app (running the Python ETL locally to produce data/medpath.rl, connecting GitHub), build everything up to it and say in your reply what's left to do. The attached spec is the working reference for scope and behaviour.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/52acf1e9-3913-49e8-abb4-5ba1277c5569).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
