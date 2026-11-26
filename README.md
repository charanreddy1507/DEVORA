# DEVORA — DSA Mini-Project

A simple student networking app for Chanakya University built with a **pure Python in-memory DSA engine**, **FastAPI** routing, **JSON** persistence, and a **React** frontend.

## How to Run

```powershell
cd "c:\Users\Nanda\Desktop\DSA PRJ"
.\backend\.venv\Scripts\python.exe run.py
```

Then open **http://127.0.0.1:8000** in your browser and click **Get Started → Sign Up** to create your first account.

## How to Run Tests

```powershell
.\backend\.venv\Scripts\pytest.exe tests\test_dsa_and_api.py -v
```

## Architecture & Data Structures Used

- **Accounts & Sessions (`backend/core/engine.py`)**: **Hash Table** (`dict`) for $O(1)$ user and session lookup; passwords salted and hashed with `hashlib.sha256`.
- **Network Graph (`backend/core/graph.py`)**: **Adjacency List** (`dict[str, set[str]]`) for undirected connections (no self-loops or duplicate edges).
- **Pending Requests (`backend/core/structures.py`, `graph.py`)**: **FIFO Queue** (`Queue` wrapping `collections.deque`) per user.
- **Degree & Shortest Chain (`backend/core/graph.py`)**: **Breadth-First Search (BFS)** using `Queue`, `visited` set, and `parent` map.
- **Mutual Connections (`backend/core/graph.py`)**: **Set Intersection** (`adj[u] & adj[v]`).
- **People You May Know (`backend/core/graph.py`)**: **2-hop BFS + Jaccard Similarity** ranked with a **Max-Heap** (`MaxHeap` wrapping `heapq`).
- **Home Feed (`backend/core/feed.py`)**: **Max-Heap k-way merge** of connections' time-ordered post lists (newest first).
- **Likes (`backend/core/feed.py`)**: **Hash Set** (`set`) on each `Post` for $O(1)$ toggle and duplicate prevention.
- **Nested Comments & Replies (`backend/core/feed.py`)**: **General N-ary Tree** (`CommentNode` with `replies: list[CommentNode]`) searched/traversed via **DFS**.
- **As-You-Type Search (`backend/core/trie.py`)**: **Trie (Prefix Tree)** indexing usernames, full names, and name words.
- **Profile Back Navigation (`backend/core/engine.py`, `structures.py`)**: **LIFO Stack** (`Stack`) per user.
- **Persistence (`backend/storage/data.json`)**: JSON storage loaded into memory at startup and saved on updates; all DSA computations run strictly in Python memory.
