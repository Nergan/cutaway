"""Recognise the owner's sites so their request-rate budget stays separate."""

from __future__ import annotations

from typing import Any
from urllib.parse import urlparse

from .admin_frame import HOSTS

FIRST_PARTY_HOSTS = frozenset(HOSTS)
SPACE_HOSTS = frozenset({"nargan-projects.hf.space"})
_BROWSER_FETCH_SITES = frozenset({"same-origin", "same-site"})


def _headers(scope: dict[str, Any]) -> dict[bytes, str]:
    found: dict[bytes, str] = {}
    for key, value in scope.get("headers", []):
        name = key.lower()
        if name not in found:
            found[name] = value.decode("latin-1")
    return found


def _host_only(value: str) -> str:
    text = value.split(",")[0].strip().lower().rstrip(".")
    if not text:
        return ""
    if text.startswith("["):
        end = text.find("]")
        return text[1:end] if end != -1 else text
    if text.count(":") == 1:
        host, port = text.rsplit(":", 1)
        if port.isdigit():
            return host
    return text


def _url_host(value: str) -> str:
    text = value.strip()
    if not text or text.lower() == "null":
        return ""
    parsed = urlparse(text if "://" in text else f"https://{text}")
    return (parsed.hostname or "").lower().rstrip(".")


def is_first_party(scope: dict[str, Any]) -> bool:
    """True when the caller is one of the owner's sites or a browser on them.

    A foreign Origin stays third-party even if Referer names a first-party
    host. The Space Host alone is not enough: strangers call that URL too.
    """
    headers = _headers(scope)
    origin = headers.get(b"origin", "")
    if origin and origin.strip().lower() != "null":
        return _url_host(origin) in FIRST_PARTY_HOSTS

    referer = headers.get(b"referer", "")
    if referer and _url_host(referer) in FIRST_PARTY_HOSTS:
        return True

    forwarded_host = _host_only(headers.get(b"x-forwarded-host", ""))
    if forwarded_host in FIRST_PARTY_HOSTS and forwarded_host not in SPACE_HOSTS:
        return True

    host = _host_only(headers.get(b"host", ""))
    if host not in FIRST_PARTY_HOSTS:
        return False
    fetch_site = headers.get(b"sec-fetch-site", "").strip().lower()
    if fetch_site in _BROWSER_FETCH_SITES:
        return True
    return headers.get(b"sec-fetch-mode", "").strip().lower() == "navigate"
