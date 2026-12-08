"""The client address used to key rate limits."""

from __future__ import annotations

import ipaddress

from starlette.requests import Request


def _is_proxy_peer(host: str) -> bool:
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return False
    return address.is_private or address.is_loopback


def client_ip(request: Request) -> str:
    """The proxy-appended client address when a proxy forwarded the request, else the peer.

    Every documented deployment puts the API behind a reverse proxy on a private network,
    which appends the real peer as the final X-Forwarded-For hop. A client that reaches
    the API directly (e.g. a published development port) does not come from a private
    proxy address, so its own X-Forwarded-For header cannot select a fresh limiter bucket.
    """
    peer = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded and _is_proxy_peer(peer):
        return forwarded.split(",")[-1].strip() or peer
    return peer
