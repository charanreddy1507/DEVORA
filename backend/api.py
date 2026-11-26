"""
Thin FastAPI routing layer over the pure Python NetworkEngine.
Handles HTTP requests, image uploads, and serves the simple React frontend.
"""

from pathlib import Path
import shutil
import uuid

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .core.engine import NetworkEngine

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
STORAGE_DIR = BASE_DIR / "storage"
DATA_FILE = STORAGE_DIR / "data.json"
UPLOADS_DIR = STORAGE_DIR / "uploads"
FRONTEND_DIR = PROJECT_ROOT / "frontend"

UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

engine = NetworkEngine(storage_path=DATA_FILE)

app = FastAPI(title="DEVORA - DSA Mini Project")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def disable_frontend_cache(request: Request, call_next):
    response = await call_next(request)
    if request.url.path == "/" or request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return response

# Serve uploaded post images
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")


# ------------------------------------------------------------------
# Request Schemas
# ------------------------------------------------------------------
class SignupRequest(BaseModel):
    username: str
    password: str
    name: str
    programme: str = "B.Tech CSAI"
    year: str = "II Year"
    bio: str = ""
    skills: list[str] = []


class LoginRequest(BaseModel):
    username: str
    password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


class ProfileUpdateRequest(BaseModel):
    name: str | None = None
    programme: str | None = None
    year: str | None = None
    bio: str | None = None
    skills: list[str] | None = None


class CommentRequest(BaseModel):
    text: str
    parent_comment_id: str | None = None


class GroupCreateRequest(BaseModel):
    name: str
    description: str = ""


# ------------------------------------------------------------------
# Auth Dependency
# ------------------------------------------------------------------
def get_current_user(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid token.")
    token = authorization.removeprefix("Bearer ").strip()
    try:
        return engine.authenticate(token)
    except PermissionError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


# ------------------------------------------------------------------
# Auth Routes
# ------------------------------------------------------------------
@app.post("/api/auth/signup")
def signup(req: SignupRequest):
    try:
        return engine.signup(
            username=req.username,
            password=req.password,
            name=req.name,
            programme=req.programme,
            year=req.year,
            bio=req.bio,
            skills=req.skills,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/auth/login")
def login(req: LoginRequest):
    try:
        return engine.login(req.username, req.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@app.post("/api/auth/logout")
def logout(authorization: str | None = Header(default=None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        engine.logout(token)
    return {"ok": True}


@app.get("/api/auth/me")
def me(current_user: str = Depends(get_current_user)):
    return {"user": engine._public_user(engine.users[current_user])}


@app.post("/api/auth/change-password")
def change_password(
    req: ChangePasswordRequest,
    current_user: str = Depends(get_current_user),
):
    try:
        engine.change_password(current_user, req.current_password, req.new_password)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ------------------------------------------------------------------
# Profile & Navigation Stack Routes
# ------------------------------------------------------------------
@app.get("/api/users/{username}")
def get_profile(
    username: str,
    record_history: bool = True,
    current_user: str = Depends(get_current_user),
):
    try:
        return engine.get_profile(current_user, username, record_history=record_history)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.put("/api/users/me")
def update_my_profile(
    req: ProfileUpdateRequest,
    current_user: str = Depends(get_current_user),
):
    try:
        user = engine.update_profile(
            username=current_user,
            name=req.name,
            programme=req.programme,
            year=req.year,
            bio=req.bio,
            skills=req.skills,
        )
        return {"user": user}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/nav/back")
def nav_back(current_user: str = Depends(get_current_user)):
    prev_user = engine.go_back_profile(current_user)
    return {"previous_username": prev_user, "history": engine.get_nav_history(current_user)}


# ------------------------------------------------------------------
# Search (Trie Prefix Search & Post Search)
# ------------------------------------------------------------------
@app.get("/api/search")
def search_users(q: str = "", current_user: str = Depends(get_current_user)):
    return {"results": engine.search_users(q, limit=10, viewer=current_user)}


@app.get("/api/posts/search")
def search_posts(q: str = "", current_user: str = Depends(get_current_user)):
    return {"posts": engine.search_posts(q, viewer=current_user)}


@app.get("/api/posts/liked")
def liked_posts(current_user: str = Depends(get_current_user)):
    return {"posts": engine.get_liked_posts(current_user)}


# ------------------------------------------------------------------
# Groups & Communities (Hash Table + Graph Connected Components)
# ------------------------------------------------------------------
@app.get("/api/groups")
def get_groups(current_user: str = Depends(get_current_user)):
    return engine.get_groups_overview(current_user)


@app.post("/api/groups")
def create_group(req: GroupCreateRequest, current_user: str = Depends(get_current_user)):
    try:
        return {"group": engine.create_group(current_user, req.name, req.description)}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/groups/{group_id}/join")
def join_group(group_id: str, current_user: str = Depends(get_current_user)):
    try:
        return {"group": engine.join_group(group_id, current_user)}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/groups/{group_id}/leave")
def leave_group(group_id: str, current_user: str = Depends(get_current_user)):
    try:
        return {"group": engine.leave_group(group_id, current_user)}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# ------------------------------------------------------------------
# Connections & Graph Routes
# ------------------------------------------------------------------
@app.get("/api/connections")
def get_connections(current_user: str = Depends(get_current_user)):
    return engine.get_network_overview(current_user)


@app.post("/api/connections/request/{target}")
def send_request(target: str, current_user: str = Depends(get_current_user)):
    try:
        engine.send_request(current_user, target)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/connections/accept/{sender}")
def accept_request(sender: str, current_user: str = Depends(get_current_user)):
    try:
        engine.accept_request(current_user, sender)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/connections/reject/{sender}")
def reject_request(sender: str, current_user: str = Depends(get_current_user)):
    try:
        engine.reject_request(current_user, sender)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/connections/cancel/{receiver}")
def cancel_request(receiver: str, current_user: str = Depends(get_current_user)):
    try:
        engine.cancel_request(current_user, receiver)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.delete("/api/connections/{other}")
def remove_connection(other: str, current_user: str = Depends(get_current_user)):
    try:
        engine.remove_connection(current_user, other)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/connections/path/{target}")
def get_connection_path(target: str, current_user: str = Depends(get_current_user)):
    try:
        return engine.get_connection_path(current_user, target)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


# ------------------------------------------------------------------
# Posts, Image Upload, Likes & Nested Comments
# ------------------------------------------------------------------
@app.get("/api/feed")
def get_feed(
    include_self: bool = False,
    current_user: str = Depends(get_current_user),
):
    return {"posts": engine.get_home_feed(current_user, include_self=include_self)}


@app.post("/api/posts")
def create_post(
    text: str = Form(""),
    image: UploadFile | None = File(default=None),
    current_user: str = Depends(get_current_user),
):
    image_url: str | None = None
    if image is not None and image.filename:
        ext = Path(image.filename).suffix.lower()
        if ext not in {".png", ".jpg", ".jpeg", ".gif", ".webp"}:
            raise HTTPException(status_code=400, detail="Unsupported image format.")
        filename = f"{uuid.uuid4().hex}{ext}"
        dest = UPLOADS_DIR / filename
        with open(dest, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        image_url = f"/uploads/{filename}"

    try:
        post = engine.create_post(author=current_user, text=text, image_url=image_url)
        return {"post": post}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.delete("/api/posts/{post_id}")
def delete_post(post_id: str, current_user: str = Depends(get_current_user)):
    try:
        engine.delete_post(post_id, current_user)
        return {"ok": True}
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc


@app.post("/api/posts/{post_id}/like")
def toggle_like(post_id: str, current_user: str = Depends(get_current_user)):
    try:
        return engine.toggle_like(post_id, current_user)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/posts/{post_id}/comments")
def add_comment(
    post_id: str,
    req: CommentRequest,
    current_user: str = Depends(get_current_user),
):
    try:
        comment = engine.add_comment(
            post_id=post_id,
            author=current_user,
            text=req.text,
            parent_comment_id=req.parent_comment_id,
        )
        return {"comment": comment}
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ------------------------------------------------------------------
# Serve Simple React Frontend
# ------------------------------------------------------------------
if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="frontend")


@app.get("/")
def serve_index():
    index_path = FRONTEND_DIR / "index.html"
    if index_path.exists():
        return FileResponse(str(index_path))
    return {"message": "Backend running. Frontend index.html not found."}
