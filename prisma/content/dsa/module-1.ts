export interface LessonContentSeed {
  modulePosition: number;
  lessonPosition: number;
  description: string;
  content: string;
}

export const MODULE_1_LESSONS: readonly LessonContentSeed[] = [
  {
    modulePosition: 1,
    lessonPosition: 1,
    description:
      "Learn how to measure runtime and memory growth using Big-O and Big-Theta notation so you can compare algorithms independently of hardware.",
    content: `# Big-O, Big-Theta, and Practical Growth Rates

## Introduction
Imagine searching for a friend's name in a contact list with 50 entries versus 50 million entries. On your laptop, both might feel instant with 50 entries — yet a slow algorithm can freeze an entire server at 50 million. **Asymptotic analysis** (Big-O and Big-Theta) gives us a hardware-independent language for describing how an algorithm's **time** and **memory** grow as the input size \`n\` gets larger.

Rather than timing code with a stopwatch (which varies by CPU, background apps, and Python version), we count how the *number of basic steps* scales with \`n\`.

## Detailed Explanation
### Step 1: Count Dominant Operations
Suppose a function loops through a list of \`n\` numbers to find the sum. It does roughly:
- 1 initialization (\`total = 0\`)
- \`n\` loop additions (\`total += num\`)
- 1 return statement

The total work is approximately \`c1 * n + c2\`. When \`n = 1,000,000\`, the constant \`c2\` and multiplier \`c1\` matter far less than the fact that doubling \`n\` **doubles** the work. We drop constants and lower-order terms and write **O(n)** (linear time).

### Step 2: Big-O vs. Big-Theta vs. Big-Omega
- **Big-O — O(f(n)):** An **upper bound** ("grows no faster than"). Used for worst-case guarantees.
- **Big-Omega — Ω(f(n)):** A **lower bound** ("grows at least as fast as").
- **Big-Theta — Θ(f(n)):** A **tight bound** ("grows at the exact same rate" — both O and Ω hold).

For example, checking every item in a list with no early exit takes **Θ(n)** because it always scans all \`n\` items. Linear search *with* early exit is **O(n)** in the worst case and **Ω(1)** in the best case (item found at index 0).

### Step 3: Recognizing Common Growth Rates
Ordered from fastest to slowest for large \`n\`:
1. **O(1)** — Constant: accessing \`arr[5]\`, arithmetic, hash-map lookup (average).
2. **O(log n)** — Logarithmic: cutting the problem in half each step (binary search).
3. **O(n)** — Linear: one pass through the input.
4. **O(n log n)** — Linearithmic: efficient comparison sorting (Merge Sort, Timsort).
5. **O(n²)** — Quadratic: comparing every pair with nested loops.
6. **O(2ⁿ)** — Exponential: exploring all subsets or naive Fibonacci recursion.

## Important Concepts
- **Input size (\`n\`):** The quantity that drives growth (list length, number of graph nodes, digits in a number).
- **Space complexity:** Extra (*auxiliary*) memory allocated by the algorithm — including variables, new lists, and the **recursion call stack**.
- **Rule of sums:** Sequential loops add — \`O(n) + O(n) = O(n)\`; \`O(n²) + O(n) = O(n²)\`.
- **Rule of products:** Nested loops multiply when each runs independently — \`O(n) * O(n) = O(n²)\`.
- **Logarithm base drops out:** \`log₂(n)\` and \`log₁₀(n)\` differ only by a constant factor, so both simplify to **O(log n)**.

## Examples
### Example 1: Comparing Two Ways to Sum \`1..n\`
- **Loop version:** Adds \`1 + 2 + ... + n\` one by one → **O(n)** time, **O(1)** space.
- **Formula version:** Computes \`n * (n + 1) // 2\` → **O(1)** time, **O(1)** space.

### Example 2: Hidden Quadratic Work
If a loop runs \`n\` times and calls \`x in my_list\` inside it, \`in\` on a Python \`list\` takes **O(n)**, making the whole loop **O(n²)** even though only one \`for\` loop is visible!

## Code Implementation (Python)
\`\`\`python
def sum_loop(n: int) -> int:
    """Sums integers from 1 to n in O(n) time and O(1) space."""
    if n < 0:
        raise ValueError("n must be non-negative")
    total = 0
    for i in range(1, n + 1):
        total += i
    return total


def sum_formula(n: int) -> int:
    """Sums integers from 1 to n in O(1) time and O(1) space."""
    if n < 0:
        raise ValueError("n must be non-negative")
    return n * (n + 1) // 2


def has_duplicate_quadratic(nums: list[int]) -> bool:
    """Checks all pairs: O(n^2) time, O(1) extra space."""
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            if nums[i] == nums[j]:
                return True
    return False


def has_duplicate_linear(nums: list[int]) -> bool:
    """Uses a set to trade memory for speed: O(n) time, O(n) space."""
    seen: set[int] = set()
    for num in nums:
        if num in seen:
            return True
        seen.add(num)
    return False


def count_halvings(n: int) -> int:
    """Counts how many times n can be halved before reaching 0: O(log n)."""
    if n <= 0:
        return 0
    steps = 0
    while n > 0:
        n //= 2
        steps += 1
    return steps
\`\`\`

## Dry Run
Tracing \`count_halvings(20)\`:
| Step | \`n\` before | \`n // 2\` after | \`steps\` |
| --- | --- | --- | --- |
| 1 | 20 | 10 | 1 |
| 2 | 10 | 5 | 2 |
| 3 | 5 | 2 | 3 |
| 4 | 2 | 1 | 4 |
| 5 | 1 | 0 | 5 |

For \`n = 20\`, it takes **5** iterations (\`floor(log₂(20)) + 1 = 5\`). Doubling \`n\` to \`40\` adds only **1** extra step!

## Complexity Analysis
- \`sum_loop\`: **O(n)** time, **O(1)** space.
- \`sum_formula\`: **O(1)** time, **O(1)** space.
- \`has_duplicate_quadratic\`: **O(n²)** worst-case time (\`n(n - 1)/2\` comparisons), **O(1)** space.
- \`has_duplicate_linear\`: **O(n)** average time, **O(n)** space for \`seen\`.
- \`count_halvings\`: **O(log n)** time, **O(1)** space.

## Common Mistakes
- **Counting every nested loop blindly as O(n²):** If the inner loop runs a fixed constant (e.g., \`range(5)\`), the total is **O(n)**, not O(n²).
- **Ignoring library calls:** \`arr.pop(0)\` and \`x in list\` are **O(n)** in Python, and \`list.sort()\` is **O(n log n)**.
- **Forgetting stack space:** A recursive function with depth \`n\` uses **O(n)** space even if it creates no lists.
- **Confusing average case with worst case:** A hash table is O(1) average lookup, not worst-case guaranteed.

## Practice
1. **[Beginner]** What is the time and space complexity of a function that finds the maximum value in a list of length \`n\`?
2. **[Beginner]** Simplify \`T(n) = 7n² + 120n + 4000\` to Big-O and Big-Theta notation.
3. **[Intermediate]** Analyze the time complexity of:
   \`for i in range(n): j = 1; while j < n: j *= 2\`.
4. **[Intermediate]** You need to check whether two lists of lengths \`m\` and \`n\` share any element. Explain how to do it in **O(m + n)** average time.
5. **[Challenge]** Analyze a loop where \`i\` starts at \`1\`, doubles each outer iteration (\`i *= 2\`), and the inner loop runs \`i\` times (\`for j in range(i)\`). Does it run in **O(n log n)** or **O(n)**? Prove it using the geometric series sum.

## Key Takeaways
- Big-O measures how operations *scale* as input grows, ignoring constants and smaller terms.
- Big-Theta describes a tight bound where upper and lower growth rates match.
- Always watch for hidden O(n) operations inside loops (list slicing, \`in\`, \`pop(0)\`).
- Space complexity includes auxiliary data structures **and** recursive call stack frames.`,
  },
  {
    modulePosition: 1,
    lessonPosition: 2,
    description:
      "Understand how arrays sit in contiguous memory, why dynamic resizing doubles capacity, and what amortized O(1) cost means.",
    content: `# Arrays, Dynamic Resizing, and Amortized Cost

## Introduction
Arrays are the workhorse of almost every program — Python's \`list\`, JavaScript's \`Array\`, and database buffer pages all rely on contiguous memory blocks. Understanding *how* arrays achieve instant index lookup — and why inserting at the front is slow — helps you avoid subtle bottlenecks and reason clearly about Python's \`list.append()\`.

## Detailed Explanation
### Step 1: Why Index Access Is O(1)
An array stores elements side by side in memory (contiguous slots). If the array starts at memory address \`B\` and each slot takes \`S\` bytes, element \`i\` lives at:

\`address(arr[i]) = B + i × S\`

Computing that formula takes one multiplication and one addition — **O(1)** whether \`i\` is \`3\` or \`3,000,000\`.

### Step 2: Fixed Arrays vs. Dynamic Arrays
A low-level fixed array has a rigid capacity chosen up front. Python's \`list\` is a **dynamic array**: it allocates a backing buffer with *extra spare capacity*.
- When there is spare room, \`append(x)\` writes into the next free slot in **O(1)**.
- When the buffer is **full**, Python allocates a larger contiguous buffer (growing by a constant factor — conceptually **2×** for clean analysis), copies every existing element over (**O(n)**), frees the old buffer, and writes \`x\`.

### Step 3: Amortized Analysis — Why Append Is Still O(1)
If resizing costs **O(n)**, how can \`append()\` be called O(1) amortized?
Think of a savings account (*accounting method*):
- Each cheap append pays **$1** to store itself **plus $2 saved** in credit for future copying.
- When capacity doubles from \`C\` to \`2C\`, there are \`C/2\` new elements added since the last resize, holding \`2 × (C/2) = C\` credits — **exactly enough** to pay for copying all \`C\` elements!
- Total cost for \`n\` appends is at most \`3n\`, so the **average cost per append is O(1) amortized**.

*(Growing by a fixed constant like \`+10\` instead of multiplying would cause resizes every 10 elements, totaling \`O(n²)\` for \`n\` appends!)*

## Important Concepts
- **Contiguous memory:** Elements sit next to each other, giving great CPU cache locality.
- **Logical size vs. capacity:** \`size\` is how many elements are stored; \`capacity\` is how many slots are currently allocated (\`size <= capacity\`).
- **Amortized cost:** The guaranteed average cost per operation over *any* sequence of \`n\` operations — distinct from average-case probabilistic analysis.
- **Front/middle insertion & deletion:** Requires shifting every element to the right/left → **O(n)**.
- **Two-pointer pattern:** An idiomatic O(n) time, O(1) space array technique that avoids extra copies.

## Examples
### Example 1: Resizing Sequence (Doubling Strategy)
Starting with capacity \`1\`:
- Append 1st item → fits (size 1, cap 1), cost 1
- Append 2nd item → resize 1→2 (copy 1 + write 1), cost 2
- Append 3rd item → resize 2→4 (copy 2 + write 1), cost 3
- Append 4th item → fits (size 4, cap 4), cost 1
- Append 5th item → resize 4→8 (copy 4 + write 1), cost 5

Across 8 appends, total copies = \`1 + 2 + 4 = 7 < 8\`.

### Example 2: In-Place Deduplication of a Sorted Array
Using a slow write pointer \`write\` and fast read pointer \`read\`, we remove duplicates in **O(n)** time and **O(1)** space without ever calling \`pop(i)\` inside a loop.

## Code Implementation (Python)
\`\`\`python
class DynamicArray:
    """Educational dynamic array demonstrating doubling resize and amortized O(1) append."""

    def __init__(self, initial_capacity: int = 2) -> None:
        if initial_capacity < 1:
            raise ValueError("initial_capacity must be at least 1")
        self._capacity = initial_capacity
        self._size = 0
        self._data: list[object | None] = [None] * self._capacity
        self.resize_copies = 0  # Tracks elements copied during resizes

    def __len__(self) -> int:
        return self._size

    def get(self, index: int) -> object:
        if index < 0 or index >= self._size:
            raise IndexError("index out of range")
        return self._data[index]

    def append(self, value: object) -> None:
        if self._size == self._capacity:
            self._resize(self._capacity * 2)
        self._data[self._size] = value
        self._size += 1

    def insert_at(self, index: int, value: object) -> None:
        if index < 0 or index > self._size:
            raise IndexError("index out of range")
        if self._size == self._capacity:
            self._resize(self._capacity * 2)
        # Shift elements right from the back so nothing is overwritten
        for i in range(self._size, index, -1):
            self._data[i] = self._data[i - 1]
        self._data[index] = value
        self._size += 1

    def _resize(self, new_capacity: int) -> None:
        new_buffer: list[object | None] = [None] * new_capacity
        for i in range(self._size):
            new_buffer[i] = self._data[i]
            self.resize_copies += 1
        self._data = new_buffer
        self._capacity = new_capacity


def remove_duplicates_sorted(nums: list[int]) -> int:
    """Modifies sorted nums in place and returns the count of unique values."""
    if not nums:
        return 0
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return write
\`\`\`

## Dry Run
Tracing \`remove_duplicates_sorted([1, 1, 2, 2, 3])\`:
| \`read\` | \`nums[read]\` | \`nums[write - 1]\` | Action | Array prefix (\`0..write-1\`) | \`write\` |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 1 | Duplicate — skip | \`[1]\` | 1 |
| 2 | 2 | 1 | Write at 1, \`write += 1\` | \`[1, 2]\` | 2 |
| 3 | 2 | 2 | Duplicate — skip | \`[1, 2]\` | 2 |
| 4 | 3 | 2 | Write at 2, \`write += 1\` | \`[1, 2, 3]\` | 3 |

Returns \`3\`, with unique prefix \`[1, 2, 3]\`.

## Complexity Analysis
- **Index read/write:** **O(1)** time, **O(1)** space.
- **\`append\`:** **O(1) amortized** time (O(n) worst-case on a single resize), **O(n)** total buffer space.
- **\`insert_at(0, x)\` / \`pop(0)\`:** **O(n)** time due to shifting all elements.
- **\`remove_duplicates_sorted\`:** **O(n)** time, **O(1)** extra space.

## Common Mistakes
- **Using \`list.insert(0, x)\` or \`list.pop(0)\` in a loop:** Turns an intended O(n) loop into **O(n²)**. Use \`collections.deque\` for front operations.
- **Shifting elements left-to-right during insertion:** Overwrites the very elements you haven't moved yet. Always shift from the **back**.
- **Forgetting \`nums == []\` edge case:** Checking \`nums[0]\` without guarding empty lists throws \`IndexError\`.
- **Copying arrays with slicing inside loops:** \`arr = arr[1:]\` allocates and copies O(n) elements every iteration.

## Practice
1. **[Beginner]** Explain why accessing \`arr[999]\` takes the same time as accessing \`arr[0]\`.
2. **[Beginner]** A dynamic array has capacity 4 and holds 4 elements. How many element copies occur if you append 5 more items using a doubling strategy?
3. **[Intermediate]** Implement \`rotate_right(nums, k)\` in place in **O(n)** time and **O(1)** space (hint: three reversals). Handle \`k >= len(nums)\` and empty lists.
4. **[Intermediate]** Prove why growing a dynamic array by a fixed \`+100\` slots per resize produces **O(n²)** total work over \`n\` appends.
5. **[Challenge]** Design a dynamic array that *also* shrinks capacity by half when appropriate without causing "thrashing" (oscillating O(n) resizes on alternating append/pop at the boundary).

## Key Takeaways
- Contiguous memory gives O(1) random access and excellent CPU cache performance.
- Multiplying capacity (e.g., 2×) makes \`append\` **O(1) amortized**.
- Shifting elements for front/middle edits costs **O(n)** — reach for a deque or two-pointer rewrite instead.
- Always guard empty-array edge cases and avoid hidden O(n) slices in loops.`,
  },
  {
    modulePosition: 1,
    lessonPosition: 3,
    description:
      "Compare pointer-based linked lists against contiguous arrays and build clean Stack (LIFO) and Queue (FIFO) abstractions.",
    content: `# Linked Lists, Stacks, and Queues in Practice

## Introduction
Arrays excel at reading by index, yet inserting at the front forces every neighbor to shuffle over. **Linked lists** take the opposite trade-off: each element lives anywhere in memory and points to the next. Meanwhile, **Stacks** and **Queues** restrict *where* you insert and remove — turning simple building blocks into engines for undo history, bracket validation, task scheduling, and graph search.

## Detailed Explanation
### Step 1: Singly Linked Lists
A singly linked list chains \`Node\` objects together:
- Each node stores \`value\` and a reference \`next\` pointing to the following node (or \`None\` at the tail).
- The list stores a reference to \`head\` (and optionally \`tail\` for O(1) appends).
- Prepending at \`head\` only rewires two pointers → **O(1)**.
- Finding the \`k\`-th element requires walking \`k\` pointers from \`head\` → **O(n)**.

### Step 2: Stacks — Last In, First Out (LIFO)
Think of a stack of plates: you only place (\`push\`) and remove (\`pop\`) from the **top**.
- Real-world uses: function **call stack**, browser back button, undo/redo, DFS traversal, balanced parentheses checking.
- Backed efficiently by a Python \`list\` (\`append\` and \`pop()\` from the **end** are both O(1) amortized!).

### Step 3: Queues — First In, First Out (FIFO)
Think of a line at a coffee counter: the first person in (\`enqueue\`) is the first person served (\`dequeue\`).
- Real-world uses: print/job queues, BFS shortest-path search, rate-limiting sliding windows.
- **Crucial Python note:** Do **not** use \`list.pop(0)\` for a queue (O(n) shift). Use \`collections.deque\` (\`append\` + \`popleft\`, both **O(1)**) or a linked list with \`head\` and \`tail\`.

## Important Concepts
- **Dummy (sentinel) node:** A fake node placed before \`head\` to eliminate special-case \`if head is None\` code during deletion and merging.
- **Pointer rewiring order:** Always save \`curr.next\` before overwriting it, or you lose the rest of the list permanently.
- **LIFO vs. FIFO:** Stack returns the *newest* item; Queue returns the *oldest* item.
- **Memory overhead:** Every linked-list node stores an extra pointer alongside its value and loses CPU cache locality compared to arrays.

## Examples
### Example 1: Reversing a Linked List Iteratively
Given \`1 → 2 → 3 → None\`, maintain \`prev = None\` and \`curr = head\`. At each step, save \`nxt = curr.next\`, flip \`curr.next = prev\`, then advance \`prev = curr\` and \`curr = nxt\`.

### Example 2: Balanced Brackets With a Stack
For \`"({[]})"\`: push opening brackets \`(\`, \`{\`, \`[\`. On each closing bracket, pop the top and verify it matches. At the end, the stack **must** be empty (catches unclosed openers like \`"(("\`).

## Code Implementation (Python)
\`\`\`python
from collections import deque
from typing import Optional


class ListNode:
    def __init__(self, value: int, next_node: Optional["ListNode"] = None) -> None:
        self.value = value
        self.next = next_node


class SinglyLinkedList:
    def __init__(self) -> None:
        self.head: Optional[ListNode] = None
        self.tail: Optional[ListNode] = None
        self._size = 0

    def __len__(self) -> int:
        return self._size

    def prepend(self, value: int) -> None:
        """O(1) insert at the front."""
        node = ListNode(value, self.head)
        self.head = node
        if self.tail is None:
            self.tail = node
        self._size += 1

    def append(self, value: int) -> None:
        """O(1) insert at the back using tail pointer."""
        node = ListNode(value)
        if self.tail is None:
            self.head = node
            self.tail = node
        else:
            self.tail.next = node
            self.tail = node
        self._size += 1

    def reverse(self) -> None:
        """Reverses links in place in O(n) time and O(1) space."""
        prev: Optional[ListNode] = None
        curr = self.head
        self.tail = self.head
        while curr is not None:
            nxt = curr.next       # Save remaining list before flipping pointer
            curr.next = prev      # Reverse link
            prev = curr
            curr = nxt
        self.head = prev


def is_balanced_brackets(text: str) -> bool:
    """Validates (), [], {} nesting using a LIFO stack: O(n) time & space."""
    pairs = {")": "(", "]": "[", "}": "{"}
    stack: list[str] = []

    for ch in text:
        if ch in ("(", "[", "{"):
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0


class SimpleQueue:
    """O(1) FIFO queue backed by collections.deque."""

    def __init__(self) -> None:
        self._items: deque[object] = deque()

    def enqueue(self, item: object) -> None:
        self._items.append(item)

    def dequeue(self) -> object:
        if not self._items:
            raise IndexError("dequeue from empty queue")
        return self._items.popleft()

    def is_empty(self) -> bool:
        return not self._items
\`\`\`

## Dry Run
Tracing \`reverse()\` on \`1 → 2 → 3 → None\`:
| Step | \`prev\` | \`curr\` | \`nxt\` | List flipped so far |
| --- | --- | --- | --- | --- |
| Start | \`None\` | \`1\` | — | \`None\` |
| 1 | \`1\` | \`2\` | \`2\` | \`1 → None\` |
| 2 | \`2\` | \`3\` | \`3\` | \`2 → 1 → None\` |
| 3 | \`3\` | \`None\` | \`None\` | \`3 → 2 → 1 → None\` |

Finally \`self.head = 3\` (and \`self.tail\` points to \`1\`).

## Complexity Analysis
- **Linked list \`prepend\` / \`append\` (with tail):** **O(1)** time, **O(1)** space.
- **Linked list search / access by index:** **O(n)** time, **O(1)** space.
- **\`reverse()\`:** **O(n)** time, **O(1)** auxiliary space.
- **Stack \`push\` / \`pop\`:** **O(1)** amortized time (Python \`list\`).
- **Queue \`enqueue\` / \`dequeue\`:** **O(1)** time (\`collections.deque\`).
- **\`is_balanced_brackets\`:** **O(n)** time, **O(n)** worst-case stack space.

## Common Mistakes
- **Losing the tail reference on reverse or single-element delete:** Always update \`head\` *and* \`tail\` when emptying or reversing a list.
- **Using \`list.pop(0)\` as a queue:** Looks clean, silently runs in **O(n)** per dequeue.
- **Forgetting non-empty stack check:** \`"(((" \` matches every closer it sees (zero), so returning \`True\` without checking \`not stack\` is wrong.
- **Dereferencing \`None\`:** Checking \`curr.next.value\` before verifying \`curr is not None and curr.next is not None\`.

## Practice
1. **[Beginner]** Which data structure (Stack or Queue) fits: (a) undo history in a text editor, (b) customer support tickets processed in arrival order?
2. **[Beginner]** Trace \`is_balanced_brackets("([)]")\` step by step and show exactly where it returns \`False\`.
3. **[Intermediate]** Implement \`has_cycle(head)\` using Floyd's slow/fast pointers in **O(n)** time and **O(1)** space.
4. **[Intermediate]** Delete all nodes matching a target value from a singly linked list using a **dummy head node** so deleting the original head needs no special case.
5. **[Challenge]** Implement a **MinStack** supporting \`push\`, \`pop\`, \`top\`, and \`get_min\` all in **O(1)** time.

## Key Takeaways
- Linked lists give O(1) edge pointer insertions but trade away O(1) random indexing and cache locality.
- Stacks are LIFO (best for nested structures & backtracking); Queues are FIFO (best for fair ordering & level-order search).
- Always reach for \`collections.deque\` instead of \`list.pop(0)\` for queues in Python.`,
  },
  {
    modulePosition: 1,
    lessonPosition: 4,
    description:
      "Test your intuition on Big-O analysis, dynamic resizing, linked memory trade-offs, and choosing the right linear data structure.",
    content: `# Complexity Check & Trade-Off Quiz

## Introduction
Knowing definitions is easy; choosing the **right** structure under real constraints is what separates memorizing DSA from mastering it. Use this checkpoint quiz to test your instincts across Big-O growth, dynamic array costs, and linear data structures before moving to Module 2.

*Try answering every question on paper before revealing the explanations below!*

## Detailed Explanation
How to approach every trade-off question calmly:
1. Identify the **dominant operations** (reads by index? front removals? membership tests? LIFO/FIFO?).
2. Estimate the **input size \`n\`** and whether memory is tight.
3. Check for **hidden linear work** (shifting, scanning, slicing, or deep recursion).
4. Compare both **worst-case** and **amortized** costs.

## Important Concepts
Quick cheat sheet of Module 1 guarantees:
- **Dynamic array (\`list\`):** \`arr[i]\` O(1), \`append\` O(1) amortized, \`pop(0)\` / \`insert(0, x)\` O(n), \`x in list\` O(n).
- **Singly linked list (with tail):** \`prepend\` / \`append\` O(1), index lookup O(n), in-place reverse O(n) time / O(1) space.
- **Stack (\`list\`):** \`push\` / \`pop\` end O(1) amortized.
- **Queue (\`deque\`):** \`append\` / \`popleft\` O(1).

## Examples
### Quiz Questions
**Q1 (Growth Rates):** A function runs \`n\` steps, then calls another loop running \`n²\` steps, then runs \`log n\` steps. What is its tight complexity **Θ**?

**Q2 (Python Trap):** Why is this code slow for \`n = 200,000\`?
\`\`\`python
def build_front(n: int) -> list[int]:
    out = []
    for i in range(n):
        out.insert(0, i)
    return out
\`\`\`

**Q3 (Amortized Cost):** Your friend claims \`list.append()\` is O(n), because resizing copies all elements. How do you explain why a sequence of \`n\` appends is still **O(n)** total (O(1) amortized)?

**Q4 (Structure Choice):** You receive a stream of events and must always process the **oldest** unprocessed event first, with up to 100,000 events/second. Which structure should you pick and why?

**Q5 (Linked List Edge Case):** When reversing a linked list in place, what goes wrong if you forget to store \`nxt = curr.next\` before setting \`curr.next = prev\`?

## Code Implementation (Python)
\`\`\`python
from collections import deque


def build_front_fast(n: int) -> list[int]:
    """O(n) replacement for repeated list.insert(0, i)."""
    out = deque()
    for i in range(n):
        out.appendleft(i)
    return list(out)


def verify_answers_demo() -> None:
    """Quick sanity check comparing O(n) front-build output."""
    assert build_front_fast(5) == [4, 3, 2, 1, 0]
    assert build_front_fast(0) == []
\`\`\`

## Dry Run
### Worked Quiz Answers
- **A1:** **Θ(n²)** — the \`n²\` term dominates both \`n\` and \`log n\` for large \`n\`.
- **A2:** Each \`out.insert(0, i)\` shifts all existing \`i\` items right, so total work is \`0 + 1 + 2 + ... + (n - 1) = n(n - 1)/2 = O(n²)\`. Switching to \`deque.appendleft\` (or appending and reversing once at the end) brings it down to **O(n)**.
- **A3:** Doubling capacity guarantees the total number of copied elements across \`n\` appends is a geometric series \`1 + 2 + 4 + ... + n/2 < n\`. Dividing total work \`< 2n\` by \`n\` appends gives **O(1) amortized** per append.
- **A4:** A **Queue** backed by \`collections.deque\` (or a linked list with \`head\` and \`tail\`) gives **O(1)** enqueue and dequeue with FIFO order.
- **A5:** Once \`curr.next\` is overwritten with \`prev\`, the reference to the remainder of the list is lost immediately, truncating the list and preventing the loop from advancing.

## Complexity Analysis
- \`build_front\` (naive \`insert(0)\`): **O(n²)** time, **O(n)** space.
- \`build_front_fast\` (\`deque.appendleft\`): **O(n)** time, **O(n)** space.

## Common Mistakes
- **Picking linked lists solely for "fast insertion" without considering search:** If you must *find* the middle position first, the search still costs O(n).
- **Optimizing prematurely:** For tiny inputs (e.g., \`n < 20\`), simplicity and readability beat micro-optimizations — still keep good asymptotic habits!
- **Forgetting \`list.reverse()\` trick:** Appending \`n\` items in order and calling \`out.reverse()\` once is also **O(n)** and simpler than a deque when you only need a final list.

## Practice
1. **[Beginner]** Order these from fastest to slowest growth for large \`n\`: \`O(n²)\`, \`O(1)\`, \`O(n log n)\`, \`O(log n)\`, \`O(n)\`, \`O(2ⁿ)\`.
2. **[Beginner]** What happens to time complexity if you implement a Stack using \`list.insert(0, x)\` and \`list.pop(0)\` instead of \`append\` and \`pop()\`?
3. **[Intermediate]** Given a string of length \`n\`, why is building a result via repeated \`s += ch\` inside a loop sometimes slower than collecting characters in a list and calling \`"".join(parts)\`?
4. **[Challenge]** Explain how you could simulate a **FIFO Queue using two LIFO Stacks** and prove that both \`enqueue\` and \`dequeue\` achieve **O(1) amortized** time.

## Key Takeaways
- Dominant terms decide asymptotic scaling — spot them before worrying about small constants.
- Match the data structure to the **most frequent operations** (index access vs. LIFO vs. FIFO vs. edge edits).
- Always double-check Python-specific costs (\`pop(0)\`, \`insert(0)\`, \`x in list\`) before shipping loops over large data.`,
  },
];
