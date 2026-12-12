import uuid
from app.integrations.llm_provider import LLMProvider
from app.schemas.research import ContradictionItem, EvidenceRecord


class ContradictionDetectionAgent:
    """Agent 5: Compares analyzed evidence to detect genuine contradictions vs population/methodological differences."""

    def __init__(self, llm: LLMProvider | None = None) -> None:
        self.llm = llm or LLMProvider()

    async def run(self, question: str, evidence: list[EvidenceRecord]) -> list[ContradictionItem]:
        supporting = [e for e in evidence if e.classification == "SUPPORTING"]
        contradicting = [e for e in evidence if e.classification == "CONTRADICTING"]
        mixed = [e for e in evidence if e.classification == "MIXED"]

        items: list[ContradictionItem] = []

        if supporting and contradicting:
            for idx, sup in enumerate(supporting[:3]):
                con = contradicting[idx % len(contradicting)]
                conflict_type = self._classify_conflict(sup, con)
                explanation = await self._explain_conflict(question, sup, con, conflict_type)
                items.append(
                    ContradictionItem(
                        id=f"con-{uuid.uuid4().hex[:10]}",
                        topic=f"Divergent Findings: {sup.study_type} vs {con.study_type}",
                        summary=f"Supporting finding ({sup.source_title}) diverges from non-supporting/contradicting finding ({con.source_title}).",
                        studyATitle=sup.source_title,
                        studyAUrl=sup.source_url,
                        studyAFinding=sup.claim,
                        studyBTitle=con.source_title,
                        studyBUrl=con.source_url,
                        studyBFinding=con.claim,
                        conflictType=conflict_type,
                        explanation=explanation,
                    )
                )

        if not items and mixed:
            m0 = mixed[0]
            items.append(
                ContradictionItem(
                    id=f"con-{uuid.uuid4().hex[:10]}",
                    topic="Internal Heterogeneity / Mixed Outcomes",
                    summary=f"Study '{m0.source_title}' reports both positive and null/adverse outcome signals.",
                    studyATitle=m0.source_title,
                    studyAUrl=m0.source_url,
                    studyAFinding=m0.claim,
                    studyBTitle=m0.source_title,
                    studyBUrl=m0.source_url,
                    studyBFinding=m0.outcomes,
                    conflictType="SCOPE_DIFFERENCE",
                    explanation="Mixed outcomes within a single source often reflect subgroup differences, endpoint selection, or dosage variation.",
                )
            )

        return items

    def _classify_conflict(
        self, a: EvidenceRecord, b: EvidenceRecord
    ) -> str:
        if a.population and b.population and a.population.lower() != b.population.lower():
            return "POPULATION_DIFFERENCE"
        if a.is_causal != b.is_causal or a.study_type != b.study_type:
            return "METHODOLOGICAL_DIFFERENCE"
        return "GENUINE_CONTRADICTION"

    async def _explain_conflict(
        self,
        question: str,
        a: EvidenceRecord,
        b: EvidenceRecord,
        conflict_type: str,
    ) -> str:
        if self.llm.is_available():
            try:
                system = (
                    "Compare two scientific findings concisely in 2-3 sentences. Distinguish genuine contradictions "
                    "from population, dosage, or study-design differences. Do not invent facts."
                )
                user = (
                    f"Question: {question}\n"
                    f"Study A ({a.study_type}, pop={a.population}, n={a.sample_size}): {a.claim}\n"
                    f"Study B ({b.study_type}, pop={b.population}, n={b.sample_size}): {b.claim}\n"
                    f"Detected Category: {conflict_type}"
                )
                return (await self.llm.complete_text(system, user, max_tokens=220)).strip()
            except Exception:
                pass

        if conflict_type == "POPULATION_DIFFERENCE":
            return (
                f"Findings may differ because the studies evaluated distinct populations "
                f"({a.population or 'unspecified'} vs {b.population or 'unspecified'}) rather than identical cohorts."
            )
        if conflict_type == "METHODOLOGICAL_DIFFERENCE":
            return (
                f"Disagreement aligns with study design differences ({a.study_type} vs {b.study_type}), "
                "where observational designs are more susceptible to confounding than randomized trials."
            )
        return (
            "Both studies report opposing outcome directions on comparable designs; verify primary endpoints, "
            "follow-up duration, and confidence intervals in the original publications."
        )
