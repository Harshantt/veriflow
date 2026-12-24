from __future__ import annotations

import os
from pathlib import Path

import psycopg
from psycopg.rows import dict_row

LOCAL_DATABASE_URL = "postgresql://veriflow:veriflow@127.0.0.1:5432/veriflow"


def database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if url:
        return url
    if os.getenv("CURSOR_APP_ID", "").strip():
        raise RuntimeError("DATABASE_URL is not set")
    return LOCAL_DATABASE_URL


def connect() -> psycopg.Connection:
    return psycopg.connect(database_url(), row_factory=dict_row)


def migrate() -> None:
    folder = Path(__file__).resolve().parent / "migrations"
    with connect() as conn:
        conn.execute(
            "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())"
        )
        done = {row["name"] for row in conn.execute("select name from schema_migrations")}
        for path in sorted(folder.glob("*.sql")):
            if path.name in done:
                continue
            conn.execute(path.read_text())
            conn.execute("insert into schema_migrations (name) values (%s)", (path.name,))
        conn.commit()
