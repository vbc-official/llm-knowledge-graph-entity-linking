#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="198"
SKILL_SLUG="llm-knowledge-graph-entity-linking"
REPO_URL="https://github.com/vbc-official/llm-knowledge-graph-entity-linking.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Domain Ontology" "Allowed `EntityType` enum, `RelationType` enum, and valid `(subject_type, predicate, object_type)` signatures."
  printf '  - %s: %s\n' "Document Corpus" "Source documents with stable `doc_id`, `chunk_id`, and `timestamp` metadata."
  printf '  - %s: %s\n' "Canonical Registry" "Optional existing master entities (CRM IDs, tickers, ICD codes) to link against."
  printf '  - %s: %s\n' "Graph Store" "Target graph database (Neo4j, Memgraph, SQLite/Postgres adjacency tables, or NetworkX)."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Typed domain ontology specification (entity types, predicates, signatures)."
  printf '%s\n' "2. [ ] Schema-validated triple extractor with `evidence_quote` and provenance."
  printf '%s\n' "3. [ ] Entity resolution and canonical ID linking pipeline."
  printf '%s\n' "4. [ ] Hybrid Graph + Chunk retrieval query handler with hop and degree caps."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
