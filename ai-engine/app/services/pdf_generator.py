from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


def render_report_pdf(report: dict[str, Any]) -> bytes:
    """Generates a clean, source-linked PDF research dossier using ReportLab."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        leftMargin=48,
        rightMargin=48,
        topMargin=48,
        bottomMargin=48,
        title=str(report.get("title") or "MEDISCOPE AI Research Report"),
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "MediscopeTitle",
        parent=styles["Heading1"],
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#19352F"),
        spaceAfter=8,
    )
    h2_style = ParagraphStyle(
        "MediscopeH2",
        parent=styles["Heading2"],
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#101819"),
        spaceBefore=10,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "MediscopeBody",
        parent=styles["BodyText"],
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1F2937"),
        spaceAfter=5,
    )
    meta_style = ParagraphStyle(
        "MediscopeMeta",
        parent=styles["BodyText"],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#4B5563"),
        spaceAfter=6,
    )

    story = []
    story.append(Paragraph("MEDISCOPE AI // SCIENCE KINGDOM EDITION", meta_style))
    story.append(Paragraph(escape(str(report.get("title") or "Research Report")), title_style))
    story.append(
        Paragraph(
            escape(
                f"Date: {report.get('research_date', '')} | Mode: {report.get('mode', '')} | "
                f"Sources Searched: {report.get('sources_searched_count', 0)}"
            ),
            meta_style,
        )
    )
    story.append(Spacer(1, 6))

    story.append(Paragraph("Research Question", h2_style))
    story.append(Paragraph(escape(str(report.get("research_question") or "")), body_style))

    story.append(Paragraph("Methodology", h2_style))
    story.append(Paragraph(escape(str(report.get("methodology") or "")), body_style))

    story.append(Paragraph("Final Evidence-Based Summary", h2_style))
    story.append(Paragraph(escape(str(report.get("final_summary") or "")), body_style))

    def add_claims(heading: str, items: list[Any]) -> None:
        story.append(Paragraph(heading, h2_style))
        if not items:
            story.append(Paragraph("None classified in retrieved sources.", body_style))
            return
        for item in items:
            if isinstance(item, dict):
                cls = item.get("classification", "")
                cits = item.get("citationIndices") or []
                cit_str = " ".join(f"[{c}]" for c in cits)
                stmt = item.get("statement", "")
                story.append(Paragraph(escape(f"• ({cls}) {stmt} {cit_str}"), body_style))

    add_claims("Key Findings", report.get("key_findings") or [])
    add_claims("Supporting Evidence", report.get("supporting_evidence") or [])
    add_claims("Contradicting Evidence", report.get("contradicting_evidence") or [])
    add_claims("Mixed or Inconclusive Evidence", report.get("mixed_or_inconclusive_evidence") or [])

    story.append(Paragraph("Study Comparison & Contradictions", h2_style))
    story.append(Paragraph(escape(str(report.get("study_comparison") or "")), body_style))
    for c in report.get("contradictions") or []:
        if isinstance(c, dict):
            story.append(
                Paragraph(
                    escape(f"• [{c.get('conflictType', '')}] {c.get('topic', '')}: {c.get('explanation', '')}"),
                    body_style,
                )
            )

    story.append(Paragraph("Limitations", h2_style))
    for lim in report.get("limitations") or []:
        story.append(Paragraph(escape(f"• {lim}"), body_style))

    story.append(Paragraph("Uncertainties", h2_style))
    for unc in report.get("uncertainties") or []:
        story.append(Paragraph(escape(f"• {unc}"), body_style))

    story.append(Paragraph("References", h2_style))
    refs = report.get("references") or []
    if not refs:
        story.append(Paragraph("No verified references retrieved.", body_style))
    else:
        for ref in refs:
            if isinstance(ref, dict):
                story.append(
                    Paragraph(
                        escape(f"[{ref.get('index', '')}] {ref.get('title', '')} — {ref.get('url', '')}"),
                        body_style,
                    )
                )

    story.append(Spacer(1, 10))
    story.append(Paragraph(escape(str(report.get("disclaimer") or "")), meta_style))

    doc.build(story)
    return buffer.getvalue()
