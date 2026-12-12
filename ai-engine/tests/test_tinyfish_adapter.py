import os
import httpx
import pytest
import respx

from app.core.config import Settings
from app.integrations.tinyfish_client import TinyFishClient, TinyFishConfigurationError


@pytest.mark.asyncio
async def test_tinyfish_requires_api_key():
    settings = Settings(tinyfish_api_key="")
    client = TinyFishClient(settings=settings)
    with pytest.raises(TinyFishConfigurationError):
        await client.run_web_agent("https://pubmed.ncbi.nlm.nih.gov/?term=sepsis", "Extract results")


@pytest.mark.asyncio
async def test_tinyfish_blocks_private_urls_even_with_key():
    settings = Settings(tinyfish_api_key="tf-test-key-valid")
    client = TinyFishClient(settings=settings)
    res = await client.run_web_agent("http://127.0.0.1:8080/secret", "Extract")
    assert res.status == "BLOCKED"
    assert "SSRF" in (res.error_message or "")


@pytest.mark.asyncio
@respx.mock
async def test_tinyfish_sse_stream_parses_events_and_result_json():
    sse_body = (
        'data: {"type":"STARTED","runId":"run-abc-123"}\n\n'
        'data: {"type":"PROGRESS","purpose":"Navigating PubMed search results"}\n\n'
        'data: {"type":"COMPLETE","status":"COMPLETED","runId":"run-abc-123","resultJson":'
        '{"title":"PubMed: Metformin Cardiovascular Review","url":"https://pubmed.ncbi.nlm.nih.gov/38000001/",'
        '"authors":["Doe J","Smith A"],"publication_date":"2025-04-12",'
        '"abstract":"A randomized trial of 1200 adults observed reduced MACE.",'
        '"extracted_text":"Full extracted summary: n=1200 adults randomized to metformin vs placebo."}}\n\n'
    )

    route = respx.post("https://agent.tinyfish.ai/v1/automation/run-sse").mock(
        return_value=httpx.Response(200, content=sse_body.encode("utf-8"), headers={"Content-Type": "text/event-stream"})
    )

    settings = Settings(tinyfish_api_key="tf-test-key-valid")
    client = TinyFishClient(settings=settings)
    res = await client.run_web_agent("https://pubmed.ncbi.nlm.nih.gov/?term=metformin", "Extract study summary")

    assert route.called
    assert res.status == "COMPLETED"
    assert res.run_id == "run-abc-123"
    assert res.actual_url == "https://pubmed.ncbi.nlm.nih.gov/38000001/"
    assert "Metformin Cardiovascular Review" in res.title
    assert len(res.progress_events) == 2


@pytest.mark.asyncio
@respx.mock
async def test_tinyfish_handles_401_failure_honestly():
    respx.post("https://agent.tinyfish.ai/v1/automation/run-sse").mock(
        return_value=httpx.Response(401, text="Unauthorized API key")
    )
    settings = Settings(tinyfish_api_key="tf-bad-key")
    client = TinyFishClient(settings=settings)
    res = await client.run_web_agent("https://pubmed.ncbi.nlm.nih.gov/?term=asthma", "Extract")
    assert res.status == "FAILED"
    assert "401" in (res.error_message or "")


@pytest.mark.integration
@pytest.mark.skipif(not os.getenv("TINYFISH_API_KEY"), reason="TINYFISH_API_KEY not set in environment")
@pytest.mark.asyncio
async def test_tinyfish_live_integration():
    settings = Settings(tinyfish_api_key=os.environ["TINYFISH_API_KEY"])
    client = TinyFishClient(settings=settings)
    res = await client.run_web_agent(
        "https://pubmed.ncbi.nlm.nih.gov/?term=aspirin+cardiovascular",
        "Extract the page title and top 2 article titles and URLs as JSON {title, url, extracted_text, studies}.",
    )
    assert res.status in ("COMPLETED", "PARTIAL")
    assert res.actual_url.startswith("https://")
