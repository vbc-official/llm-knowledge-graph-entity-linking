import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "198",
  "slug": "llm-knowledge-graph-entity-linking",
  "title": "Entity Extraction and Knowledge Graph Resolution for GraphRAG",
  "description": "Constructs clean knowledge graphs for GraphRAG by extracting typed entities and relations, resolving duplicate aliases via entity linking, and enforcing ontology constraints.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Domain Ontology",
      "detail": "Allowed `EntityType` enum, `RelationType` enum, and valid `(subject_type, predicate, object_type)` signatures."
    },
    {
      "field": "Document Corpus",
      "detail": "Source documents with stable `doc_id`, `chunk_id`, and `timestamp` metadata."
    },
    {
      "field": "Canonical Registry",
      "detail": "Optional existing master entities (CRM IDs, tickers, ICD codes) to link against."
    },
    {
      "field": "Graph Store",
      "detail": "Target graph database (Neo4j, Memgraph, SQLite/Postgres adjacency tables, or NetworkX)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Define Minimal Typed Ontology",
      "actions": [
        "Keep entity types (for example, 5 to 12 types) and relation predicates concise and mutually distinct.",
        "Define directionality and valid domain/range types for every relation."
      ]
    },
    {
      "stepTitle": "Extract Triples with Evidence Provenance",
      "actions": [
        "Prompt the LLM with strict JSON Schema to extract entities (`name`, `type`, `aliases`) and relations (`source`, `predicate`, `target`, `evidence_quote`).",
        "Reject any triple whose entity types or predicate violate the ontology schema."
      ]
    },
    {
      "stepTitle": "Perform Entity Resolution and Canonical Linking",
      "actions": [
        "Normalize surface names and block candidate matches using lexical similarity + embedding similarity.",
        "Link mentions to canonical IDs (or run a pairwise LLM/classifier disambiguation check for ambiguous aliases) and merge alias lists."
      ]
    },
    {
      "stepTitle": "Upsert Graph with Temporal and Source Edges",
      "actions": [
        "Attach `doc_id`, `chunk_id`, and `extracted_at` metadata to every edge so stale documents can be cleanly retracted or updated.",
        "Deduplicate identical `(canonical_src, predicate, canonical_dst)` edges while aggregating their supporting chunk IDs."
      ]
    },
    {
      "stepTitle": "Implement Hybrid Graph + Text Querying",
      "actions": [
        "Link entities in the user query to canonical graph nodes, traverse 1-to-2 hop neighborhoods, and fetch the attached source chunks.",
        "Audit graph connectivity and duplicate-node rate on a sample slice."
      ]
    }
  ],
  "rules": [
    "Ontology Constraint Rule: Drop or flag any extracted relation `(S, P, O)` that does not match an allowed `(Type(S), P, Type(O))` signature.",
    "Edge Provenance Rule: Zero orphan facts; every graph edge must reference at least one `chunk_id` and `doc_id` for citation and incremental deletion.",
    "Hop-Depth Cap: Limit online GraphRAG neighborhood expansion to `<= 2` hops (with edge-type filtering) to avoid exponential hub-node explosion."
  ],
  "pitfalls": [
    "Allowing unconstrained free-text relation extraction, resulting in 500 synonymous predicates (`works_at`, `employed_by`, `is_employee_of`).",
    "Skipping entity resolution, which fragments multi-hop paths across duplicate spellings of the same entity.",
    "Traversing high-degree hub nodes (like 'United States') without degree caps, pulling thousands of irrelevant edges into context."
  ],
  "checklist": [
    "Typed domain ontology specification (entity types, predicates, signatures).",
    "Schema-validated triple extractor with `evidence_quote` and provenance.",
    "Entity resolution and canonical ID linking pipeline.",
    "Hybrid Graph + Chunk retrieval query handler with hop and degree caps."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
