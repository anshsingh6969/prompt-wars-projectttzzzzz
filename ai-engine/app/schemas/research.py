from typing import Any, Literal
from pydantic import BaseModel, Field

ResearchMode = Literal["QUICK_DISCOVERY", "DEEP_INVESTIGATION", "COMPARATIVE_EXPERIMENT"]
EvidenceClassification = Literal[
    "SUPPORTING",
    "CONTRADICTING",
    "MIXED",
    "INCONCLUSIVE",
    "NOT_RELEVANT",
]
ExtractionStatus = Literal["SUCCESS", "PARTIAL", "FAILED", "TIMEOUT", "BLOCKED"]


class DispatchResearchRequest(BaseModel):
    investigation_id: str
    user_id: str
    question: str = Field(min_length=10, max_length=1000)
    objectives: list[str] = Field(default_factory=list)
    comparison_targets: list[str] = Field(default_factory=list)
    mode: ResearchMode = "QUICK_DISCOVERY"
    callback_url: str


class CancelResearchRequest(BaseModel):
    investigation_id: str
    task_id: str = ""


class QueryUnderstandingOutput(BaseModel):
    main_topic: str
    concepts: list[str]
    ambiguities: list[str]
    research_depth: str
    comparison_criteria: list[str] = Field(default_factory=list)


class PlannedSourceTarget(BaseModel):
    source_name: str
    domain: str
    url: str
    goal: str
    publication_type: str
    reliability_tier: str


class ResearchPlanOutput(BaseModel):
    search_queries: list[str]
    source_targets: list[PlannedSourceTarget]
    target_source_count: int
    methodology_summary: str


class SourceRecord(BaseModel):
    source_id: str
    investigation_id: str
    title: str
    url: str
    domain: str
    authors: list[str] = Field(default_factory=list)
    publication_date: str | None = None
    retrieved_at: str
    publication_type: str = "Scientific Web Source"
    abstract: str | None = None
    extracted_text: str | None = None
    extraction_status: ExtractionStatus
    source_reliability_assessment: str
    limitations: str | None = None
    error_message: str | None = None
    tinyfish_run_id: str | None = None


class EvidenceRecord(BaseModel):
    evidence_id: str
    source_id: str
    source_title: str
    source_url: str
    claim: str
    supporting_passage: str
    study_type: str
    population: str | None = None
    sample_size: str | None = None
    interventions: list[str] = Field(default_factory=list)
    comparators: list[str] = Field(default_factory=list)
    outcomes: str
    is_causal: bool = False
    classification: EvidenceClassification = "INCONCLUSIVE"
    limitations: list[str] = Field(default_factory=list)
    reliability_note: str
    rubric_explanation: str


class ContradictionItem(BaseModel):
    id: str
    topic: str
    summary: str
    studyATitle: str
    studyAUrl: str
    studyAFinding: str
    studyBTitle: str
    studyBUrl: str
    studyBFinding: str
    conflictType: Literal[
        "GENUINE_CONTRADICTION",
        "METHODOLOGICAL_DIFFERENCE",
        "POPULATION_DIFFERENCE",
        "SCOPE_DIFFERENCE",
    ]
    explanation: str


class ReportClaimItem(BaseModel):
    statement: str
    classification: EvidenceClassification
    citationIndices: list[int] = Field(default_factory=list)
    supportingPassage: str | None = None


class ReportCitation(BaseModel):
    index: int
    sourceId: str
    title: str
    url: str
    domain: str
    publicationDate: str | None = None
    authors: list[str] = Field(default_factory=list)


class ResearchReport(BaseModel):
    title: str
    research_question: str
    research_date: str
    mode: ResearchMode
    methodology: str
    sources_searched_count: int
    key_findings: list[ReportClaimItem] = Field(default_factory=list)
    supporting_evidence: list[ReportClaimItem] = Field(default_factory=list)
    contradicting_evidence: list[ReportClaimItem] = Field(default_factory=list)
    mixed_or_inconclusive_evidence: list[ReportClaimItem] = Field(default_factory=list)
    study_comparison: str
    contradictions: list[ContradictionItem] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    uncertainties: list[str] = Field(default_factory=list)
    final_summary: str
    references: list[ReportCitation] = Field(default_factory=list)
    disclaimer: str


class ConversationRequest(BaseModel):
    investigation_id: str
    research_question: str
    follow_up_question: str = Field(min_length=3, max_length=1000)
    sources: list[dict[str, Any]] = Field(default_factory=list)
    evidence: list[dict[str, Any]] = Field(default_factory=list)
    report: dict[str, Any] | None = None
    history: list[dict[str, Any]] = Field(default_factory=list)


class ConversationResponse(BaseModel):
    answer: str
    citations: list[ReportCitation] = Field(default_factory=list)
    uncertainty_note: str | None = None
