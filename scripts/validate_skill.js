#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
