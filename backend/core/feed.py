"""
Posts, Likes, Nested Comments (N-ary Tree), and Heap-based Home Feed.
- Post likes: Hash Set (O(1) toggle and duplicate prevention)
- Nested comments/replies: General N-ary Tree (CommentNode) traversed via DFS
- Home feed: Max-Heap k-way merge of connections' chronological post lists
"""

import time
import uuid
from .structures import MaxHeap


class CommentNode:
    """
    N-ary Tree node representing a comment or nested reply on a post.
    Top-level comments are direct children of the Post; replies to a comment
    are stored inside `self.replies`.
    """

    def __init__(
        self,
        author: str,
        text: str,
        comment_id: str | None = None,
        created_at: float | None = None,
        replies: list["CommentNode"] | None = None,
    ) -> None:
        self.comment_id = comment_id or uuid.uuid4().hex[:8]
        self.author = author
        self.text = text
        self.created_at = created_at if created_at is not None else time.time()
        self.replies: list[CommentNode] = replies if replies is not None else []

    def find_node(self, target_id: str) -> "CommentNode | None":
        """Depth-First Search (DFS) to locate a comment node by its ID."""
        if self.comment_id == target_id:
            return self
        for child in self.replies:
            found = child.find_node(target_id)
            if found is not None:
                return found
        return None

    def count_all(self) -> int:
        """Count this comment plus all nested descendants recursively."""
        total = 1
        for child in self.replies:
            total += child.count_all()
        return total

    def to_dict(self) -> dict:
        """Serialize the comment subtree recursively to a JSON-friendly dict."""
        return {
            "comment_id": self.comment_id,
            "author": self.author,
            "text": self.text,
            "created_at": self.created_at,
            "replies": [child.to_dict() for child in self.replies],
        }

    @classmethod
    def from_dict(cls, data: dict) -> "CommentNode":
        """Reconstruct a CommentNode subtree from a dict."""
        replies = [cls.from_dict(r) for r in data.get("replies", [])]
        return cls(
            comment_id=data["comment_id"],
            author=data["author"],
            text=data["text"],
            created_at=data["created_at"],
            replies=replies,
        )


class Post:
    """Represents a text or image post with a Set of likes and a Comment Tree."""

    def __init__(
        self,
        author: str,
        text: str,
        image_url: str | None = None,
        post_id: str | None = None,
        created_at: float | None = None,
        likes: set[str] | None = None,
        comments: list[CommentNode] | None = None,
    ) -> None:
        self.post_id = post_id or uuid.uuid4().hex[:10]
        self.author = author
        self.text = text
        self.image_url = image_url
        self.created_at = created_at if created_at is not None else time.time()
        # Hash Set for O(1) like/unlike checks
        self.likes: set[str] = likes if likes is not None else set()
        # Root children of this post's comment tree
        self.comments: list[CommentNode] = comments if comments is not None else []

    def toggle_like(self, username: str) -> bool:
        """Toggle like for `username`. Returns True if now liked, False if unliked."""
        if username in self.likes:
            self.likes.remove(username)
            return False
        self.likes.add(username)
        return True

    def add_comment(self, author: str, text: str, parent_comment_id: str | None = None) -> CommentNode:
        """
        Add a top-level comment (parent_comment_id is None) or a nested reply
        under the matching CommentNode found via DFS.
        """
        new_node = CommentNode(author=author, text=text)
        if parent_comment_id is None:
            self.comments.append(new_node)
            return new_node

        for top_comment in self.comments:
            parent = top_comment.find_node(parent_comment_id)
            if parent is not None:
                parent.replies.append(new_node)
                return new_node

        raise ValueError("Parent comment not found.")

    def comment_count(self) -> int:
        return sum(c.count_all() for c in self.comments)

    def to_dict(self, viewer: str | None = None) -> dict:
        return {
            "post_id": self.post_id,
            "author": self.author,
            "text": self.text,
            "image_url": self.image_url,
            "created_at": self.created_at,
            "likes": sorted(self.likes),
            "like_count": len(self.likes),
            "liked_by_me": (viewer in self.likes) if viewer else False,
            "comment_count": self.comment_count(),
            "comments": [c.to_dict() for c in self.comments],
        }

    @classmethod
    def from_dict(cls, data: dict) -> "Post":
        comments = [CommentNode.from_dict(c) for c in data.get("comments", [])]
        return cls(
            post_id=data["post_id"],
            author=data["author"],
            text=data["text"],
            image_url=data.get("image_url"),
            created_at=data["created_at"],
            likes=set(data.get("likes", [])),
            comments=comments,
        )


class FeedManager:
    """Manages posts in memory and merges feeds using a MaxHeap."""

    def __init__(self) -> None:
        # Hash Table: post_id -> Post
        self.posts_by_id: dict[str, Post] = {}
        # Author -> chronologically ordered list of Posts (oldest -> newest)
        self.user_posts: dict[str, list[Post]] = {}

    def add_post(self, post: Post) -> Post:
        self.posts_by_id[post.post_id] = post
        if post.author not in self.user_posts:
            self.user_posts[post.author] = []
        self.user_posts[post.author].append(post)
        # Keep chronological order (oldest -> newest) so last element is newest
        self.user_posts[post.author].sort(key=lambda p: p.created_at)
        return post

    def delete_post(self, post_id: str, requester: str) -> Post:
        post = self.posts_by_id.get(post_id)
        if post is None:
            raise ValueError("Post not found.")
        if post.author != requester:
            raise PermissionError("You can only delete your own posts.")
        del self.posts_by_id[post_id]
        self.user_posts[post.author] = [
            p for p in self.user_posts.get(post.author, []) if p.post_id != post_id
        ]
        return post

    def get_user_posts(self, username: str) -> list[Post]:
        """Return a user's posts newest first."""
        return list(reversed(self.user_posts.get(username, [])))

    def get_home_feed(self, authors: set[str], limit: int = 50) -> list[Post]:
        """
        K-way merge of time-ordered post lists using a MaxHeap (newest first).
        For each author in `authors`, push their latest post onto the MaxHeap.
        When popping the newest post, push that author's previous post.
        """
        heap = MaxHeap()

        for author in authors:
            posts = self.user_posts.get(author, [])
            if posts:
                last_idx = len(posts) - 1
                newest = posts[last_idx]
                heap.push(newest.created_at, (author, last_idx, newest))

        feed: list[Post] = []
        while not heap.is_empty() and len(feed) < limit:
            _, (author, idx, post) = heap.pop()
            feed.append(post)
            prev_idx = idx - 1
            if prev_idx >= 0:
                prev_post = self.user_posts[author][prev_idx]
                heap.push(prev_post.created_at, (author, prev_idx, prev_post))

        return feed
