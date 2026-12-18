# Entity Extraction and Knowledge Graph Resolution for GraphRAG (Trích xuất thực thể và hợp nhất đồ thị tri thức cho GraphRAG)

> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-knowledge-graph-entity-linking` | **License:** MIT

- **EN:** Constructs clean knowledge graphs for GraphRAG by extracting typed entities and relations, resolving duplicate aliases via entity linking, and enforcing ontology constraints.
- **VI:** **Trích xuất thực thể và hợp nhất đồ thị tri thức cho GraphRAG** - Xây dựng đồ thị tri thức sạch cho GraphRAG bằng cách trích xuất thực thể và quan hệ có kiểu, hợp nhất tên gọi trùng lặp qua entity linking và thực thi ràng buộc ontology.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Entity Extraction and Knowledge Graph Resolution for GraphRAG** (**Trích xuất thực thể và hợp nhất đồ thị tri thức cho GraphRAG**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Standard chunk-based RAG fails on multi-hop questions ('Which suppliers are affected by regulation X through component Y?').
- Building a structured knowledge graph from unstructured reports, contracts, or research papers.
- Cleaning up noisy LLM-extracted graphs full of duplicate nodes ('IBM', 'I.B.M.', 'International Business Machines').

**Sample Prompts (EN / VI):**
- *"Use `llm-knowledge-graph-entity-linking` to execute Entity Extraction and Knowledge Graph Resolution for GraphRAG for my current project."*
- *"Áp dụng skill `llm-knowledge-graph-entity-linking` (Trích xuất thực thể và hợp nhất đồ thị tri thức cho GraphRAG) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Entity Extraction and Knowledge Graph Resolution for GraphRAG."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Constrain extraction to an explicit domain ontology (allowed entity types and relation predicates) rather than open-ended triples.
- Treat entity resolution (deduplication and canonical ID linking) as a mandatory pipeline stage, not an afterthought.
- Store source document and chunk provenance on every edge so graph answers remain verifiable and updatable.
- Combine graph traversal for multi-hop structure with vector/BM25 retrieval for rich textual detail.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Domain Ontology** | Allowed `EntityType` enum, `RelationType` enum, and valid `(subject_type, predicate, object_type)` signatures. |
| **Document Corpus** | Source documents with stable `doc_id`, `chunk_id`, and `timestamp` metadata. |
| **Canonical Registry** | Optional existing master entities (CRM IDs, tickers, ICD codes) to link against. |
| **Graph Store** | Target graph database (Neo4j, Memgraph, SQLite/Postgres adjacency tables, or NetworkX). |

**Sample JSON Payload (`input.json`):**
```json
{
  "Domain Ontology": "<Allowed `EntityType` enum, `RelationType` enum, >",
  "Document Corpus": "<Source documents with stable `doc_id`, `chunk_id>",
  "Canonical Registry": "<Optional existing master entities (CRM IDs, tick>",
  "Graph Store": "<Target graph database (Neo4j, Memgraph, SQLite/P>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Define Minimal Typed Ontology
  - Keep entity types (for example, 5 to 12 types) and relation predicates concise and mutually distinct.
  - Define directionality and valid domain/range types for every relation.

### Step 2: Extract Triples with Evidence Provenance
  - Prompt the LLM with strict JSON Schema to extract entities (`name`, `type`, `aliases`) and relations (`source`, `predicate`, `target`, `evidence_quote`).
  - Reject any triple whose entity types or predicate violate the ontology schema.

### Step 3: Perform Entity Resolution and Canonical Linking
  - Normalize surface names and block candidate matches using lexical similarity + embedding similarity.
  - Link mentions to canonical IDs (or run a pairwise LLM/classifier disambiguation check for ambiguous aliases) and merge alias lists.

### Step 4: Upsert Graph with Temporal and Source Edges
  - Attach `doc_id`, `chunk_id`, and `extracted_at` metadata to every edge so stale documents can be cleanly retracted or updated.
  - Deduplicate identical `(canonical_src, predicate, canonical_dst)` edges while aggregating their supporting chunk IDs.

### Step 5: Implement Hybrid Graph + Text Querying
  - Link entities in the user query to canonical graph nodes, traverse 1-to-2 hop neighborhoods, and fetch the attached source chunks.
  - Audit graph connectivity and duplicate-node rate on a sample slice.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Ontology Constraint Rule: Drop or flag any extracted relation `(S, P, O)` that does not match an allowed `(Type(S), P, Type(O))` signature.
- Edge Provenance Rule: Zero orphan facts; every graph edge must reference at least one `chunk_id` and `doc_id` for citation and incremental deletion.
- Hop-Depth Cap: Limit online GraphRAG neighborhood expansion to `<= 2` hops (with edge-type filtering) to avoid exponential hub-node explosion.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Allowing unconstrained free-text relation extraction, resulting in 500 synonymous predicates (`works_at`, `employed_by`, `is_employee_of`).
- [!] Skipping entity resolution, which fragments multi-hop paths across duplicate spellings of the same entity.
- [!] Traversing high-degree hub nodes (like 'United States') without degree caps, pulling thousands of irrelevant edges into context.

### Verification Checklist
- [ ] Typed domain ontology specification (entity types, predicates, signatures).
- [ ] Schema-validated triple extractor with `evidence_quote` and provenance.
- [ ] Entity resolution and canonical ID linking pipeline.
- [ ] Hybrid Graph + Chunk retrieval query handler with hop and degree caps.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/llm-knowledge-graph-entity-linking.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\llm-knowledge-graph-entity-linking` (Windows) or `~/.gemini/config/plugins/llm-knowledge-graph-entity-linking` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/llm-knowledge-graph-entity-linking/` into `.agents/skills/llm-knowledge-graph-entity-linking` or `.claude/skills/llm-knowledge-graph-entity-linking`.

### Repository Layout / Cấu trúc tệp
```text
llm-knowledge-graph-entity-linking/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/llm-knowledge-graph-entity-linking/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
