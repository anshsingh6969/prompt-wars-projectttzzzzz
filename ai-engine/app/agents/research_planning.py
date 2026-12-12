from urllib.parse import quote_plus
from app.schemas.research import (
    PlannedSourceTarget,
    QueryUnderstandingOutput,
    ResearchMode,
    ResearchPlanOutput,
)


class ResearchPlanningAgent:
    """Agent 2: Builds scientific search queries and credible domain targets for TinyFish."""

    def run(
        self,
        question: str,
        understanding: QueryUnderstandingOutput,
        mode: ResearchMode,
        objectives: list[str] | None = None,
    ) -> ResearchPlanOutput:
        core_terms = " ".join(understanding.concepts[:5]) or question[:80]
        encoded_query = quote_plus(core_terms)

        base_targets = [
            PlannedSourceTarget(
                source_name="PubMed (NCBI)",
                domain="pubmed.ncbi.nlm.nih.gov",
                url=f"https://pubmed.ncbi.nlm.nih.gov/?term={encoded_query}",
                goal=(
                    f"Search PubMed results for '{core_terms}'. Open or extract the top relevant peer-reviewed "
                    "study titles, URLs, authors, publication dates, study types, abstracts, and reported outcomes "
                    "as JSON: {title, url, authors, publication_date, publication_type, abstract, extracted_text, "
                    "studies: [{title, url, authors, publication_date, abstract, sample_size, population, outcome}]}."
                ),
                publication_type="Peer-Reviewed Index (PubMed)",
                reliability_tier="High — Indexed Biomedical Literature",
            ),
            PlannedSourceTarget(
                source_name="PubMed Central (PMC)",
                domain="pmc.ncbi.nlm.nih.gov",
                url=f"https://pmc.ncbi.nlm.nih.gov/search/?term={encoded_query}",
                goal=(
                    f"Extract open-access full-text biomedical articles matching '{core_terms}'. Return JSON with "
                    "title, url, authors, publication_date, abstract, extracted_text, and studies list."
                ),
                publication_type="Full-Text Repository (PMC)",
                reliability_tier="High — NIH/NLM Full-Text Archive",
            ),
            PlannedSourceTarget(
                source_name="Cochrane Library",
                domain="www.cochranelibrary.com",
                url=f"https://www.cochranelibrary.com/search?q={encoded_query}",
                goal=(
                    f"Find systematic reviews and meta-analyses on '{core_terms}'. Return JSON containing title, url, "
                    "publication_date, abstract, extracted_text, and studies list with any conflicting conclusions."
                ),
                publication_type="Systematic Review Database",
                reliability_tier="High — Systematic Reviews & Meta-Analyses",
            ),
            PlannedSourceTarget(
                source_name="NIH / ClinicalTrials.gov",
                domain="clinicaltrials.gov",
                url=f"https://clinicaltrials.gov/search?term={encoded_query}",
                goal=(
                    f"Extract registered clinical trial summaries and reported results for '{core_terms}'. Return JSON "
                    "with title, url, publication_date, abstract, extracted_text, and studies list."
                ),
                publication_type="Clinical Trial Registry",
                reliability_tier="High — NIH Clinical Registry",
            ),
            PlannedSourceTarget(
                source_name="World Health Organization (WHO)",
                domain="www.who.int",
                url=f"https://www.who.int/home/search-results?indexCatalogue=genericsearchindex1&searchQuery={encoded_query}",
                goal=(
                    f"Extract official WHO guidance, fact sheets, or scientific briefs on '{core_terms}'. Return JSON "
                    "with title, url, publication_date, abstract, extracted_text."
                ),
                publication_type="Institutional Public Health Guidance",
                reliability_tier="High — Intergovernmental Health Authority",
            ),
            PlannedSourceTarget(
                source_name="CDC Research & Guidance",
                domain="search.cdc.gov",
                url=f"https://search.cdc.gov/search/?query={encoded_query}",
                goal=(
                    f"Extract CDC epidemiological evidence or clinical guidance for '{core_terms}'. Return JSON with "
                    "title, url, publication_date, abstract, extracted_text."
                ),
                publication_type="Public Health Agency Guidance",
                reliability_tier="High — National Public Health Agency",
            ),
            PlannedSourceTarget(
                source_name="Europe PMC",
                domain="europepmc.org",
                url=f"https://europepmc.org/search?query={encoded_query}",
                goal=(
                    f"Extract peer-reviewed abstracts and conflicting findings for '{core_terms}'. Return JSON with "
                    "title, url, authors, publication_date, abstract, extracted_text, and studies list."
                ),
                publication_type="Peer-Reviewed Literature Index",
                reliability_tier="High — European Biomedical Archive",
            ),
            PlannedSourceTarget(
                source_name="MedlinePlus / NIH",
                domain="medlineplus.gov",
                url=f"https://vsearch.nlm.nih.gov/vivisimo/cgi-bin/query-meta?v%3Aproject=medlineplus&query={encoded_query}",
                goal=(
                    f"Extract NIH MedlinePlus evidence summaries for '{core_terms}'. Return JSON with title, url, "
                    "abstract, extracted_text."
                ),
                publication_type="NIH Evidence Overview",
                reliability_tier="High — National Library of Medicine",
            ),
        ]

        target_count = 4 if mode == "QUICK_DISCOVERY" else 8 if mode == "DEEP_INVESTIGATION" else 6
        selected_targets = base_targets[:target_count]

        queries = [core_terms]
        if objectives:
            queries.extend(objectives[:3])
        if understanding.comparison_criteria:
            queries.append(f"{core_terms} {' '.join(understanding.comparison_criteria[:2])}")

        return ResearchPlanOutput(
            search_queries=queries,
            source_targets=selected_targets,
            target_source_count=target_count,
            methodology_summary=(
                f"Mode={mode}. Dispatches TinyFish browser automation across {len(selected_targets)} "
                "public biomedical repositories (PubMed, PMC, Cochrane, NIH, WHO, CDC) with strict SSRF checks "
                "and untrusted-content sanitization."
            ),
        )
