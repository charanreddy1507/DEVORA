"""
Core NetworkEngine coordinating all in-memory data structures and JSON persistence.
Database/JSON is ONLY used to load data on startup and save state on changes.
All graph traversals, prefix searches, feed merges, recommendations, and comment
tree operations run strictly in Python memory.
"""

import hashlib
import hmac
import json
from pathlib import Path
import secrets
import time

from .feed import FeedManager, Post
from .graph import SocialGraph
from .structures import Stack
from .trie import PrefixTrie


class NetworkEngine:
    """Main in-memory engine decoupled from any web framework or UI."""

    def __init__(self, storage_path: str | Path | None = None) -> None:
        self.storage_path = Path(storage_path) if storage_path else None

        # Hash Table: username -> user record (including hashed password & profile)
        self.users: dict[str, dict] = {}
        # Hash Table: session token -> username
        self.sessions: dict[str, str] = {}
        # Stack per user for profile navigation history (Back button)
        self.nav_stacks: dict[str, Stack] = {}

        # Core DSA modules
        self.graph = SocialGraph()
        self.trie = PrefixTrie()
        self.feed = FeedManager()
        # Hash Table: group_id -> group record (with members stored as a set)
        self.groups: dict[str, dict] = {}

        if self.storage_path and self.storage_path.exists():
            self.load()

    # ------------------------------------------------------------------
    # Password Hashing (hashlib SHA-256 + per-user random salt)
    # ------------------------------------------------------------------
    @staticmethod
    def _hash_password(password: str, salt: str | None = None) -> str:
        if salt is None:
            salt = secrets.token_hex(16)
        digest = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
        return f"{salt}${digest}"

    @staticmethod
    def _verify_password(password: str, stored_hash: str) -> bool:
        if "$" not in stored_hash:
            return False
        salt, expected_digest = stored_hash.split("$", 1)
        actual_digest = hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()
        return hmac.compare_digest(actual_digest, expected_digest)

    @staticmethod
    def _public_user(user: dict) -> dict:
        """Strip password_hash before returning user info to the UI."""
        return {
            "username": user["username"],
            "name": user["name"],
            "programme": user["programme"],
            "year": user["year"],
            "bio": user["bio"],
            "skills": user["skills"],
        }

    # ------------------------------------------------------------------
    # Persistence (JSON Load & Save)
    # ------------------------------------------------------------------
    def save(self) -> None:
        """Persist all users, graph edges/requests, and posts to JSON."""
        if not self.storage_path:
            return
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)

        # Store each undirected edge once as [u, v] with u < v
        edges: list[list[str]] = []
        for u, neighbors in self.graph.adj.items():
            for v in neighbors:
                if u < v:
                    edges.append([u, v])
        edges.sort()

        # Store pending requests preserving each receiver's Queue order
        pending_requests = {
            receiver: queue.to_list()
            for receiver, queue in self.graph.incoming_requests.items()
            if len(queue) > 0
        }

        posts_data = [
            post.to_dict()
            for post in sorted(self.feed.posts_by_id.values(), key=lambda p: p.created_at)
        ]

        groups_data = [
            {
                "group_id": g["group_id"],
                "name": g["name"],
                "description": g["description"],
                "creator": g["creator"],
                "members": sorted(g["members"]),
            }
            for g in self.groups.values()
        ]

        payload = {
            "users": list(self.users.values()),
            "edges": edges,
            "pending_requests": pending_requests,
            "posts": posts_data,
            "groups": groups_data,
        }

        with open(self.storage_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)

    def load(self) -> None:
        """Load JSON state into all in-memory data structures."""
        if not self.storage_path or not self.storage_path.exists():
            return

        with open(self.storage_path, "r", encoding="utf-8") as f:
            payload = json.load(f)

        self.users.clear()
        self.graph = SocialGraph()
        self.trie = PrefixTrie()
        self.feed = FeedManager()
        self.groups.clear()

        for u in payload.get("users", []):
            uname = u["username"]
            self.users[uname] = u
            self.graph.add_user(uname)
            self.trie.index_user(uname, u["name"])
            if uname not in self.nav_stacks:
                self.nav_stacks[uname] = Stack()

        for u, v in payload.get("edges", []):
            if u in self.users and v in self.users and u != v:
                self.graph.adj[u].add(v)
                self.graph.adj[v].add(u)

        for receiver, senders in payload.get("pending_requests", {}).items():
            if receiver not in self.users:
                continue
            for sender in senders:
                if sender in self.users and sender != receiver:
                    self.graph.incoming_requests[receiver].enqueue(sender)
                    self.graph.sent_requests[sender].add(receiver)

        for p_data in payload.get("posts", []):
            if p_data.get("author") in self.users:
                self.feed.add_post(Post.from_dict(p_data))

        for g_data in payload.get("groups", []):
            gid = g_data["group_id"]
            self.groups[gid] = {
                "group_id": gid,
                "name": g_data["name"],
                "description": g_data.get("description", ""),
                "creator": g_data.get("creator", ""),
                "members": set(m for m in g_data.get("members", []) if m in self.users),
            }

    # ------------------------------------------------------------------
    # Part 1: Accounts
    # ------------------------------------------------------------------
    def signup(
        self,
        username: str,
        password: str,
        name: str,
        programme: str,
        year: str,
        bio: str = "",
        skills: list[str] | None = None,
    ) -> dict:
        uname = username.strip().lower()
        if len(uname) < 2 or not all(c.isalnum() or c in "_." for c in uname):
            raise ValueError("Username must be at least 2 characters (letters, numbers, _ or .).")
        if uname in self.users:
            raise ValueError("Username already exists.")
        if len(password) < 4:
            raise ValueError("Password must be at least 4 characters.")
        if not name.strip():
            raise ValueError("Name is required.")

        cleaned_skills = [s.strip() for s in (skills or []) if s.strip()]
        user_record = {
            "username": uname,
            "password_hash": self._hash_password(password),
            "name": name.strip(),
            "programme": programme.strip() or "B.Tech",
            "year": str(year).strip() or "II Year",
            "bio": bio.strip(),
            "skills": cleaned_skills,
        }

        self.users[uname] = user_record
        self.graph.add_user(uname)
        self.trie.index_user(uname, user_record["name"])
        self.nav_stacks[uname] = Stack()
        self.save()

        token = secrets.token_hex(24)
        self.sessions[token] = uname
        return {"token": token, "user": self._public_user(user_record)}

    def login(self, username: str, password: str) -> dict:
        uname = username.strip().lower()
        user = self.users.get(uname)
        if not user or not self._verify_password(password, user["password_hash"]):
            raise ValueError("Invalid username or password.")

        token = secrets.token_hex(24)
        self.sessions[token] = uname
        if uname not in self.nav_stacks:
            self.nav_stacks[uname] = Stack()
        return {"token": token, "user": self._public_user(user)}

    def logout(self, token: str) -> None:
        self.sessions.pop(token, None)

    def change_password(self, username: str, current_password: str, new_password: str) -> None:
        user = self.users.get(username)
        if not user or not self._verify_password(current_password, user["password_hash"]):
            raise ValueError("Current password is incorrect.")
        if len(new_password) < 4:
            raise ValueError("New password must be at least 4 characters.")
        user["password_hash"] = self._hash_password(new_password)
        self.save()

    def authenticate(self, token: str | None) -> str:
        if not token or token not in self.sessions:
            raise PermissionError("Not logged in.")
        return self.sessions[token]

    def update_profile(
        self,
        username: str,
        name: str | None = None,
        programme: str | None = None,
        year: str | None = None,
        bio: str | None = None,
        skills: list[str] | None = None,
    ) -> dict:
        user = self.users.get(username)
        if not user:
            raise ValueError("User not found.")
        if name is not None and name.strip():
            user["name"] = name.strip()
        if programme is not None:
            user["programme"] = programme.strip()
        if year is not None:
            user["year"] = str(year).strip()
        if bio is not None:
            user["bio"] = bio.strip()
        if skills is not None:
            user["skills"] = [s.strip() for s in skills if s.strip()]

        # Rebuild Trie safely if name changed
        self.trie = PrefixTrie()
        for u_name, u_rec in self.users.items():
            self.trie.index_user(u_name, u_rec["name"])

        self.save()
        return self._public_user(user)

    def get_profile(self, viewer: str, target_username: str, record_history: bool = True) -> dict:
        target = target_username.strip().lower()
        user = self.users.get(target)
        if not user:
            raise ValueError("User not found.")

        if record_history and viewer != target:
            stack = self.nav_stacks.setdefault(viewer, Stack())
            if stack.is_empty() or stack.peek() != target:
                stack.push(target)

        degree, path = self.graph.degree_and_shortest_path(viewer, target)
        mutuals = [] if viewer == target else self.graph.get_mutual_connections(viewer, target)

        if viewer == target:
            relation = "self"
        elif target in self.graph.adj[viewer]:
            relation = "connected"
        elif target in self.graph.sent_requests[viewer]:
            relation = "request_sent"
        elif target in self.graph.incoming_requests[viewer]:
            relation = "request_received"
        else:
            relation = "none"

        posts = [p.to_dict(viewer=viewer) for p in self.feed.get_user_posts(target)]

        return {
            "user": self._public_user(user),
            "relation": relation,
            "degree": degree,
            "shortest_path": path,
            "shortest_path_users": [self._public_user(self.users[u]) for u in path],
            "mutual_connections": [self._public_user(self.users[m]) for m in mutuals],
            "connection_count": len(self.graph.adj[target]),
            "posts": posts,
        }

    def go_back_profile(self, viewer: str) -> str | None:
        """Pop from the user's LIFO navigation Stack."""
        stack = self.nav_stacks.get(viewer)
        if not stack or stack.is_empty():
            return None
        # Pop current page and return previous if available
        stack.pop()
        if stack.is_empty():
            return None
        return stack.peek()

    def get_nav_history(self, viewer: str) -> list[str]:
        stack = self.nav_stacks.get(viewer)
        return stack.to_list() if stack else []

    # ------------------------------------------------------------------
    # Part 2: Connections & Graph Algorithms
    # ------------------------------------------------------------------
    def send_request(self, sender: str, receiver: str) -> None:
        self.graph.send_request(sender, receiver.strip().lower())
        self.save()

    def accept_request(self, receiver: str, sender: str) -> None:
        self.graph.accept_request(receiver, sender.strip().lower())
        self.save()

    def reject_request(self, receiver: str, sender: str) -> None:
        self.graph.reject_request(receiver, sender.strip().lower())
        self.save()

    def cancel_request(self, sender: str, receiver: str) -> None:
        self.graph.cancel_request(sender, receiver.strip().lower())
        self.save()

    def remove_connection(self, u: str, v: str) -> None:
        self.graph.remove_connection(u, v.strip().lower())
        self.save()

    def get_network_overview(self, username: str) -> dict:
        def enrich_user(target_uname: str) -> dict:
            data = self._public_user(self.users[target_uname])
            data["mutual_count"] = len(self.graph.get_mutual_connections(username, target_uname))
            return data

        connections = [enrich_user(c) for c in self.graph.get_connections(username)]
        incoming = [enrich_user(s) for s in self.graph.get_incoming_requests(username)]
        sent = [enrich_user(r) for r in self.graph.get_sent_requests(username)]
        raw_suggestions = self.graph.people_you_may_know(username, limit=6)
        suggestions = [
            {
                **item,
                "user": self._public_user(self.users[item["username"]]),
                "mutual_names": [self.users[m]["name"] for m in item["mutual_connections"]],
            }
            for item in raw_suggestions
        ]
        return {
            "connections": connections,
            "incoming_requests": incoming,
            "sent_requests": sent,
            "suggestions": suggestions,
        }

    def get_connection_path(self, viewer: str, target_username: str) -> dict:
        target = target_username.strip().lower()
        if target not in self.users:
            raise ValueError("Target user not found.")
        degree, path = self.graph.degree_and_shortest_path(viewer, target)
        mutuals = [] if viewer == target else self.graph.get_mutual_connections(viewer, target)
        return {
            "target": target,
            "degree": degree,
            "shortest_path": path,
            "mutual_connections": [self._public_user(self.users[m]) for m in mutuals],
        }

    # ------------------------------------------------------------------
    # Part 3: Posts, Image Posts, Likes, Nested Comments & Feed
    # ------------------------------------------------------------------
    def create_post(self, author: str, text: str, image_url: str | None = None) -> dict:
        if not text.strip() and not image_url:
            raise ValueError("Post must contain text or an image.")
        post = Post(author=author, text=text.strip(), image_url=image_url)
        self.feed.add_post(post)
        self.save()
        return post.to_dict(viewer=author)

    def delete_post(self, post_id: str, requester: str) -> None:
        self.feed.delete_post(post_id, requester)
        self.save()

    def get_home_feed(self, username: str, include_self: bool = False) -> list[dict]:
        """
        Return posts from the user's connections ordered newest first (MaxHeap merge).
        Set include_self=True to also include the user's own posts.
        """
        authors = set(self.graph.adj.get(username, set()))
        if include_self:
            authors.add(username)
        posts = self.feed.get_home_feed(authors, limit=50)
        return [
            {
                **p.to_dict(viewer=username),
                "author_name": self.users[p.author]["name"],
                "author_programme": self.users[p.author]["programme"],
                "author_year": self.users[p.author]["year"],
            }
            for p in posts
        ]

    def toggle_like(self, post_id: str, username: str) -> dict:
        post = self.feed.posts_by_id.get(post_id)
        if not post:
            raise ValueError("Post not found.")
        liked = post.toggle_like(username)
        self.save()
        return {"post_id": post_id, "liked": liked, "like_count": len(post.likes)}

    def add_comment(
        self,
        post_id: str,
        author: str,
        text: str,
        parent_comment_id: str | None = None,
    ) -> dict:
        if not text.strip():
            raise ValueError("Comment cannot be empty.")
        post = self.feed.posts_by_id.get(post_id)
        if not post:
            raise ValueError("Post not found.")
        node = post.add_comment(author=author, text=text.strip(), parent_comment_id=parent_comment_id)
        self.save()
        return node.to_dict()

    # ------------------------------------------------------------------
    # Part 4: Trie Prefix Search, Post Search & Groups (Connected Components)
    # ------------------------------------------------------------------
    def search_users(self, query: str, limit: int = 10, viewer: str | None = None) -> list[dict]:
        usernames = self.trie.search_prefix(query, limit=limit)
        results = []
        for u in usernames:
            if u not in self.users:
                continue
            item = self._public_user(self.users[u])
            if viewer:
                deg, _ = self.graph.degree_and_shortest_path(viewer, u)
                item["degree"] = deg
                if viewer == u:
                    item["relation"] = "self"
                elif u in self.graph.adj[viewer]:
                    item["relation"] = "connected"
                elif u in self.graph.sent_requests[viewer]:
                    item["relation"] = "request_sent"
                elif u in self.graph.incoming_requests[viewer]:
                    item["relation"] = "request_received"
                else:
                    item["relation"] = "none"
            results.append(item)
        return results

    def search_posts(self, query: str, viewer: str, limit: int = 20) -> list[dict]:
        q = query.strip().lower()
        if not q:
            return []
        matched = [
            p
            for p in sorted(self.feed.posts_by_id.values(), key=lambda x: x.created_at, reverse=True)
            if q in p.text.lower() or q in p.author.lower() or q in self.users[p.author]["name"].lower()
        ][:limit]
        return [
            {
                **p.to_dict(viewer=viewer),
                "author_name": self.users[p.author]["name"],
                "author_programme": self.users[p.author]["programme"],
                "author_year": self.users[p.author]["year"],
            }
            for p in matched
        ]

    def get_liked_posts(self, username: str) -> list[dict]:
        liked = [
            p
            for p in sorted(self.feed.posts_by_id.values(), key=lambda x: x.created_at, reverse=True)
            if username in p.likes
        ]
        return [
            {
                **p.to_dict(viewer=username),
                "author_name": self.users[p.author]["name"],
                "author_programme": self.users[p.author]["programme"],
                "author_year": self.users[p.author]["year"],
            }
            for p in liked
        ]

    def create_group(self, creator: str, name: str, description: str = "") -> dict:
        cleaned = name.strip()
        if len(cleaned) < 2:
            raise ValueError("Group name must be at least 2 characters.")
        gid = secrets.token_hex(4)
        self.groups[gid] = {
            "group_id": gid,
            "name": cleaned,
            "description": description.strip(),
            "creator": creator,
            "members": {creator},
        }
        self.save()
        return self._serialize_group(self.groups[gid], creator)

    def join_group(self, group_id: str, username: str) -> dict:
        grp = self.groups.get(group_id)
        if not grp:
            raise ValueError("Group not found.")
        grp["members"].add(username)
        self.save()
        return self._serialize_group(grp, username)

    def leave_group(self, group_id: str, username: str) -> dict:
        grp = self.groups.get(group_id)
        if not grp:
            raise ValueError("Group not found.")
        grp["members"].discard(username)
        self.save()
        return self._serialize_group(grp, username)

    def _serialize_group(self, grp: dict, viewer: str) -> dict:
        return {
            "group_id": grp["group_id"],
            "name": grp["name"],
            "description": grp["description"],
            "creator": grp["creator"],
            "member_count": len(grp["members"]),
            "is_member": viewer in grp["members"],
        }

    def get_groups_overview(self, viewer: str) -> dict:
        all_groups = [self._serialize_group(g, viewer) for g in self.groups.values()]
        my_groups = [g for g in all_groups if g["is_member"]]
        discover_groups = [g for g in all_groups if not g["is_member"]]

        # Connected Components via BFS on SocialGraph adjacency lists
        visited: set[str] = set()
        communities: list[list[dict]] = []
        for uname in sorted(self.graph.adj.keys()):
            if uname in visited:
                continue
            comp: list[str] = []
            queue = [uname]
            visited.add(uname)
            while queue:
                curr = queue.pop(0)
                comp.append(curr)
                for nb in sorted(self.graph.adj[curr]):
                    if nb not in visited:
                        visited.add(nb)
                        queue.append(nb)
            if len(comp) >= 2:
                communities.append([self._public_user(self.users[m]) for m in comp])

        return {
            "my_groups": my_groups,
            "discover_groups": discover_groups,
            "communities": communities,
        }
