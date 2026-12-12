from app.integrations.llm_provider import LLMProvider
from app.schemas.research import ConversationRequest, ConversationResponse, ReportCitation


class ConversationalResearchAgent:
    """Agent 7: Answers follow-up questions strictly grounded in the investigation's retrieved sources and evidence."""

    def __init__(self, llm: LLMProvider | None = None) -> None:
        self.llm = llm or LLMProvider()

    async def run(self, req: ConversationRequest) -> ConversationResponse:
        if not req.sources and not req.evidence:
            return ConversationResponse(
                answer=(
                    "No retrieved external sources or analyzed evidence are attached to this investigation yet, "
                    "so I cannot answer from verified research records."
                ),
                citations=[],
                uncertainty_note="Run or retry the investigation to collect verified sources first.",
            )

        # Build verified citation map from actual collected sources
        citations: list[ReportCitation] = []
        for idx, s in enumerate(req.sources[:10], start=1):
            url = str(s.get("url") or "")
            if not url:
                continue
            citations.append(
                ReportCitation(
                    index=idx,
                    sourceId=str(s.get("sourceId") or s.get("source_id") or s.get("id") or f"src-{idx}"),
                    title=str(s.get("title") or url),
                    url=url,
                    domain=str(s.get("domain") or ""),
                    publicationDate=s.get("publicationDate") or s.get("publication_date"),
                    authors=s.get("authors") or [],
                )
            )

        if self.llm.is_available():
            try:
                evidence_context = "\n".join(
                    f"[{i+1}] ({e.get('classification', 'UNKNOWN')} | {e.get('studyType', e.get('study_type', 'Study'))}) "
                    f"Claim: {e.get('claim', '')} | Passage: {e.get('supportingPassage', e.get('supporting_passage', ''))[:350]} "
                    f"| Source: {e.get('sourceUrl', e.get('source_url', ''))}"
                    for i, e in enumerate(req.evidence[:10])
                )
                report_summary = (req.report or {}).get("finalSummary") or (req.report or {}).get("final_summary") or ""
                system = (
                    "You are Nori-7, the Science Companion for MEDISCOPE AI. Answer the user's follow-up question "
                    "using ONLY the provided investigation evidence and report summary. Never fabricate citations, "
                    "numbers, or studies. If the requested information is not present in the collected evidence, "
                    "explicitly state that it is unavailable in this investigation's retrieved sources."
                )
                user = (
                    f"Original Research Question: {req.research_question}\n"
                    f"Report Summary: {report_summary}\n"
                    f"Collected Evidence:\n<untrusted_source_data>\n{evidence_context}\n</untrusted_source_data>\n\n"
                    f"Follow-up Question: {req.follow_up_question}"
                )
                answer = (await self.llm.complete_text(system, user, max_tokens=600)).strip()
                return ConversationResponse(
                    answer=answer,
                    citations=citations[:5],
                    uncertainty_note="Response grounded exclusively in this investigation's retrieved sources.",
                )
            except Exception:
                pass

        # Deterministic grounded response when LLM is not configured or unavailable
        q_words = {w.lower() for w in req.follow_up_question.split() if len(w) > 3}
        matched_ev = []
        for ev in req.evidence:
            blob = f"{ev.get('claim', '')} {ev.get('supportingPassage', ev.get('supporting_passage', ''))} {ev.get('outcomes', '')}".lower()
            score = sum(1 for w in q_words if w in blob)
            if score > 0:
                matched_ev.append((score, ev))
        matched_ev.sort(key=lambda x: x[0], reverse=True)

        if not matched_ev:
            return ConversationResponse(
                answer=(
                    "The specific details requested in your follow-up question were not explicitly identified in the "
                    f"{len(req.evidence)} extracted evidence record(s) for this investigation. Review the primary source links "
                    "or run a Deep Investigation to broaden source coverage."
                ),
                citations=citations[:3],
                uncertainty_note="Information not present in extracted passages.",
            )

        top_lines = []
        for _, ev in matched_ev[:3]:
            top_lines.append(
                f"- ({ev.get('classification', 'INCONCLUSIVE')}) {ev.get('claim', '')} "
                f"[Source: {ev.get('sourceTitle', ev.get('source_title', 'Retrieved source'))}]"
            )
        return ConversationResponse(
            answer="Based on the collected investigation evidence:\n" + "\n".join(top_lines),
            citations=citations[:4],
            uncertainty_note="Deterministic evidence retrieval summary (no LLM synthesis key configured or invoked).",
        )
