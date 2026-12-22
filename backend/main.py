import os
import sqlite3
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Annotated, Any

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.sessions import SessionMiddleware

from .database import get_db, init_db
from .schemas import LoginRequest, SignupRequest
from .security import hash_password, verify_password

ROOT_DIR = Path(__file__).resolve().parents[1]
load_dotenv(ROOT_DIR / ".env")

SESSION_SECRET = os.getenv("SESSION_SECRET", "")
APP_ORIGIN = os.getenv("APP_ORIGIN", "").rstrip("/")

if len(SESSION_SECRET) < 32:
    raise RuntimeError("SESSION_SECRET must be set to at least 32 characters.")
if not APP_ORIGIN:
    raise RuntimeError("APP_ORIGIN must be set to the frontend origin.")


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="Lasagna Lending API", lifespan=lifespan)
app.add_middleware(
    SessionMiddleware,
    secret_key=SESSION_SECRET,
    session_cookie="lasagna_session",
    max_age=60 * 60 * 24 * 7,
    same_site="lax",
    https_only=APP_ORIGIN.startswith("https:"),
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[APP_ORIGIN],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

Db = Annotated[sqlite3.Connection, Depends(get_db)]


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _: Request, exception: RequestValidationError
) -> JSONResponse:
    field_errors: dict[str, str] = {}
    for error in exception.errors():
        location = error["loc"]
        if len(location) >= 2 and location[0] == "body":
            field_name = str(location[-1])
            if field_name not in field_errors:
                message = str(error["msg"]).removeprefix("Value error, ")
                field_errors[field_name] = message
    return JSONResponse(
        status_code=422,
        content={
            "detail": "Please correct the highlighted fields.",
            "errors": field_errors,
        },
    )


def error_response(
    detail: str, status_code: int, errors: dict[str, str] | None = None
) -> JSONResponse:
    content: dict[str, Any] = {"detail": detail}
    if errors:
        content["errors"] = errors
    return JSONResponse(status_code=status_code, content=content)


def mask_email(email: str) -> str:
    local, domain = email.split("@", 1)
    return f"{local[0]}***@{domain}"


def session_payload(db: sqlite3.Connection, user_id: int) -> dict[str, Any]:
    user = db.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if user is None:
        return {"authenticated": False}
    application = db.execute(
        """
        SELECT id, requested_amount, status, created_at
        FROM applications
        WHERE user_id = ?
        ORDER BY id DESC
        LIMIT 1
        """,
        (user_id,),
    ).fetchone()
    amount = application["requested_amount"] if application else 0
    return {
        "authenticated": True,
        "profile": {
            "name": f"{user['first_name']} {user['last_name']}",
            "email": mask_email(user["email"]),
            "phone_number": f"(***) ***-{user['phone_number'][-4:]}",
            "dob": "**/**/****",
            "address": f"********, {user['city']}, {user['state']} *****",
            "ssn": f"***-**-{user['ssn_last4']}",
        },
        "application": {
            "id": application["id"],
            "requested_amount": f"{amount // 100}.{amount % 100:02d}",
            "status": application["status"],
            "created_at": application["created_at"],
        }
        if application
        else None,
    }


@app.post("/api/auth/signup", status_code=201, response_model=None)
def signup(
    request: Request, payload: SignupRequest, db: Db
) -> dict[str, Any] | JSONResponse:
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    password_hash = hash_password(payload.password)
    amount_cents = int(Decimal(payload.loan_amount) * 100)
    try:
        with db:
            cursor = db.execute(
                """
                INSERT INTO users (
                    email, password_hash, phone_number, first_name, last_name,
                    dob, address_line1, city, state, postal_code, ssn_last4,
                    created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    payload.email,
                    password_hash,
                    payload.phone_number,
                    payload.first_name,
                    payload.last_name,
                    payload.dob,
                    payload.address_line1,
                    payload.city,
                    payload.state,
                    payload.postal_code,
                    payload.ssn,
                    now,
                ),
            )
            user_id = cursor.lastrowid
            db.execute(
                """
                INSERT INTO applications (
                    user_id, requested_amount, status, created_at
                ) VALUES (?, ?, 'submitted', ?)
                """,
                (user_id, amount_cents, now),
            )
    except sqlite3.IntegrityError:
        return error_response(
            "An account already exists with that email or phone number.",
            409,
            {
                "email": "Email or phone number is already registered.",
                "phone_number": "Email or phone number is already registered.",
            },
        )

    request.session.clear()
    request.session["user_id"] = user_id
    return session_payload(db, user_id)


@app.post("/api/auth/login", response_model=None)
def login(
    request: Request, payload: LoginRequest, db: Db
) -> dict[str, Any] | JSONResponse:
    user = db.execute(
        "SELECT * FROM users WHERE phone_number = ?", (payload.phone_number,)
    ).fetchone()
    if user is None or not verify_password(payload.password, user["password_hash"]):
        return error_response("Phone number or password is incorrect.", 401)

    request.session.clear()
    request.session["user_id"] = user["id"]
    return session_payload(db, user["id"])


@app.post("/api/auth/logout")
def logout(request: Request) -> dict[str, bool]:
    request.session.clear()
    return {"ok": True}


@app.get("/api/auth/session")
def session(request: Request, db: Db) -> dict[str, Any]:
    user_id = request.session.get("user_id")
    if not isinstance(user_id, int):
        return {"authenticated": False}
    payload = session_payload(db, user_id)
    if not payload["authenticated"]:
        request.session.clear()
    return payload
