from __future__ import annotations

import asyncio
import hashlib
import os
import re
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Literal

import bcrypt
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from db import connect, ensure_schema

SESSION_COOKIE = "veriflow_session"
SESSION_DAYS = 7
MAX_IMAGE_CHARS = 420_000
COUNTRIES = {
    "India",
    "United States",
    "United Kingdom",
    "Singapore",
    "United Arab Emirates",
    "Germany",
    "France",
    "Indonesia",
    "Nigeria",
    "Brazil",
    "Mexico",
    "Philippines",
    "Vietnam",
    "Bangladesh",
    "Kenya",
    "South Africa",
    "Canada",
    "Australia",
    "Japan",
    "South Korea",
}
KYC_FIELDS = {
    "fullName": 80,
    "email": 120,
    "phone": 15,
    "nationality": 40,
    "docType": 40,
    "address": 160,
}
KYB_FIELDS = {
    "businessName": 100,
    "registrationId": 40,
    "country": 40,
    "representative": 80,
    "email": 120,
    "phone": 15,
    "role": 20,
}
DOC_TYPES = {"passport", "national_id", "driving_license"}
ROLES = {"director", "ubo"}
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_RE = re.compile(r"^[0-9]{10,15}$")

app = FastAPI(title="VeriFlow API", version="2.0.0")
attempts: dict[str, tuple[int, float]] = {}


class AuthBody(BaseModel):
    email: str = Field(max_length=120)
    password: str = Field(max_length=72)


class VerifyBody(BaseModel):
    flow: Literal["kyc", "kyb"]
    details: dict[str, str]
    documentImage: str
    selfieImage: str
    documentBytes: int = Field(ge=1, le=400_000)
    selfieBytes: int = Field(ge=1, le=400_000)
    attemptKey: str = Field(min_length=8, max_length=80)


@app.on_event("startup")
def on_startup() -> None:
    ensure_schema()


@app.middleware("http")
async def prepare_schema(request: Request, call_next):
    if request.url.path not in {"/health", "/api/health"}:
        ensure_schema()
    return await call_next(request)


def refuse_cross_site_writes(request: Request) -> None:
    site = request.headers.get("sec-fetch-site")
    if site is not None:
        if site not in ("same-origin", "none"):
            raise HTTPException(status_code=403, detail="forbidden")
        return
    origin = request.headers.get("origin")
    if not origin or origin == "null":
        raise HTTPException(status_code=403, detail="forbidden")


def normalize_email(value: str) -> str:
    return value.strip().lower()


def valid_password(value: str) -> bool:
    return 8 <= len(value) <= 72


def too_many(key: str) -> bool:
    now = time.time()
    count, reset_at = attempts.get(key, (0, now + 15 * 60))
    if reset_at < now:
        attempts[key] = (1, now + 15 * 60)
        return False
    attempts[key] = (count + 1, reset_at)
    return count + 1 > 12


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def set_session_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        SESSION_COOKIE,
        token,
        httponly=True,
        samesite="lax",
        secure=bool(os.getenv("CURSOR_APP_ID", "").strip()),
        max_age=SESSION_DAYS * 24 * 60 * 60,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, path="/")


def current_user(request: Request) -> dict[str, str] | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token or len(token) > 128:
        return None
    with connect() as conn:
        row = conn.execute(
            """
            select users.id, users.email, sessions.expires_at
            from sessions
            join users on users.id = sessions.user_id
            where sessions.token_hash = %s
            """,
            (hash_token(token),),
        ).fetchone()
        if not row:
            return None
        expires = row["expires_at"]
        if isinstance(expires, datetime) and expires <= datetime.now(timezone.utc):
            conn.execute("delete from sessions where token_hash = %s", (hash_token(token),))
            conn.commit()
            return None
    return {"id": row["id"], "email": row["email"]}


def require_user(request: Request) -> dict[str, str]:
    user = current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="unauthorized")
    return user


def jpeg_ok(value: str) -> bool:
    return value.startswith("data:image/jpeg;base64,") and len(value) <= MAX_IMAGE_CHARS


def clean_details(flow: str, details: dict[str, str]) -> dict[str, str]:
    fields = KYC_FIELDS if flow == "kyc" else KYB_FIELDS
    cleaned: dict[str, str] = {}
    for name, limit in fields.items():
        value = details.get(name)
        if not isinstance(value, str):
            raise HTTPException(status_code=400, detail="invalid")
        trimmed = value.strip()
        if not trimmed or len(trimmed) > limit:
            raise HTTPException(status_code=400, detail="invalid")
        if name == "email" and not EMAIL_RE.match(trimmed):
            raise HTTPException(status_code=400, detail="invalid")
        if name == "phone" and not PHONE_RE.match(trimmed):
            raise HTTPException(status_code=400, detail="invalid")
        if name in {"nationality", "country"} and trimmed not in COUNTRIES:
            raise HTTPException(status_code=400, detail="invalid")
        if name == "docType" and trimmed not in DOC_TYPES:
            raise HTTPException(status_code=400, detail="invalid")
        if name == "role" and trimmed not in ROLES:
            raise HTTPException(status_code=400, detail="invalid")
        cleaned[name] = trimmed
    return cleaned


def title_of(flow: str, details: dict[str, Any]) -> str:
    if flow == "kyb":
        return str(details.get("businessName") or details.get("email") or "Business")
    return str(details.get("fullName") or details.get("email") or "Individual")


def as_details(value: Any) -> dict[str, str]:
    if isinstance(value, str):
        import json

        parsed = json.loads(value)
        return parsed if isinstance(parsed, dict) else {}
    if isinstance(value, dict):
        return {str(key): str(item) for key, item in value.items()}
    return {}


def record_from_row(row: dict[str, Any], include_images: bool) -> dict[str, Any]:
    details = as_details(row["details"])
    flow = "kyb" if row["flow"] == "kyb" else "kyc"
    created = row["created_at"]
    created_at = created.isoformat() if isinstance(created, datetime) else str(created)
    payload = {
        "id": row["id"],
        "flow": flow,
        "status": row["status"],
        "reference": row["reference"],
        "riskBand": row["risk_band"],
        "createdAt": created_at,
        "title": title_of(flow, details),
    }
    if include_images:
        payload["details"] = details
        payload["documentImage"] = row["document_image"]
        payload["selfieImage"] = row["selfie_image"]
    return payload


@app.get("/health")
@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/auth/register")
def register(request: Request, body: AuthBody) -> JSONResponse:
    refuse_cross_site_writes(request)
    email = normalize_email(body.email)
    if not EMAIL_RE.match(email) or not valid_password(body.password):
        return JSONResponse({"error": "invalid"}, status_code=400)
    if too_many(f"register:{email}"):
        return JSONResponse({"error": "limited"}, status_code=429)
    user_id = str(uuid.uuid4())
    password_hash = bcrypt.hashpw(body.password.encode(), bcrypt.gensalt(rounds=12)).decode()
    try:
        with connect() as conn:
            existing = conn.execute("select id from users where email = %s", (email,)).fetchone()
            if existing:
                return JSONResponse({"error": "taken"}, status_code=409)
            conn.execute(
                "insert into users (id, email, password_hash) values (%s, %s, %s)",
                (user_id, email, password_hash),
            )
            conn.commit()
    except Exception:
        return JSONResponse({"error": "taken"}, status_code=409)
    return issue_session(user_id, email)


@app.post("/api/auth/login")
def login(request: Request, body: AuthBody) -> JSONResponse:
    refuse_cross_site_writes(request)
    email = normalize_email(body.email)
    if not EMAIL_RE.match(email) or not valid_password(body.password):
        return JSONResponse({"error": "invalid_credentials"}, status_code=401)
    if too_many(f"login:{email}"):
        return JSONResponse({"error": "limited"}, status_code=429)
    with connect() as conn:
        row = conn.execute(
            "select id, email, password_hash from users where email = %s",
            (email,),
        ).fetchone()
    if not row or not bcrypt.checkpw(body.password.encode(), row["password_hash"].encode()):
        return JSONResponse({"error": "invalid_credentials"}, status_code=401)
    return issue_session(row["id"], row["email"])


def issue_session(user_id: str, email: str) -> JSONResponse:
    token = secrets.token_hex(32)
    expires = datetime.now(timezone.utc) + timedelta(days=SESSION_DAYS)
    with connect() as conn:
        conn.execute(
            "insert into sessions (token_hash, user_id, expires_at) values (%s, %s, %s)",
            (hash_token(token), user_id, expires),
        )
        conn.commit()
    response = JSONResponse({"email": email})
    set_session_cookie(response, token)
    return response


@app.post("/api/auth/logout")
def logout(request: Request) -> JSONResponse:
    refuse_cross_site_writes(request)
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        with connect() as conn:
            conn.execute("delete from sessions where token_hash = %s", (hash_token(token),))
            conn.commit()
    response = JSONResponse({"ok": True})
    clear_session_cookie(response)
    return response


@app.get("/api/auth/me")
def me(request: Request) -> dict[str, str | None]:
    user = current_user(request)
    return {"email": user["email"] if user else None}


@app.get("/api/applications")
def list_applications(request: Request) -> dict[str, list[dict[str, Any]]]:
    user = require_user(request)
    with connect() as conn:
        rows = conn.execute(
            """
            select id, flow, status, reference, risk_band, created_at, details,
                   null as document_image, null as selfie_image
            from applications
            where user_id = %s
            order by created_at desc
            limit 50
            """,
            (user["id"],),
        ).fetchall()
    return {"applications": [record_from_row(row, False) for row in rows]}


@app.get("/api/applications/{application_id}")
def get_application(application_id: str, request: Request) -> dict[str, Any]:
    user = require_user(request)
    if not re.fullmatch(r"[0-9a-fA-F-]{36}", application_id):
        raise HTTPException(status_code=404, detail="not_found")
    with connect() as conn:
        row = conn.execute(
            """
            select id, flow, status, reference, risk_band, created_at, details, document_image, selfie_image
            from applications
            where user_id = %s and id = %s
            """,
            (user["id"], application_id),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="not_found")
    return {"application": record_from_row(row, True)}


def claim_fail_once(user_id: str, attempt_key: str) -> bool:
    with connect() as conn:
        row = conn.execute(
            """
            insert into verify_fail_once (user_id, attempt_key)
            values (%s, %s)
            on conflict do nothing
            returning attempt_key
            """,
            (user_id, attempt_key),
        ).fetchone()
        conn.commit()
    return row is not None


@app.post("/api/verify")
async def verify(
    request: Request,
    body: VerifyBody,
    simulate: Literal["fast", "slow", "fail_once"] = "fast",
) -> dict[str, Any]:
    refuse_cross_site_writes(request)
    user = require_user(request)
    if not jpeg_ok(body.documentImage) or not jpeg_ok(body.selfieImage):
        raise HTTPException(status_code=400, detail="invalid")
    details = clean_details(body.flow, body.details)
    if simulate == "fail_once" and claim_fail_once(user["id"], body.attemptKey):
        raise HTTPException(status_code=503, detail="simulated_failure")
    if simulate == "slow":
        await asyncio.sleep(2.5)

    with connect() as conn:
        existing = conn.execute(
            """
            select id, flow, status, reference, risk_band, created_at, details, document_image, selfie_image
            from applications
            where user_id = %s and attempt_key = %s
            """,
            (user["id"], body.attemptKey),
        ).fetchone()
        if existing:
            saved = record_from_row(existing, False)
            return {
                "session_id": saved["reference"],
                "application_id": saved["id"],
                "risk_band": saved["riskBand"],
            }
        application_id = str(uuid.uuid4())
        reference = f"VF-{uuid.uuid4().hex[:10].upper()}"
        risk_band = "medium" if body.documentBytes < 8_000 else "low"
        import json

        conn.execute(
            """
            insert into applications (
              id, user_id, flow, details, document_image, selfie_image,
              document_bytes, selfie_bytes, status, reference, risk_band, attempt_key
            ) values (%s, %s, %s, %s::jsonb, %s, %s, %s, %s, 'accepted', %s, %s, %s)
            """,
            (
                application_id,
                user["id"],
                body.flow,
                json.dumps(details),
                body.documentImage,
                body.selfieImage,
                body.documentBytes,
                body.selfieBytes,
                reference,
                risk_band,
                body.attemptKey,
            ),
        )
        conn.commit()
    return {"session_id": reference, "application_id": application_id, "risk_band": risk_band}
