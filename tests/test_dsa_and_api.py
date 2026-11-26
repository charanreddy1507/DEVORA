"""
Automated tests covering:
- All core DSA structures (Queue, Stack, MaxHeap, PrefixTrie, SocialGraph BFS/Jaccard, CommentNode Tree)
- JSON persistence across restarts
- FastAPI endpoints (auth, connections, search, text & image posts, likes, nested comments)
"""

import io
from pathlib import Path
import sys

from fastapi.testclient import TestClient

# Ensure project root is importable
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from backend.core.engine import NetworkEngine
from backend.core.feed import Post
from backend.core.structures import MaxHeap, Queue, Stack
from backend.core.trie import PrefixTrie
import backend.api as api_module


def test_queue_stack_and_maxheap():
    q = Queue()
    q.enqueue("a")
    q.enqueue("b")
    assert q.dequeue() == "a"
    assert q.peek() == "b"

    s = Stack()
    s.push("u1")
    s.push("u2")
    assert s.pop() == "u2"
    assert s.pop() == "u1"

    h = MaxHeap()
    h.push(1.0, "low")
    h.push(5.0, "high")
    h.push(3.0, "mid")
    assert h.pop()[1] == "high"
    assert h.pop()[1] == "mid"
    assert h.pop()[1] == "low"


def test_prefix_trie_search():
    trie = PrefixTrie()
    trie.index_user("aarav", "Aarav Sharma")
    trie.index_user("diya", "Diya Nair")
    trie.index_user("aditya", "Aditya Verma")

    assert trie.search_prefix("aa") == ["aarav"]
    assert trie.search_prefix("sh") == ["aarav"]  # Last name match
    assert set(trie.search_prefix("a")) == {"aarav", "aditya"}
    assert trie.search_prefix("zzz") == []


def test_graph_bfs_mutuals_jaccard_and_persistence(tmp_path):
    data_file = tmp_path / "data.json"
    eng = NetworkEngine(storage_path=data_file)

    eng.signup("u1", "pass1", "User One", "CSAI", "II")
    eng.signup("u2", "pass2", "User Two", "CSAI", "II")
    eng.signup("u3", "pass3", "User Three", "EVE", "II")
    eng.signup("u4", "pass4", "User Four", "EECS", "III")

    # u1 -> u2 -> u3 -> u4
    eng.send_request("u1", "u2")
    eng.accept_request("u2", "u1")
    eng.send_request("u2", "u3")
    eng.accept_request("u3", "u2")
    eng.send_request("u3", "u4")
    eng.accept_request("u4", "u3")

    deg, path = eng.graph.degree_and_shortest_path("u1", "u4")
    assert deg == 3
    assert path == ["u1", "u2", "u3", "u4"]

    assert eng.graph.get_mutual_connections("u1", "u3") == ["u2"]

    # u3 should be recommended to u1 (2-hop neighbor with Jaccard > 0)
    recs = eng.graph.people_you_may_know("u1", limit=3)
    assert recs[0]["username"] == "u3"
    assert recs[0]["jaccard_score"] > 0

    # Reload from JSON to verify persistence
    eng2 = NetworkEngine(storage_path=data_file)
    deg2, path2 = eng2.graph.degree_and_shortest_path("u1", "u4")
    assert deg2 == 3
    assert path2 == ["u1", "u2", "u3", "u4"]
    assert eng2.login("u1", "pass1")["user"]["username"] == "u1"


def test_post_likes_nested_comments_and_heap_feed(tmp_path):
    data_file = tmp_path / "data.json"
    eng = NetworkEngine(storage_path=data_file)
    eng.signup("alice", "pass1", "Alice", "CSAI", "II")
    eng.signup("bob", "pass2", "Bob", "CSAI", "II")
    eng.send_request("alice", "bob")
    eng.accept_request("bob", "alice")

    p_old = Post("bob", "Older post", created_at=100.0)
    p_new = Post("bob", "Newer post", created_at=200.0)
    eng.feed.add_post(p_old)
    eng.feed.add_post(p_new)

    c1 = eng.add_comment(p_new.post_id, "alice", "Top comment")
    c2 = eng.add_comment(p_new.post_id, "bob", "Nested reply", parent_comment_id=c1["comment_id"])
    eng.add_comment(p_new.post_id, "alice", "Deep reply", parent_comment_id=c2["comment_id"])
    eng.toggle_like(p_new.post_id, "alice")

    feed = eng.get_home_feed("alice")
    assert [p["text"] for p in feed] == ["Newer post", "Older post"]
    assert feed[0]["like_count"] == 1
    assert feed[0]["comment_count"] == 3
    assert feed[0]["comments"][0]["replies"][0]["replies"][0]["text"] == "Deep reply"


def test_fastapi_end_to_end(tmp_path, monkeypatch):
    # Isolate API storage to tmp_path so real storage/data.json stays clean
    test_data = tmp_path / "api_data.json"
    test_uploads = tmp_path / "uploads"
    test_uploads.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(api_module, "UPLOADS_DIR", test_uploads)
    monkeypatch.setattr(api_module, "engine", NetworkEngine(storage_path=test_data))

    client = TestClient(api_module.app)

    r1 = client.post("/api/auth/signup", json={
        "username": "nanda",
        "password": "secret",
        "name": "Nanda Kumar",
        "programme": "B.Tech CSAI",
        "year": "II Year",
        "bio": "DSA project",
        "skills": ["Python", "React"],
    })
    assert r1.status_code == 200
    tok1 = r1.json()["token"]

    r2 = client.post("/api/auth/signup", json={
        "username": "riya",
        "password": "secret",
        "name": "Riya Sen",
        "programme": "B.Tech EVE",
        "year": "II Year",
    })
    assert r2.status_code == 200
    tok2 = r2.json()["token"]

    # Connect nanda <-> riya
    assert client.post("/api/connections/request/riya", headers={"Authorization": f"Bearer {tok1}"}).status_code == 200
    assert client.post("/api/connections/accept/nanda", headers={"Authorization": f"Bearer {tok2}"}).status_code == 200

    # Image + text post from riya
    fake_png = io.BytesIO(b"\x89PNG\r\n\x1a\nfakeimage")
    post_res = client.post(
        "/api/posts",
        data={"text": "Circuit prototype"},
        files={"image": ("proto.png", fake_png, "image/png")},
        headers={"Authorization": f"Bearer {tok2}"},
    )
    assert post_res.status_code == 200
    post_id = post_res.json()["post"]["post_id"]
    assert post_res.json()["post"]["image_url"].startswith("/uploads/")

    # Nanda sees Riya's post in feed, likes it, and comments + replies
    feed_res = client.get("/api/feed", headers={"Authorization": f"Bearer {tok1}"})
    assert len(feed_res.json()["posts"]) == 1
    assert client.post(f"/api/posts/{post_id}/like", headers={"Authorization": f"Bearer {tok1}"}).json()["like_count"] == 1

    c_res = client.post(
        f"/api/posts/{post_id}/comments",
        json={"text": "Looks great!"},
        headers={"Authorization": f"Bearer {tok1}"},
    )
    cid = c_res.json()["comment"]["comment_id"]
    r_res = client.post(
        f"/api/posts/{post_id}/comments",
        json={"text": "Thanks!", "parent_comment_id": cid},
        headers={"Authorization": f"Bearer {tok2}"},
    )
    assert r_res.status_code == 200

    # Search via Trie
    s_res = client.get("/api/search?q=ri", headers={"Authorization": f"Bearer {tok1}"})
    assert s_res.json()["results"][0]["username"] == "riya"

    # Change password via Settings endpoint
    cp_res = client.post(
        "/api/auth/change-password",
        json={"current_password": "secret", "new_password": "newsecret"},
        headers={"Authorization": f"Bearer {tok1}"},
    )
    assert cp_res.status_code == 200
    assert client.post("/api/auth/login", json={"username": "nanda", "password": "newsecret"}).status_code == 200

    # Groups & Graph Connected Communities
    grp_res = client.post(
        "/api/groups",
        json={"name": "DSA Circle", "description": "Graph and Trie practice"},
        headers={"Authorization": f"Bearer {tok1}"},
    )
    assert grp_res.status_code == 200
    gid = grp_res.json()["group"]["group_id"]
    assert client.post(f"/api/groups/{gid}/join", headers={"Authorization": f"Bearer {tok2}"}).status_code == 200
    g_list = client.get("/api/groups", headers={"Authorization": f"Bearer {tok1}"}).json()
    assert g_list["my_groups"][0]["member_count"] == 2
    assert len(g_list["communities"]) == 1  # nanda & riya form 1 connected component
