import re
from app.integrations.llm_provider import LLMProvider
from app.schemas.research import QueryUnderstandingOutput, ResearchMode

_STOPWORDS = {
    "what", "does", "evidence", "about", "with", "from", "that", "this", "have", "between",
    "there", "their", "which", "studies", "study", "clinical", "medical", "effect", "effects",
    "compared", "versus", "among", "adults", "patients", "human", "research", "current",
}


class QueryUnderstandingAgent:
    """Agent 1: Extracts core biomedical concepts, ambiguity, research depth, and comparison criteria."""

    def __init__(self, llm: LLMProvider | None = None) -> None:
        self.llm = llm or LLMProvider()

    async def run(
        self,
        question: str,
        mode: ResearchMode,
        comparison_targets: list[str] | None = None,
    ) -> QueryUnderstandingOutput:
        if self.llm.is_available():
            try:
                system = (
                    "You are a biomedical query understanding module. Extract the main topic, key scientific "
                    "concepts, potential ambiguities, research depth, and comparison criteria as JSON keys: "
                    "main_topic, concepts, ambiguities, research_depth, comparison_criteria."
                )
                user = f"Question: {question}\nMode: {mode}\nComparison targets: {comparison_targets or []}"
                data = await self.llm.complete_json(system, user, max_tokens=700)
                return QueryUnderstandingOutput(
                    main_topic=str(data.get("main_topic") or question[:120]),
                    concepts=[str(c) for c in data.get("concepts", [])][:10],
                    ambiguities=[str(a) for a in data.get("ambiguities", [])][:6],
                    research_depth=str(data.get("research_depth") or mode),
                    comparison_criteria=[str(c) for c in data.get("comparison_criteria", [])][:6],
                )
            except Exception:
                pass

        # Deterministic fallback
        tokens = re.findall(r"[A-Za-z0-9\-]{3,}", question)
        concepts: list[str] = []
        for tok in tokens:
            low = tok.lower()
            if low not in _STOPWORDS and tok not in concepts:
                concepts.append(tok)
            if len(concepts) >= 8:
                break

        ambiguities: list[str] = []
        if "population" not in question.lower() and "adult" not in question.lower() and "pediatric" not in question.lower():
            ambiguities.append("Target population age group or baseline clinical risk profile is unspecified.")
        if "dose" not in question.lower() and "dosage" not in question.lower() and "duration" not in question.lower():
            ambiguities.append("Intervention dosage, follow-up duration, and comparator regimen are not specified.")

        criteria = list(comparison_targets or [])
        if mode == "COMPARATIVE_EXPERIMENT" and not criteria:
            criteria = ["Primary efficacy outcome", "Adverse events & safety profile", "Study population & follow-up duration"]

        return QueryUnderstandingOutput(
            main_topic=question.strip().rstrip("?")[:140],
            concepts=concepts or ["biomedical literature"],
            ambiguities=ambiguities,
            research_depth=mode,
            comparison_criteria=criteria,
        )
