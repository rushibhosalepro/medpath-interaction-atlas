export type MedicineKind = "drug" | "food" | "supplement" | "exposure";
export type Severity = "high" | "moderate" | "low" | "unrated";
export type RuleId = "R1" | "R2" | "R3" | "R4" | "R5";
export type EdgeKind = "INHIBITS" | "INDUCES" | "INTERACTS_WITH";

export interface Medicine {
  id: string;
  name: string;
  synonyms: string[];
  kind: MedicineKind;
  atcCode: string | null;
  atcName: string | null;
}

export interface PathBranch {
  inhibitorId: string;
  inhibitorName: string;
  enzyme: string | null;
  edgeKind: EdgeKind;
  strength: string | null;
  source: string;
  sourceUrl: string;
  substrateSource: string | null;
  substrateSourceUrl: string | null;
}

export interface SaferAlternative {
  id: string;
  name: string;
  atcCode: string;
  atcName: string;
}

export interface Finding {
  id: string;
  rule: RuleId;
  severity: Severity;
  score: number;
  title: string;
  summary: string;
  victimId: string;
  victimName: string;
  perpetratorName: string | null;
  enzyme: string | null;
  branches: PathBranch[];
  sources: string[];
  sourceUrls: string[];
  alternatives: SaferAlternative[];
}

export type WorkerRequest =
  | { type: "init" }
  | { type: "search"; requestId: number; query: string }
  | { type: "analyze"; requestId: number; ids: string[] };

export type WorkerResponse =
  | { type: "ready"; catalogCount: number }
  | { type: "error"; message: string }
  | { type: "search-results"; requestId: number; suggestions: Medicine[] }
  | { type: "findings"; requestId: number; findings: Finding[] };