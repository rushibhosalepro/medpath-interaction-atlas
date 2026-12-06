import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  Apple,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  ExternalLink,
  FlaskConical,
  Leaf,
  Pill,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import medicineCsv from "../../data/raw/drug_catalog.csv?raw";

type MedicineKind = "drug" | "food" | "supplement" | "exposure";
type CatalogMedicine = {
  id: string;
  name: string;
  synonyms: string[];
  kind: MedicineKind;
};
type Severity = "high" | "moderate";
type PathBranch = { inhibitor: string; enzyme: string; substrate: string };
type ExampleFinding = {
  id: string;
  rule: string;
  severity: Severity;
  title: string;
  subtitle: string;
  summary: string;
  branches: PathBranch[];
  victim: string;
};

const FDA_EXAMPLES_URL =
  "https://www.fda.gov/drugs/drug-interactions-labeling/healthcare-professionals-fdas-examples-drugs-interact-cyp-enzymes-and-transporter-systems";
const FDA_TABLE_URL =
  "https://www.fda.gov/drugs/drug-interactions-labeling/drug-development-and-drug-interactions-table-substrates-inhibitors-and-inducers";

function parseCatalog(source: string): CatalogMedicine[] {
  return source
    .split(/\r?\n/)
    .slice(1)
    .flatMap((line): CatalogMedicine[] => {
      const columns = line.split(",").map((value) => value.replace(/\u0000/g, "").trim());
      const id = columns[0];
      const name = columns[1];
      const synonyms = columns[2];
      const rawKind = columns[3];
      if (!id || !name || !rawKind) return [];
      const kind: MedicineKind =
        rawKind === "food" || rawKind === "supplement" || rawKind === "exposure" ? rawKind : "drug";
      return [{ id, name, synonyms: synonyms ? synonyms.split("|") : [], kind }];
    });
}

const CATALOG = parseCatalog(medicineCsv);
const SAMPLE_IDS = [
  "clarithromycin",
  "simvastatin",
  "grapefruit_juice",
  "warfarin",
  "fluconazole",
  "ciprofloxacin",
  "clopidogrel",
  "omeprazole",
];
const SAMPLE_LIST = SAMPLE_IDS.flatMap((id) => {
  const medicine = CATALOG.find((item) => item.id === id);
  return medicine ? [medicine] : [];
});

const EXAMPLE_FINDINGS: ExampleFinding[] = [
  {
    id: "r4-warfarin",
    rule: "R4 · BLOCKED ROUTES",
    severity: "high",
    title: "Every modeled route is covered",
    subtitle: "Warfarin · 3 enzyme routes",
    summary: "This sample includes an inhibitor for each enzyme route represented for warfarin.",
    branches: [
      { inhibitor: "Fluconazole", enzyme: "CYP2C9", substrate: "Warfarin" },
      { inhibitor: "Ciprofloxacin", enzyme: "CYP1A2", substrate: "Warfarin" },
      { inhibitor: "Clarithromycin", enzyme: "CYP3A4", substrate: "Warfarin" },
    ],
    victim: "Warfarin",
  },
  {
    id: "r3-simvastatin",
    rule: "R3 · STACKED INHIBITORS",
    severity: "high",
    title: "Two inhibitors share one enzyme",
    subtitle: "Simvastatin · CYP3A4",
    summary: "Clarithromycin and grapefruit are both listed as strong CYP3A4 inhibitors in this example.",
    branches: [
      { inhibitor: "Clarithromycin", enzyme: "CYP3A4", substrate: "Simvastatin" },
      { inhibitor: "Grapefruit juice", enzyme: "CYP3A4", substrate: "Simvastatin" },
    ],
    victim: "Simvastatin",
  },
  {
    id: "r1-clarithromycin",
    rule: "R1 · ENZYME INHIBITION",
    severity: "high",
    title: "Strong inhibition may raise levels",
    subtitle: "Clarithromycin → CYP3A4 → Simvastatin",
    summary: "Clarithromycin strongly inhibits CYP3A4, an enzyme listed for simvastatin clearance.",
    branches: [{ inhibitor: "Clarithromycin", enzyme: "CYP3A4", substrate: "Simvastatin" }],
    victim: "Simvastatin",
  },
  {
    id: "r1-grapefruit",
    rule: "R1 · FOOD PATH",
    severity: "high",
    title: "A food shares the same pathway",
    subtitle: "Grapefruit juice → CYP3A4 → Simvastatin",
    summary: "Grapefruit juice is listed as a strong inhibitor of intestinal CYP3A metabolism.",
    branches: [{ inhibitor: "Grapefruit juice", enzyme: "CYP3A4", substrate: "Simvastatin" }],
    victim: "Simvastatin",
  },
  {
    id: "r1-clopidogrel",
    rule: "R1 · ENZYME INHIBITION",
    severity: "moderate",
    title: "Activation pathway may be affected",
    subtitle: "Omeprazole → CYP2C19 → Clopidogrel",
    summary: "CYP2C19 is listed as a route involved in clopidogrel activation; omeprazole moderately inhibits it.",
    branches: [{ inhibitor: "Omeprazole", enzyme: "CYP2C19", substrate: "Clopidogrel" }],
    victim: "Clopidogrel",
  },
];

const CYP_QUERY = `MATCH (a:Drug {id: $inhibitor})-[i:INHIBITS]->(e:Enzyme)
      <-[s:SUBSTRATE_OF]-(b:Drug {id: $substrate})
RETURN a.name AS inhibitor, e.name AS enzyme, b.name AS substrate,
       i.strength AS strength, s.sensitivity AS sensitivity`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MedPath — Medication Interaction Atlas" },
      {
        name: "description",
        content:
          "A browser-first medication interaction atlas showing example enzyme pathways and their FDA sources.",
      },
      { property: "og:title", content: "MedPath — Medication Interaction Atlas" },
      {
        property: "og:description",
        content:
          "Explore example medication interaction pathways, enzyme links, and source evidence in MedPath.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const [medicines, setMedicines] = useState<CatalogMedicine[]>(SAMPLE_LIST);
  const [query, setQuery] = useState("");
  const [selectedFindingId, setSelectedFindingId] = useState("r1-clarithromycin");
  const [showCypher, setShowCypher] = useState(false);

  const isSampleList = useMemo(
    () => medicines.length === SAMPLE_IDS.length && SAMPLE_IDS.every((id) => medicines.some((item) => item.id === id)),
    [medicines],
  );
  const suggestions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return [];
    return CATALOG.filter((medicine) => {
      if (medicines.some((item) => item.id === medicine.id)) return false;
      return [medicine.name, ...medicine.synonyms].some((value) =>
        value.toLocaleLowerCase().includes(normalizedQuery),
      );
    }).slice(0, 6);
  }, [medicines, query]);

  const selectedFinding = EXAMPLE_FINDINGS.find((finding) => finding.id === selectedFindingId);

  const addMedicine = (medicine: CatalogMedicine) => {
    setMedicines((current) => [...current, medicine]);
    setQuery("");
  };

  const removeMedicine = (id: string) => {
    setMedicines((current) => current.filter((medicine) => medicine.id !== id));
  };

  const restoreSample = () => {
    setMedicines(SAMPLE_LIST);
    setSelectedFindingId("r1-clarithromycin");
    setQuery("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Activity aria-hidden="true" className="size-[19px]" />
            </div>
            <div>
              <div className="text-[15px] font-semibold leading-5">MedPath</div>
              <div className="text-[10px] font-semibold uppercase leading-4 tracking-[0.12em] text-muted-foreground">
                Interaction atlas
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
            <span className="hidden sm:inline">Medication data stays in this session</span>
            <span className="sm:hidden">Session only</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-10 pt-7 sm:px-7 sm:pt-9">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-sm bg-secondary px-2 py-1 text-[10px] font-bold uppercase tracking-[0.11em] text-secondary-foreground">
                Sample scenario
              </span>
              <span className="text-xs text-muted-foreground">Illustrative pathways · not a patient-specific analysis</span>
            </div>
            <h1 className="font-serif text-3xl font-medium leading-tight sm:text-[38px]">Medication review</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {medicines.length} items in the example list
              {isSampleList ? " · FDA pathway examples" : " · edited list"}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={restoreSample}>
            <RotateCcw aria-hidden="true" />
            Restore example
          </Button>
        </div>

        <div className="mb-6 flex items-start gap-3 border-y border-border bg-secondary/60 px-4 py-3.5 text-sm">
          <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-secondary-foreground" />
          <p className="leading-6 text-foreground">
            This screen uses a fixed demonstration list and example findings. Editing the list hides those findings;
            this preview does not analyze custom lists.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(255px,0.82fr)_minmax(360px,1.08fr)] xl:grid-cols-[minmax(270px,0.82fr)_minmax(355px,1.08fr)_minmax(300px,0.95fr)] xl:gap-0">
          <section aria-labelledby="medication-list-title" className="min-w-0 xl:pr-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="medication-list-title" className="text-base font-semibold">Medication list</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Medicines, foods & supplements</p>
              </div>
              <span className="font-mono text-xs text-muted-foreground">{medicines.length.toString().padStart(2, "0")}</span>
            </div>

            <div className="relative mb-4">
              <label htmlFor="medicine-search" className="mb-2 block text-xs font-semibold text-foreground">
                Add to this list
              </label>
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="medicine-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search a generic name or synonym"
                  className="h-11 pl-9 pr-3 text-sm"
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={suggestions.length > 0}
                  aria-controls="medicine-suggestions"
                />
              </div>
              {suggestions.length > 0 && (
                <div
                  id="medicine-suggestions"
                  role="listbox"
                  aria-label="Matching medicines"
                  className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-border bg-popover shadow-lg"
                >
                  {suggestions.map((medicine) => (
                    <Button
                      key={medicine.id}
                      type="button"
                      variant="ghost"
                      role="option"
                      aria-selected={false}
                      onClick={() => addMedicine(medicine)}
                      className="h-auto w-full justify-start rounded-none border-b border-border px-3 py-2.5 text-left last:border-0"
                    >
                      <Plus aria-hidden="true" className="size-4 text-primary" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{medicine.name}</span>
                      <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                        {kindLabel(medicine.kind)}
                      </span>
                    </Button>
                  ))}
                </div>
              )}
              {query.trim() && suggestions.length === 0 && (
                <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">No matching catalog items.</p>
              )}
            </div>

            <ul className="divide-y divide-border border-y border-border">
              {medicines.map((medicine) => {
                const KindIcon = medicine.kind === "food" ? Apple : medicine.kind === "supplement" ? Leaf : Pill;
                return (
                  <li key={medicine.id} className="group flex min-h-[58px] items-center gap-3 py-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                      <KindIcon aria-hidden="true" className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{medicine.name}</div>
                      <div className="text-[11px] text-muted-foreground">{kindLabel(medicine.kind)}</div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${medicine.name}`}
                      title={`Remove ${medicine.name}`}
                      onClick={() => removeMedicine(medicine.id)}
                      className="size-8 shrink-0 text-muted-foreground opacity-70 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </Button>
                  </li>
                );
              })}
              {medicines.length === 0 && (
                <li className="py-8 text-center text-sm text-muted-foreground">Your example list is empty.</li>
              )}
            </ul>
            <p className="mt-3 flex items-center gap-2 text-[11px] leading-5 text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              This list is held in page memory and is not saved.
            </p>
          </section>

          <section aria-labelledby="findings-title" className="min-w-0 lg:border-l lg:border-border lg:pl-7 xl:border-l-0 xl:px-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 id="findings-title" className="text-base font-semibold">Example findings</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Ranked pathways from the demo list</p>
              </div>
              {isSampleList ? (
                <span className="shrink-0 rounded-sm border border-border px-2 py-1 font-mono text-[11px] text-muted-foreground">
                  {EXAMPLE_FINDINGS.length} paths
                </span>
              ) : null}
            </div>

            {isSampleList ? (
              <div className="space-y-2" aria-live="polite">
                {EXAMPLE_FINDINGS.map((finding) => {
                  const isSelected = finding.id === selectedFindingId;
                  return (
                    <Button
                      key={finding.id}
                      type="button"
                      variant="ghost"
                      onClick={() => setSelectedFindingId(finding.id)}
                      aria-pressed={isSelected}
                      className={`h-auto w-full items-start justify-start whitespace-normal rounded-md border px-3.5 py-3 text-left transition-colors ${isSelected ? "border-primary/40 bg-accent ring-1 ring-primary/20" : "border-border bg-card hover:border-primary/30 hover:bg-muted/70"}`}
                    >
                      <div className="flex w-full min-w-0 items-start gap-3">
                        <div className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm ${finding.severity === "high" ? "bg-risk-high-soft text-risk-high" : "bg-risk-moderate-soft text-risk-moderate"}`}>
                          {finding.rule.startsWith("R4") ? <Activity aria-hidden="true" className="size-4" /> : <AlertTriangle aria-hidden="true" className="size-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{finding.rule}</span>
                            <span className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase ${finding.severity === "high" ? "bg-risk-high-soft text-risk-high" : "bg-risk-moderate-soft text-risk-moderate"}`}>
                              {finding.severity} example signal
                            </span>
                          </div>
                          <div className="text-sm font-semibold leading-5 text-foreground">{finding.title}</div>
                          <div className="mt-1 break-words text-xs leading-5 text-muted-foreground">{finding.subtitle}</div>
                        </div>
                        <ChevronDown aria-hidden="true" className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform ${isSelected ? "-rotate-90" : ""}`} />
                      </div>
                    </Button>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center border-y border-border px-5 py-8 text-center">
                <FlaskConical aria-hidden="true" className="mb-3 size-6 text-muted-foreground" />
                <h3 className="text-sm font-semibold">No example analysis shown</h3>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                  These findings belong to the fixed demo list. Custom-list analysis is not available in this preview.
                </p>
              </div>
            )}
          </section>

          <section aria-labelledby="pathway-title" className="min-w-0 border-t border-border pt-6 lg:col-span-2 lg:pl-7 xl:col-span-1 xl:border-l xl:border-t-0 xl:pl-7 xl:pt-0">
            {isSampleList && selectedFinding ? (
              <>
                <div className="mb-4">
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-primary">
                    <Activity aria-hidden="true" className="size-3.5" />
                    Pathway detail
                  </div>
                  <h2 id="pathway-title" className="font-serif text-[22px] font-medium leading-7">{selectedFinding.title}</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{selectedFinding.summary}</p>
                </div>

                <div className="space-y-2" aria-label="Illustrative enzyme pathway">
                  {selectedFinding.branches.map((branch, index) => (
                    <div key={`${branch.inhibitor}-${branch.enzyme}-${index}`} className="grid grid-cols-[minmax(0,1fr)_20px_minmax(74px,0.8fr)_20px_minmax(0,1fr)] items-center gap-1.5 rounded-md border border-border bg-card p-2.5">
                      <PathNode title={branch.inhibitor} label="inhibitor" tone="inhibitor" />
                      <ArrowRight aria-hidden="true" className="mx-auto size-4 text-muted-foreground" />
                      <PathNode title={branch.enzyme} label="enzyme" tone="enzyme" />
                      <ArrowLeft aria-hidden="true" className="mx-auto size-4 text-muted-foreground" />
                      <PathNode title={branch.substrate} label="cleared by" tone="substrate" />
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-y border-border py-3 text-xs">
                  <span className="font-semibold text-muted-foreground">Sources</span>
                  <a href={FDA_EXAMPLES_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline">
                    FDA CYP examples <ExternalLink aria-hidden="true" className="size-3" />
                  </a>
                  <a href={FDA_TABLE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary underline-offset-2 hover:underline">
                    FDA substrate table <ExternalLink aria-hidden="true" className="size-3" />
                  </a>
                </div>

                {selectedFinding.victim === "Simvastatin" && (
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">Same-class options to discuss</h3>
                      <span className="rounded-sm bg-secondary px-2 py-1 text-[10px] font-semibold text-secondary-foreground">Not a recommendation</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {["Pravastatin", "Rosuvastatin"].map((name) => (
                        <span key={name} className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1.5 text-xs font-medium">
                          <Check aria-hidden="true" className="size-3.5 text-primary" />{name}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                      Listed in the same ATC group; discuss any change with a pharmacist or prescriber.
                    </p>
                  </div>
                )}

                <div className="mt-4 overflow-hidden rounded-md border border-border bg-muted/50">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setShowCypher((show) => !show)}
                    aria-expanded={showCypher}
                    className="h-10 w-full justify-between rounded-none px-3 text-xs font-semibold"
                  >
                    <span className="flex items-center gap-2"><FlaskConical aria-hidden="true" className="size-3.5" /> Cypher used for this path</span>
                    <ChevronDown aria-hidden="true" className={`size-4 transition-transform ${showCypher ? "rotate-180" : ""}`} />
                  </Button>
                  {showCypher && (
                    <pre className="overflow-x-auto border-t border-border px-3 py-3 font-mono text-[10px] leading-5 text-muted-foreground"><code>{CYP_QUERY}</code></pre>
                  )}
                </div>
              </>
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center text-center">
                <FlaskConical aria-hidden="true" className="mb-3 size-6 text-muted-foreground" />
                <h2 id="pathway-title" className="text-sm font-semibold">Pathway detail unavailable</h2>
                <p className="mt-1 max-w-xs text-xs leading-5 text-muted-foreground">
                  Restore the example list to view its illustrative paths.
                </p>
              </div>
            )}
          </section>
        </div>

        <aside className="mt-8 flex items-start gap-3 border-t-2 border-risk-moderate px-1 py-4 text-xs leading-5 text-muted-foreground" aria-label="Important medication safety note">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-risk-moderate" />
          <p>
            <strong className="font-semibold text-foreground">Informational only — not medical advice.</strong> An absent warning does not mean a combination is safe. Ask your pharmacist or prescriber about your medicines.
          </p>
        </aside>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[10px] text-muted-foreground">
          <span>MedPath · Interaction Atlas</span>
          <span>FDA example data · demonstration only</span>
        </footer>
      </main>
    </div>
  );
}

function PathNode({ title, label, tone }: { title: string; label: string; tone: "inhibitor" | "enzyme" | "substrate" }) {
  const toneClass = tone === "enzyme" ? "bg-path-soft text-path" : tone === "inhibitor" ? "bg-risk-high-soft text-risk-high" : "bg-secondary text-secondary-foreground";
  return (
    <div className={`min-w-0 rounded-sm px-1.5 py-2 text-center ${toneClass}`}>
      <div className="truncate text-[10px] font-bold leading-4 sm:text-[11px]">{title}</div>
      <div className="text-[9px] leading-3 opacity-80">{label}</div>
    </div>
  );
}

function kindLabel(kind: MedicineKind): string {
  if (kind === "food") return "Food";
  if (kind === "supplement") return "Supplement";
  if (kind === "exposure") return "Exposure";
  return "Medicine";
}