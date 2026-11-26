"""
Social Network Graph modelled as G(V, E) using Adjacency Lists.
- Nodes (V): Users (usernames)
- Undirected edges (E): Accepted connections (no self-loops, no multiple edges)
- Directed pending requests: Stored per receiver in a FIFO Queue
"""

from .structures import MaxHeap, Queue


class SocialGraph:
    """In-memory graph for student connections, requests, BFS paths, and suggestions."""

    def __init__(self) -> None:
        # Adjacency list: username -> set of connected usernames
        self.adj: dict[str, set[str]] = {}
        # Incoming pending requests per user (FIFO Queue)
        self.incoming_requests: dict[str, Queue] = {}
        # Outgoing pending requests per user (for fast duplicate/cancel checks)
        self.sent_requests: dict[str, set[str]] = {}

    def add_user(self, username: str) -> None:
        """Register a node V in the graph if not already present."""
        if username not in self.adj:
            self.adj[username] = set()
        if username not in self.incoming_requests:
            self.incoming_requests[username] = Queue()
        if username not in self.sent_requests:
            self.sent_requests[username] = set()

    def send_request(self, sender: str, receiver: str) -> None:
        """Create a directed pending request from sender -> receiver."""
        if sender not in self.adj or receiver not in self.adj:
            raise ValueError("Both users must exist.")
        if sender == receiver:
            raise ValueError("Cannot send a connection request to yourself.")
        if receiver in self.adj[sender]:
            raise ValueError("You are already connected with this user.")
        if sender in self.incoming_requests[receiver]:
            raise ValueError("Connection request already sent.")
        if receiver in self.incoming_requests[sender]:
            raise ValueError("This user already sent you a request. Accept it instead.")

        self.incoming_requests[receiver].enqueue(sender)
        self.sent_requests[sender].add(receiver)

    def accept_request(self, receiver: str, sender: str) -> None:
        """Accept a pending request and add an undirected edge (sender <-> receiver)."""
        if receiver not in self.adj or sender not in self.adj:
            raise ValueError("User not found.")
        if not self.incoming_requests[receiver].remove(sender):
            raise ValueError("No pending request from this user.")

        self.sent_requests[sender].discard(receiver)
        # Undirected edge in adjacency list
        self.adj[sender].add(receiver)
        self.adj[receiver].add(sender)

    def reject_request(self, receiver: str, sender: str) -> None:
        """Reject a pending request without creating an edge."""
        if receiver not in self.adj or sender not in self.adj:
            raise ValueError("User not found.")
        if not self.incoming_requests[receiver].remove(sender):
            raise ValueError("No pending request from this user.")
        self.sent_requests[sender].discard(receiver)

    def cancel_request(self, sender: str, receiver: str) -> None:
        """Cancel a request previously sent by `sender` to `receiver`."""
        if sender not in self.adj or receiver not in self.adj:
            raise ValueError("User not found.")
        if not self.incoming_requests[receiver].remove(sender):
            raise ValueError("No outgoing request to cancel.")
        self.sent_requests[sender].discard(receiver)

    def remove_connection(self, u: str, v: str) -> None:
        """Remove an undirected edge between u and v."""
        if u not in self.adj or v not in self.adj:
            raise ValueError("User not found.")
        if v not in self.adj[u]:
            raise ValueError("Users are not connected.")
        self.adj[u].discard(v)
        self.adj[v].discard(u)

    def get_connections(self, username: str) -> list[str]:
        """Return sorted list of 1st-degree connections."""
        if username not in self.adj:
            return []
        return sorted(self.adj[username])

    def get_incoming_requests(self, username: str) -> list[str]:
        """Return pending incoming requests in FIFO order."""
        if username not in self.incoming_requests:
            return []
        return self.incoming_requests[username].to_list()

    def get_sent_requests(self, username: str) -> list[str]:
        """Return sorted outgoing pending requests."""
        if username not in self.sent_requests:
            return []
        return sorted(self.sent_requests[username])

    def get_mutual_connections(self, u: str, v: str) -> list[str]:
        """Compute mutual connections via set intersection of adjacency lists."""
        if u not in self.adj or v not in self.adj:
            return []
        return sorted(self.adj[u] & self.adj[v])

    def degree_and_shortest_path(self, start: str, target: str) -> tuple[int | None, list[str]]:
        """
        Breadth-First Search (BFS) to find:
          - Degree of connection (shortest edge distance)
          - One shortest chain of connections [start, ..., target]
        Returns (None, []) if no path exists.
        """
        if start not in self.adj or target not in self.adj:
            return None, []
        if start == target:
            return 0, [start]

        queue = Queue()
        queue.enqueue(start)
        visited: set[str] = {start}
        parent: dict[str, str | None] = {start: None}

        while not queue.is_empty():
            current = queue.dequeue()
            for neighbor in sorted(self.adj[current]):
                if neighbor not in visited:
                    visited.add(neighbor)
                    parent[neighbor] = current
                    if neighbor == target:
                        # Reconstruct shortest path from target back to start
                        path: list[str] = []
                        node: str | None = target
                        while node is not None:
                            path.append(node)
                            node = parent[node]
                        path.reverse()
                        return len(path) - 1, path
                    queue.enqueue(neighbor)

        return None, []

    def people_you_may_know(self, username: str, limit: int = 5) -> list[dict]:
        """
        Recommend non-connected users ranked by Jaccard Similarity:
            J(u, v) = |N(u) ∩ N(v)| / |N(u) ∪ N(v)|
        Uses 2-hop neighborhood discovery + MaxHeap ranking.
        If fewer than `limit` 2-hop candidates exist, other non-connected users
        are included with score 0.0 so new users still get suggestions.
        """
        if username not in self.adj:
            return []

        direct = self.adj[username]
        excluded = direct | {username} | self.sent_requests[username] | set(self.incoming_requests[username].to_list())

        # Discover 2-hop candidates (friends of friends)
        candidates: set[str] = set()
        for friend in direct:
            for fof in self.adj[friend]:
                if fof not in excluded:
                    candidates.add(fof)

        # Fallback: include other users with 0 mutuals if 2-hop list is small
        if len(candidates) < limit:
            for other in self.adj:
                if other not in excluded:
                    candidates.add(other)

        heap = MaxHeap()
        for cand in candidates:
            mutuals = direct & self.adj[cand]
            union_size = len(direct | self.adj[cand])
            jaccard = (len(mutuals) / union_size) if union_size > 0 else 0.0
            # Priority favors higher Jaccard score (and mutual count if tied)
            score = jaccard + (len(mutuals) * 1e-6)
            heap.push(score, {
                "username": cand,
                "mutual_count": len(mutuals),
                "mutual_connections": sorted(mutuals),
                "jaccard_score": round(jaccard, 4),
            })

        recommendations: list[dict] = []
        while not heap.is_empty() and len(recommendations) < limit:
            _, item = heap.pop()
            recommendations.append(item)

        return recommendations
