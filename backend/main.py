"""API server. Run with:  uvicorn main:app --port 8000"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

import chat_service
import memory
from config import VERSION, settings
from pixelator import router as pixelator_router
from rag import index
from ratelimit import client_ip, limiter

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
MB = 1024 * 1024


@asynccontextmanager
async def lifespan(_: FastAPI):
    memory.clear_expired_memory()
    index.load()
    yield


app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


class BodyLimit:
    """Reject oversized request bodies while they arrive, even without Content-Length."""

    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.inner(scope, receive, send)
        limit = settings.max_upload_bytes + MB if scope["path"] == "/api/pixelate" else 16 * 1024
        headers = dict(scope["headers"])
        declared = headers.get(b"content-length", b"")
        if declared.isdigit() and int(declared) > limit:
            return await JSONResponse({"detail": "Request is too large"}, 413)(scope, receive, send)
        body = bytearray()
        while True:
            message = await receive()
            if message["type"] != "http.request":
                return
            body += message.get("body", b"")
            if len(body) > limit:
                return await JSONResponse({"detail": "Request is too large"}, 413)(scope, receive, send)
            if not message.get("more_body"):
                break
        done = False

        async def replay():
            nonlocal done
            if done:
                return await receive()
            done = True
            return {"type": "http.request", "body": bytes(body), "more_body": False}

        return await self.inner(scope, replay, send)


@app.middleware("http")
async def headers(request: Request, call_next):
    if request.url.path == "/api/pixelate" and request.method == "POST":
        wait = limiter.check(f"up:{client_ip(request)}", [(settings.upload_rate_per_minute, 60)])
        if wait:
            return JSONResponse({"detail": "Too many uploads. Please wait a moment."}, 429, {"Retry-After": str(wait)})
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Cache-Control"] = "no-store"
    return response


app.add_middleware(BodyLimit)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=False,
                   allow_methods=["GET", "POST", "DELETE"], allow_headers=["Content-Type", "X-Session-Id"],
                   expose_headers=["X-Session-Id", "Retry-After"])


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(min_length=1, max_length=20_000)


class ConsentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    consent: bool


def limit(request: Request, session_id: str) -> None:
    rules = [(settings.rate_per_minute, 60), (settings.rate_per_hour, 3600), (settings.rate_per_day, 86400)]
    wait = (limiter.check(f"ip:{client_ip(request)}", rules)
            or limiter.check(f"s:{session_id}", rules)
            or limiter.check("global", [(settings.global_per_day, 86400)]))
    if wait:
        raise HTTPException(429, "Too many messages. Please wait a moment.", {"Retry-After": str(wait)})


@app.get("/api/health")
def health():
    return {"status": "ok", "version": VERSION}


@app.post("/api/chat")
async def chat(body: ChatRequest, request: Request, response: Response, x_session_id: str | None = Header(None, max_length=100)):
    if len(body.message) > settings.max_message_length:
        raise HTTPException(413, f"Messages are limited to {settings.max_message_length} characters.")
    if not body.message.strip():
        raise HTTPException(422, "Message is empty.")
    session_id, session = memory.get_session(x_session_id)
    limit(request, session_id)
    response.headers["X-Session-Id"] = session_id
    return await run_in_threadpool(chat_service.handle, body.message, session_id, session)


@app.post("/api/memory/consent")
def consent(body: ConsentRequest, request: Request, response: Response, x_session_id: str | None = Header(None, max_length=100)):
    if not settings.enable_memory:
        raise HTTPException(403, "Saved memory is turned off.")
    session_id, _ = memory.get_session(x_session_id)
    limit(request, session_id)
    response.headers["X-Session-Id"] = session_id
    if body.consent:
        memory.save_session_memory(session_id, memory.get_session_memory(session_id) or {})
    else:
        memory.delete_session_memory(session_id)
    return {"consent": body.consent}


@app.get("/api/memory/status")
def memory_status(x_session_id: str | None = Header(None, max_length=100)):
    saved = memory.get_session_memory(x_session_id) if x_session_id else None
    return {"available": settings.enable_memory, "consent": bool(saved), "saved": saved}


@app.delete("/api/memory")
def delete_memory(x_session_id: str | None = Header(None, max_length=100)):
    if x_session_id:
        memory.delete_session_memory(x_session_id)
    return {"deleted": True}


@app.post("/api/conversation/clear")
def clear(x_session_id: str | None = Header(None, max_length=100)):
    if x_session_id:
        memory.clear_conversation(x_session_id)
    return {"cleared": True}


app.include_router(pixelator_router, prefix="/api")
