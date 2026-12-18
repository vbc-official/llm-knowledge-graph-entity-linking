<#
.SYNOPSIS
PowerShell runner for standalone skill repository llm-knowledge-graph-entity-linking.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/llm-knowledge-graph-entity-linking'
)

$ErrorActionPreference = 'Stop'
$SkillId = '198'
$SkillSlug = 'llm-knowledge-graph-entity-linking'
$RepoUrl = 'https://github.com/vbc-official/llm-knowledge-graph-entity-linking.git'

$RequiredInputs = @(
    @{ Field = 'Domain Ontology'; Detail = 'Allowed `EntityType` enum, `RelationType` enum, and valid `(subject_type, predicate, object_type)` signatures.' },
    @{ Field = 'Document Corpus'; Detail = 'Source documents with stable `doc_id`, `chunk_id`, and `timestamp` metadata.' },
    @{ Field = 'Canonical Registry'; Detail = 'Optional existing master entities (CRM IDs, tickers, ICD codes) to link against.' },
    @{ Field = 'Graph Store'; Detail = 'Target graph database (Neo4j, Memgraph, SQLite/Postgres adjacency tables, or NetworkX).' }
)
$Checklist = @(
    'Typed domain ontology specification (entity types, predicates, signatures).',
    'Schema-validated triple extractor with `evidence_quote` and provenance.',
    'Entity resolution and canonical ID linking pipeline.',
    'Hybrid Graph + Chunk retrieval query handler with hop and degree caps.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Entity Extraction and Knowledge Graph Resolution for GraphRAG'
            Category = 'AI, LLM & Agent Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
