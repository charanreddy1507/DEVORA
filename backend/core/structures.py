"""
Fundamental Data Structures implemented cleanly for the DSA Mini-Project.
Includes:
- Queue (FIFO) using collections.deque
- Stack (LIFO) using Python list
- MaxHeap (Priority Queue) using heapq
"""

from collections import deque
import heapq
from typing import Any, Iterator


class Queue:
    """First-In, First-Out (FIFO) Queue backed by collections.deque."""

    def __init__(self) -> None:
        self._items: deque[Any] = deque()

    def enqueue(self, item: Any) -> None:
        """Add an item to the back of the queue in O(1) time."""
        self._items.append(item)

    def dequeue(self) -> Any:
        """Remove and return the front item in O(1) time."""
        if self.is_empty():
            raise IndexError("Cannot dequeue from an empty queue")
        return self._items.popleft()

    def peek(self) -> Any:
        """Return the front item without removing it."""
        if self.is_empty():
            raise IndexError("Cannot peek an empty queue")
        return self._items[0]

    def remove(self, item: Any) -> bool:
        """Remove a specific pending item (e.g., when a request is cancelled/accepted)."""
        try:
            self._items.remove(item)
            return True
        except ValueError:
            return False

    def is_empty(self) -> bool:
        return len(self._items) == 0

    def to_list(self) -> list[Any]:
        """Return items in FIFO order."""
        return list(self._items)

    def __contains__(self, item: Any) -> bool:
        return item in self._items

    def __len__(self) -> int:
        return len(self._items)

    def __iter__(self) -> Iterator[Any]:
        return iter(self._items)


class Stack:
    """Last-In, First-Out (LIFO) Stack backed by a dynamic array (Python list)."""

    def __init__(self) -> None:
        self._items: list[Any] = []

    def push(self, item: Any) -> None:
        """Push an item onto the top of the stack in O(1) amortized time."""
        self._items.append(item)

    def pop(self) -> Any:
        """Remove and return the top item in O(1) time."""
        if self.is_empty():
            raise IndexError("Cannot pop from an empty stack")
        return self._items.pop()

    def peek(self) -> Any:
        """Return the top item without removing it."""
        if self.is_empty():
            raise IndexError("Cannot peek an empty stack")
        return self._items[-1]

    def is_empty(self) -> bool:
        return len(self._items) == 0

    def clear(self) -> None:
        self._items.clear()

    def to_list(self) -> list[Any]:
        return list(self._items)

    def __len__(self) -> int:
        return len(self._items)


class MaxHeap:
    """
    Max-Heap Priority Queue implemented on top of Python's min-heap (heapq).
    Stores (-priority, counter, item) so:
      1. Larger numeric priorities come out first.
      2. A monotonic counter breaks ties cleanly without comparing item objects.
    """

    def __init__(self) -> None:
        self._heap: list[tuple[float, int, Any]] = []
        self._counter = 0

    def push(self, priority: float, item: Any) -> None:
        """Insert an item with a numeric priority in O(log n) time."""
        heapq.heappush(self._heap, (-priority, self._counter, item))
        self._counter += 1

    def pop(self) -> tuple[float, Any]:
        """Remove and return (priority, item) with the largest priority in O(log n) time."""
        if self.is_empty():
            raise IndexError("Cannot pop from an empty MaxHeap")
        neg_priority, _, item = heapq.heappop(self._heap)
        return (-neg_priority, item)

    def is_empty(self) -> bool:
        return len(self._heap) == 0

    def __len__(self) -> int:
        return len(self._heap)
