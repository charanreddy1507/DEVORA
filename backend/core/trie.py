"""
Trie (Prefix Tree) for fast "as-you-type" user search by name or username.
Time Complexity:
  - insert: O(L) where L is the length of the indexed string
  - search_prefix: O(P + M) where P is prefix length and M is size of matching subtree
"""


class TrieNode:
    """Single node in the Prefix Trie."""

    def __init__(self) -> None:
        self.children: dict[str, "TrieNode"] = {}
        # Store exact usernames associated with words ending at this node
        self.usernames: set[str] = set()


class PrefixTrie:
    """Prefix Tree supporting case-insensitive prefix lookup for users."""

    def __init__(self) -> None:
        self.root = TrieNode()

    def insert_word(self, word: str, username: str) -> None:
        """Insert a single searchable token (e.g., username or part of a name)."""
        cleaned = word.strip().lower()
        if not cleaned:
            return

        node = self.root
        for ch in cleaned:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.usernames.add(username)

    def index_user(self, username: str, full_name: str) -> None:
        """
        Index a user by:
          1. Their username
          2. Their full name
          3. Each individual word in their full name (first/last name search)
        """
        self.insert_word(username, username)
        self.insert_word(full_name, username)
        for part in full_name.split():
            self.insert_word(part, username)

    def search_prefix(self, prefix: str, limit: int = 10) -> list[str]:
        """
        Find up to `limit` unique usernames matching `prefix`.
        Uses DFS from the prefix node to gather all terminal usernames.
        """
        cleaned = prefix.strip().lower()
        if not cleaned:
            return []

        node = self.root
        for ch in cleaned:
            if ch not in node.children:
                return []
            node = node.children[ch]

        results: list[str] = []
        seen: set[str] = set()

        def dfs(curr: TrieNode) -> None:
            if len(results) >= limit:
                return
            for uname in sorted(curr.usernames):
                if uname not in seen:
                    seen.add(uname)
                    results.append(uname)
                    if len(results) >= limit:
                        return
            for ch in sorted(curr.children.keys()):
                dfs(curr.children[ch])
                if len(results) >= limit:
                    return

        dfs(node)
        return results
