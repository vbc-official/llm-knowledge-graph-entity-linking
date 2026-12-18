#!/usr/bin/env python3
"""Python runner and input validator for llm-knowledge-graph-entity-linking."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
