# Source files

`drug_catalog.csv` is the project’s small, hand-curated generic-name and ATC index. `fda_selected_edges.csv` is a narrow transcription of selected CYP examples, not the full FDA table. Each edge carries its source URL and a note; the app models CYP enzyme edges only. Curcumin and diosmin are searchable FDA-listed supplements, but their relevant transporter mechanisms are outside this MVP’s CYP-only graph.

The public FDA references are:

- [FDA Table of Substrates, Inhibitors and Inducers](https://www.fda.gov/drugs/drug-interactions-labeling/drug-development-and-drug-interactions-table-substrates-inhibitors-and-inducers)
- [FDA examples of drugs and other substances that interact with CYP enzymes and transporters](https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems)

The DDInter raw CSVs are large, so `fetch_sources.py` downloads the current public CSV splits on demand. The committed `data/curated/direct_interactions.csv` is the filtered subset used by this demo. DDInter-derived data is separately licensed under CC BY-NC-SA 4.0; see `DATA_LICENSE`.