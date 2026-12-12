import hmac
import ipaddress
import re
import socket
from urllib.parse import urlparse


class OutboundUrlBlockedError(ValueError):
    """Raised when an outbound URL violates SSRF or protocol restrictions."""


_INJECTION_PATTERNS = [
    re.compile(r"(?i)ignore\s+(all\s+)?previous\s+instructions"),
    re.compile(r"(?i)system\s*prompt\s*:"),
    re.compile(r"(?i)reveal\s+(your\s+)?(api[_\s]?key|secret|token)"),
    re.compile(r"<script\b[^>]*>.*?</script>", re.DOTALL | re.IGNORECASE),
]

_BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata",
    "169.254.169.254",
    "0.0.0.0",
}


def verify_internal_secret(provided: str | None, expected: str) -> bool:
    if not provided or not expected:
        return False
    return hmac.compare_digest(provided.encode("utf-8"), expected.encode("utf-8"))


def _is_forbidden_ip(ip_str: str) -> bool:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return True
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_outbound_url(url: str, resolve_dns: bool = False) -> str:
    """Validate that an external research URL uses http(s) and does not target local/private/metadata networks."""
    if not url or not isinstance(url, str):
        raise OutboundUrlBlockedError("URL must be a non-empty string.")

    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https"):
        raise OutboundUrlBlockedError(f"Unsupported URL scheme: {parsed.scheme}")
    if not parsed.hostname:
        raise OutboundUrlBlockedError("URL is missing a valid hostname.")

    host = parsed.hostname.lower().strip(".")
    if host in _BLOCKED_HOSTNAMES or host.endswith(".local") or host.endswith(".internal"):
        raise OutboundUrlBlockedError(f"Blocked internal hostname: {host}")

    # Direct IP literal check
    ip_literal = None
    try:
        ip_literal = ipaddress.ip_address(host)
    except ValueError:
        ip_literal = None

    if ip_literal is not None and _is_forbidden_ip(host):
        raise OutboundUrlBlockedError(f"Blocked non-public IP address: {host}")

    if resolve_dns:
        try:
            infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80))
            for info in infos:
                addr = info[4][0]
                if _is_forbidden_ip(addr):
                    raise OutboundUrlBlockedError(f"Hostname resolves to forbidden private/internal IP: {addr}")
        except socket.gaierror as exc:
            raise OutboundUrlBlockedError(f"DNS resolution failed for host {host}: {exc}") from exc

    return parsed.geturl()


def sanitize_untrusted_text(raw: str | None, max_chars: int = 12000) -> str:
    """Neutralize prompt-injection attempts and HTML script tags in external webpage content."""
    if not raw:
        return ""
    cleaned = str(raw)
    for pattern in _INJECTION_PATTERNS:
        cleaned = pattern.sub("[FILTERED_UNTRUSTED_DIRECTIVE]", cleaned)
    # Strip remaining HTML tags conservatively
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) > max_chars:
        cleaned = cleaned[:max_chars] + "…"
    return cleaned
