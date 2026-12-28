"""Small in-memory sliding-window rate limiter.

Counts live in this process. With several server instances, each has its own
counts; move this to a shared store (for example Redis) before scaling out.
"""
import time
from collections import deque

from fastapi import Request

from config import settings


class RateLimiter:
    def __init__(self, max_keys: int = 20_000) -> None:
        self.hits: dict[str, deque] = {}
        self.max_keys = max_keys

    def check(self, key: str, rules: list[tuple[int, int]]) -> int:
        """rules = [(limit, window_seconds)]. Returns 0 if allowed, else seconds to wait."""
        now = time.time()
        longest = max(window for _, window in rules)
        if key not in self.hits and len(self.hits) >= self.max_keys:
            self.hits = {k: v for k, v in self.hits.items() if v and now - v[-1] < longest}
            if len(self.hits) >= self.max_keys:
                return 60
        queue = self.hits.setdefault(key, deque())
        while queue and now - queue[0] > longest:
            queue.popleft()
        for limit, window in rules:
            recent = [t for t in queue if now - t < window]
            if len(recent) >= limit:
                return max(1, int(window - (now - recent[0])) + 1)
        queue.append(now)
        return 0

    def reset(self) -> None:
        self.hits.clear()


limiter = RateLimiter()


def client_ip(request: Request) -> str:
    """Trust X-Forwarded-For only for the number of proxies you say you have."""
    peer = request.client.host if request.client else "unknown"
    hops = settings.trusted_proxy_count
    if hops > 0:
        chain = [p.strip() for p in request.headers.get("x-forwarded-for", "").split(",") if p.strip()]
        if len(chain) >= hops:
            return chain[-hops]
    return peer
