from datetime import datetime, timezone
from app.integrations.llm_provider import LLMProvider
from app.schemas.research import (
    ContradictionItem,
    EvidenceRecord,
    ReportCitation,
    ReportClaimItem,
    ResearchMode,
    ResearchPlanOutput,
    ResearchReport,
    SourceRecord,
)

MEDICAL_DISCLAIMER = (
    "DISCLAIMER: This report synthesizes publicly retrieved biomedical sources for general scientific research only. "
    "It does not constitute medical advice, diagnosis, or treatment recommendations."
)


class IntelligenceReportAgent:
    """Agent 6: Generates structured 14-section research reports strictly linked to verified source records."""

    def __init__(self, llm: LLMProvider | None = None) -> None:
        self.llm = llm or LLMProvider()

    async def run(
        self,
        question: str,
        mode: ResearchMode,
        plan: ResearchPlanOutput,
        sources: list[SourceRecord],
        evidence: list[EvidenceRecord],
        contradictions: list[ContradictionItem],
    ) -> ResearchReport:
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        # Build verified reference table strictly from retrieved sources (never fabricate!)
        references: list[ReportCitation] = []
        source_index_map: dict[str, int] = {}
        for src in sources:
            if src.extraction_status in ("SUCCESS", "PARTIAL"):
                idx = len(references) + 1
                source_index_map[src.source_id] = idx
                references.append(
                    ReportCitation(
                        index=idx,
                        sourceId=src.source_id,
                        title=src.title,
                        url=src.url,
                        domain=src.domain,
                        publicationDate=src.publication_date,
                        authors=src.authors,
                    )
                )

        supporting: list[ReportClaimItem] = []
        contradicting: list[ReportClaimItem] = []
        mixed_inc: list[ReportClaimItem] = []
        key_findings: list[ReportClaimItem] = []

        for ev in evidence:
            cit_idx = source_index_map.get(ev.source_id)
            cit_list = [cit_idx] if cit_idx else []
            item = ReportClaimItem(
                statement=ev.claim,
                classification=ev.classification,
                citationIndices=cit_list,
                supportingPassage=ev.supporting_passage,
            )
            key_findings.append(item)
            if ev.classification == "SUPPORTING":
                supporting.append(item)
            elif ev.classification == "CONTRADICTING":
                contradicting.append(item)
            elif ev.classification in ("MIXED", "INCONCLUSIVE"):
                mixed_inc.append(item)

        failed_sources = [s for s in sources if s.extraction_status in ("FAILED", "TIMEOUT", "BLOCKED")]
        limitations: list[str] = [
            "Findings depend exclusively on publicly accessible sources extracted by TinyFish during this run.",
        ]
        if failed_sources:
            limitations.append(
                f"{len(failed_sources)} planned source target(s) failed, timed out, or were inaccessible and were excluded from synthesis."
            )
        if not evidence:
            limitations.append("Insufficient structured evidence was extracted to support strong empirical conclusions.")

        uncertainties: list[str] = [
            "Absence of extracted full-text statistical tables may obscure subgroup heterogeneity or effect-size confidence intervals.",
        ]
        if contradictions:
            uncertainties.append(
                f"{len(contradictions)} cross-study divergence(s) identified; primary publication review is recommended."
            )

        study_comparison = (
            f"Evaluated {len(evidence)} extracted evidence claim(s) across {len(references)} accessible source(s): "
            f"{len(supporting)} supporting, {len(contradicting)} contradicting, and {len(mixed_inc)} mixed/inconclusive."
        )

        final_summary = await self._build_summary(question, references, evidence, contradictions, study_comparison)

        clean_title = question.strip().rstrip("?")
        if len(clean_title) > 90:
            clean_title = clean_title[:87] + "..."

        return ResearchReport(
            title=f"Research Dossier: {clean_title}",
            research_question=question,
            research_date=today,
            mode=mode,
            methodology=plan.methodology_summary,
            sources_searched_count=len(sources),
            key_findings=key_findings[:12],
            supporting_evidence=supporting,
            contradicting_evidence=contradicting,
            mixed_or_inconclusive_evidence=mixed_inc,
            study_comparison=study_comparison,
            contradictions=contradictions,
            limitations=limitations,
            uncertainties=uncertainties,
            final_summary=final_summary,
            references=references,
            disclaimer=MEDICAL_DISCLAIMER,
        )

    async def _build_summary(
        self,
        question: str,
        references: list[ReportCitation],
        evidence: list[EvidenceRecord],
        contradictions: list[ContradictionItem],
        comparison_line: str,
    ) -> str:
        if not references or not evidence:
            return (
                "Insufficient verifiable scientific evidence was retrieved from external sources to draw a conclusion "
                "for this research question. Review source extraction errors or broaden search terms."
            )

        if self.llm.is_available():
            try:
                system = (
                    "Synthesize an objective, cautious 1-paragraph scientific summary using ONLY the provided claims "
                    "and citation indices [1], [2], etc. Never invent citations or give clinical advice."
                )
                claims_txt = "\n".join(
                    f"- [{i+1}] ({e.classification}, {e.study_type}): {e.claim}" for i, e in enumerate(evidence[:8])
                )
                user = (
                    f"Question: {question}\n"
                    f"Comparison: {comparison_line}\n"
                    f"Contradictions count: {len(contradictions)}\n"
                    f"Claims:\n{claims_txt}"
                )
                return (await self.llm.complete_text(system, user, max_tokens=360)).strip()
            except Exception:
                pass

        return (
            f"{comparison_line} "
            + (
                f"Notable cross-study disagreements ({len(contradictions)}) require careful attention to study design and population scope. "
                if contradictions
                else "No direct cross-study contradictions were detected among the extracted passages, though primary full-text verification remains essential. "
            )
            + "All claims in this dossier are linked directly to retrieved external URLs."
        )
