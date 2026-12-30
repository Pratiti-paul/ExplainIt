import type { LessonContentSeed } from "./module-1.ts";

export const MODULE_2_LESSONS: readonly LessonContentSeed[] = [
  {
    modulePosition: 2,
    lessonPosition: 1,
    description:
      "Master binary search invariants to eliminate infinite loops and apply binary search to monotonic answer spaces.",
    content: `# Binary Search Beyond Sorted Arrays

## Introduction
Almost every programmer learns binary search as "find a number in a sorted list." The deeper superpower is realizing binary search works on **any monotonic boundary** — any range where the answer switches cleanly from \`False, False, ..., False\` to \`True, True, ..., True\`. That insight lets you solve scheduling, capacity, and square-root problems in **O(log n)** time.

## Detailed Explanation
### Step 1: The Core Invariant
In classic binary search over a sorted list \`nums\`, we keep a search interval \`[low, high]\` with one ironclad promise (invariant):

*If \`target\` exists anywhere in \`nums\`, it must lie inside \`[low, high]\`.*

At each step, compute \`mid = low + (high - low) // 2\` (avoids integer overflow in fixed-width languages and reads cleanly).
- If \`nums[mid] == target\`, return \`mid\`.
- If \`nums[mid] < target\`, everything at or left of \`mid\` is too small → \`low = mid + 1\`.
- Otherwise, everything at or right of \`mid\` is too large → \`high = mid - 1\`.

### Step 2: Finding the *First* True (Lower Bound)
When duplicates exist or you search an **answer space**, you don't stop on the first match — you want the **smallest index or value where a condition \`predicate(x)\` becomes \`True\`**.
- Keep \`low = min_possible\`, \`high = max_possible\`, looping \`while low < high:\`.
- If \`predicate(mid)\` is \`True\`, \`mid\` *might* be the answer, so keep it: \`high = mid\`.
- If \`predicate(mid)\` is \`False\`, \`mid\` cannot be the answer: \`low = mid + 1\`.
- When the loop ends, \`low == high\` points straight at the first \`True\`!

*(Because \`mid\` rounds **down**, setting \`high = mid\` and \`low = mid + 1\` **strictly shrinks** the interval every iteration — zero infinite loops!)*

## Important Concepts
- **Monotonicity:** Once \`predicate(x)\` is \`True\`, it remains \`True\` for all \`x' > x\`.
- **Feasibility check:** On answer-space problems, you guess a candidate answer \`mid\` and write a fast **O(n)** helper \`can_finish(mid)\`.
- **Search bounds:** Choose \`low\` as the smallest plausible answer and \`high\` as a guaranteed-feasible upper bound.
- **Halving guarantee:** A range of \`1,000,000,000\` values shrinks to 1 in just **30 iterations** (\`2³⁰ ≈ 10⁹\`).

## Examples
### Example 1: First Occurrence in a Sorted Array with Duplicates
For \`[2, 4, 4, 4, 7, 9]\` and \`target = 4\`, standard binary search might return index \`2\`. Lower-bound binary search finds index **\`1\`**.

### Example 2: Minimum Eating / Processing Speed (Binary Search on Answer)
Given job sizes \`piles\` and a deadline of \`h\` hours, find the **minimum integer speed \`k\`** such that finishing all piles takes \`<= h\` hours. Notice \`can_finish(k)\` is monotonic: if speed \`k\` works, \`k + 1\` also works!

## Code Implementation (Python)
\`\`\`python
from typing import Optional


def binary_search(nums: list[int], target: int) -> int:
    """Returns index of target in sorted nums, or -1 if absent."""
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


def lower_bound(nums: list[int], target: int) -> int:
    """Returns the first index i where nums[i] >= target (or len(nums))."""
    low, high = 0, len(nums)
    while low < high:
        mid = low + (high - low) // 2
        if nums[mid] >= target:
            high = mid
        else:
            low = mid + 1
    return low


def min_processing_rate(piles: list[int], hours: int) -> Optional[int]:
    """Finds the smallest integer rate k finishing all piles within \`hours\`."""
    if not piles:
        return 0
    if hours < len(piles):
        return None  # Impossible: each pile needs at least 1 hour

    def can_finish(rate: int) -> bool:
        total_hours = 0
        for pile in piles:
            total_hours += (pile + rate - 1) // rate  # Exact integer ceiling
        return total_hours <= hours

    low, high = 1, max(piles)
    while low < high:
        mid = low + (high - low) // 2
        if can_finish(mid):
            high = mid
        else:
            low = mid + 1
    return low
\`\`\`

## Dry Run
Tracing \`min_processing_rate([3, 6, 7, 11], hours=8)\` (\`low = 1, high = 11\`):
| Step | \`low\` | \`high\` | \`mid\` | Hours needed at rate \`mid\` | Feasible (\`<= 8\`)? | Next bounds |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 11 | 6 | \`1 + 1 + 2 + 2 = 6\` | Yes | \`high = 6\` |
| 2 | 1 | 6 | 3 | \`1 + 2 + 3 + 4 = 10\` | No | \`low = 4\` |
| 3 | 4 | 6 | 5 | \`1 + 2 + 2 + 3 = 8\` | Yes | \`high = 5\` |
| 4 | 4 | 5 | 4 | \`1 + 2 + 2 + 3 = 8\` | Yes | \`high = 4\` |

Loop exits with \`low == high == 4\`. Minimum valid rate is **\`4\`**!

## Complexity Analysis
- **\`binary_search\` / \`lower_bound\`:** **O(log n)** time, **O(1)** space.
- **\`min_processing_rate\`:** **O(n log M)** time (where \`M = max(piles)\`), **O(1)** space.

## Common Mistakes
- **Infinite loop with \`low = mid\`:** Since \`mid = (low + high) // 2\` rounds *down*, when \`high == low + 1\`, \`mid == low\`, so \`low = mid\` never advances!
- **Mixing \`low <= high\` with \`high = mid\`:** Loops forever when \`low == high\`. Match \`while low < high\` with \`high = mid\`, and \`while low <= high\` with \`low = mid + 1; high = mid - 1\`.
- **Applying binary search to non-monotonic predicates:** Always verify there is a single \`False → True\` switch.
- **Floating-point rounding in ceiling division:** Prefer \`(pile + rate - 1) // rate\` over \`math.ceil(pile / rate)\` for exact huge integers.

## Practice
1. **[Beginner]** What happens in \`binary_search([5], 5)\` vs. \`binary_search([], 5)\`? Trace both.
2. **[Beginner]** Given \`[1, 3, 3, 3, 5, 8]\`, what index does \`lower_bound(nums, 3)\` return? What about \`lower_bound(nums, 4)\`?
3. **[Intermediate]** Implement \`integer_sqrt(n)\` returning \`floor(√n)\` in **O(log n)** time without using \`math.sqrt\`.
4. **[Intermediate]** Search for a target in a **rotated sorted array** with distinct elements (e.g., \`[4, 5, 6, 7, 0, 1, 2]\`) in **O(log n)**.
5. **[Challenge]** Given book page counts and \`k\` students, allocate contiguous sections to minimize the maximum pages assigned to any student.

## Key Takeaways
- Binary search is really **monotonic boundary search**, not just array lookup.
- Pair \`while low < high\` with \`high = mid\` and \`low = mid + 1\` to guarantee termination.
- On answer-space problems, turn an optimization question ("find minimum X") into a yes/no check ("is X feasible?").`,
  },
  {
    modulePosition: 2,
    lessonPosition: 2,
    description:
      "Understand divide-and-conquer sorting with Merge Sort and Quick Sort, analyze stability, and compare worst-case vs. practical speed.",
    content: `# Merge Sort, Quick Sort, and Stability

## Introduction
Sorting turns chaotic data into structure that enables binary search, fast deduplication, and clean reporting. Simple sorts like Bubble Sort take **O(n²)** — painfully slow on 100,000 items. **Merge Sort** and **Quick Sort** use **divide and conquer** to shatter that barrier and achieve **O(n log n)** sorting, each with its own classic trade-offs.

## Detailed Explanation
### Step 1: Merge Sort (Split Easily, Merge Carefully)
1. **Base case:** A list of 0 or 1 element is already sorted.
2. **Divide:** Split the list in half into \`left\` and \`right\`.
3. **Conquer:** Recursively sort both halves.
4. **Combine (Merge):** Walk two pointers through \`left\` and \`right\`, always picking the smaller front element into the result.

Because we split in half every level, the recursion tree has **log₂(n) levels**, and merging all chunks across any single level touches **n elements** → **guaranteed Θ(n log n)** in best, average, and worst cases!

### Step 2: Quick Sort (Partition Carefully, No Merge Needed)
1. Pick a **pivot** element.
2. **Partition** the subarray in place so elements \`< pivot\` sit on the left and elements \`>= pivot\` sit on the right. Now the pivot is in its **final sorted position**!
3. Recursively Quick Sort the left and right partitions.

Quick Sort is **in-place** (only O(log n) recursion stack on average) and has great cache locality, making it fast in practice. However, if pivots are consistently terrible (like always picking the first element of an already-sorted list), partitions shrink by only 1 each step → **O(n²) worst case**. Randomized pivot selection fixes that in practice!

### Step 3: Stability Matters
A sorting algorithm is **stable** if two records with **equal keys** keep their original relative order.
- Suppose you sort students by **name** first, then by **grade**. A stable sort keeps students with the same grade in alphabetical order!
- **Merge Sort:** Stable (when using \`left[i] <= right[j]\` on ties).
- **Standard Quick Sort:** **Not** stable (long-distance swaps reorder equal elements).

## Important Concepts
- **Divide and conquer:** Break a problem into independent smaller subproblems, solve recursively, and combine results.
- **Comparison sort lower bound:** Any algorithm sorting strictly via \`<\` / \`>\` comparisons requires **Ω(n log n)** comparisons in the worst case.
- **Lomuto vs. Hoare partitioning:** Lomuto (single scan pointer) is easier to read; Hoare moves two pointers inward with fewer swaps.
- **Python's built-in \`sorted()\` (Timsort):** A hybrid of Merge Sort and Insertion Sort — **stable**, **O(n log n)** worst case, and **O(n)** on already-sorted data.

## Examples
### Example: Merging Two Sorted Halves
\`left = [2, 5, 8]\`, \`right = [1, 5, 9]\`:
1. Compare \`2\` vs \`1\` → take \`1\`
2. Compare \`2\` vs \`5\` → take \`2\`
3. Compare \`5\` (left) vs \`5\` (right) → take **left \`5\`** (\`<=\` preserves stability!)
4. Compare \`8\` vs \`5\` → take \`5\` (right)
5. Compare \`8\` vs \`9\` → take \`8\`, then append remaining \`9\` → \`[1, 2, 5, 5, 8, 9]\`.

## Code Implementation (Python)
\`\`\`python
import random


def merge_sort(nums: list[int]) -> list[int]:
    """Stable divide-and-conquer sort: Theta(n log n) time, O(n) space."""
    if len(nums) <= 1:
        return nums[:]
    mid = len(nums) // 2
    left = merge_sort(nums[:mid])
    right = merge_sort(nums[mid:])
    return _merge(left, right)


def _merge(left: list[int], right: list[int]) -> list[int]:
    merged: list[int] = []
    i = j = 0
    while i < len(left) and j < len(right):
        # Use <= so equal elements from left stay before right (stability)
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged


def quick_sort(nums: list[int]) -> list[int]:
    """In-place Quick Sort with randomized pivot to avoid sorted-input O(n^2)."""
    result = nums[:]
    _quick_sort_range(result, 0, len(result) - 1)
    return result


def _quick_sort_range(arr: list[int], low: int, high: int) -> None:
    if low >= high:
        return
    pivot_index = _randomized_partition(arr, low, high)
    _quick_sort_range(arr, low, pivot_index - 1)
    _quick_sort_range(arr, pivot_index + 1, high)


def _randomized_partition(arr: list[int], low: int, high: int) -> int:
    rand_idx = random.randint(low, high)
    arr[rand_idx], arr[high] = arr[high], arr[rand_idx]
    pivot = arr[high]
    store = low
    for i in range(low, high):
        if arr[i] < pivot:
            arr[store], arr[i] = arr[i], arr[store]
            store += 1
    arr[store], arr[high] = arr[high], arr[store]
    return store
\`\`\`

## Dry Run
Tracing \`_randomized_partition([3, 7, 2, 5], 0, 3)\` assuming pivot chosen is \`5\` (already at index 3):
| \`i\` | \`arr[i]\` | \`arr[i] < 5?\` | \`store\` | Array after step |
| --- | --- | --- | --- | --- |
| 0 | 3 | Yes | 0 → 1 | \`[3, 7, 2, 5]\` |
| 1 | 7 | No | 1 | \`[3, 7, 2, 5]\` |
| 2 | 2 | Yes | 1 → 2 | \`[3, 2, 7, 5]\` |
| End | Swap \`store=2\` & \`high=3\` | — | 2 | \`[3, 2, 5, 7]\` |

Pivot \`5\` lands at index **\`2\`** — everything left (\`3, 2\`) is \`< 5\`, everything right (\`7\`) is \`>= 5\`.

## Complexity Analysis
| Algorithm | Best | Average | Worst | Extra Space | Stable? |
| --- | --- | --- | --- | --- | --- |
| Merge Sort | Θ(n log n) | Θ(n log n) | Θ(n log n) | O(n) | Yes |
| Quick Sort (rand.) | Θ(n log n) | Θ(n log n) | O(n²) | O(log n) avg | No |

## Common Mistakes
- **Breaking Merge Sort stability:** Writing \`left[i] < right[j]\` instead of \`<=\` puts right-half ties first.
- **Deterministic first-element pivot in Quick Sort:** Turns sorting an already-sorted list into **O(n²)** and risks Python \`RecursionError\`.
- **Forgetting base case \`len <= 1\` or \`low >= high\`:** Causes infinite recursion.
- **Omitting tail elements in \`_merge\`:** Forgetting \`merged.extend(left[i:])\` and \`merged.extend(right[j:])\` silently drops remaining items!

## Practice
1. **[Beginner]** Sort \`[38, 27, 43, 3, 9, 82, 10]\` by hand showing every split and merge step of Merge Sort.
2. **[Beginner]** Give a real-world example where **stability** matters when sorting a table of user data.
3. **[Intermediate]** Why is Merge Sort often preferred over Quick Sort when sorting **linked lists**?
4. **[Intermediate]** Implement **Quickselect** to find the \`k\`-th smallest element in **O(n) average** time using \`_randomized_partition\`.
5. **[Challenge]** Sort a list containing only \`0\`, \`1\`, and \`2\` in one pass and O(1) space (Dutch National Flag 3-way partition).

## Key Takeaways
- Merge Sort guarantees **Θ(n log n)** and **stability** at the cost of **O(n)** extra space.
- Quick Sort is fast and in-place on average; randomized pivots guard against worst-case inputs.
- Both illustrate divide and conquer: do the hard work either while *combining* (Merge Sort) or while *dividing* (Quick Sort).`,
  },
  {
    modulePosition: 2,
    lessonPosition: 3,
    description:
      "Traverse binary trees recursively and iteratively, and enforce Binary Search Tree ordering invariants during lookup and insertion.",
    content: `# Binary Trees, Traversals, and BST Invariants

## Introduction
Arrays and linked lists are linear: every item has at most one neighbor ahead of it. Real-world data — file systems, HTML DOMs, syntax trees, and database indexes — is **hierarchical**. **Binary trees** represent branching hierarchies naturally, and adding a simple ordering rule turns one into a **Binary Search Tree (BST)** with fast search and sorted traversal.

## Detailed Explanation
### Step 1: Anatomy of a Binary Tree
Each \`TreeNode\` holds a \`value\`, a \`left\` child reference, and a \`right\` child reference (either may be \`None\`).
- **Root:** The single top node with no parent.
- **Leaf:** A node with no children (\`left is None and right is None\`).
- **Height:** Number of edges on the longest path from a node down to a leaf (empty tree height = -1, single node = 0; some texts count nodes instead — always state your convention!).

### Step 2: Four Essential Traversals
1. **Preorder (Root → Left → Right):** Great for serializing or copying a tree structure.
2. **Inorder (Left → Root → Right):** On a **BST**, visits every value in **strictly ascending sorted order**!
3. **Postorder (Left → Right → Root):** Great for deleting nodes or evaluating bottom-up properties (like height or expression values).
4. **Level-order (BFS with a Queue):** Visits nodes row by row, top to bottom.

### Step 3: The Global BST Invariant
A common trap is thinking a BST only requires \`left.val < node.val < right.val\`. **That is incomplete!**
The true invariant is **global**:
- *Every* node in the **entire left subtree** of \`node\` must be \`< node.val\`.
- *Every* node in the **entire right subtree** of \`node\` must be \`> node.val\`.

When validating a BST, pass \`(low_bound, high_bound)\` down the recursion so every descendant satisfies the ancestor constraints too.

## Important Concepts
- **Balanced vs. skewed BST:** When balanced (height ≈ \`log₂ n\`), search/insert take **O(log n)**. If you insert sorted keys \`1, 2, 3, 4, 5\`, the BST degenerates into a linked list → **O(n)**!
- **Recursive vs. iterative DFS:** Recursion is concise; an explicit stack avoids hitting Python's recursion limit on deep skewed trees.
- **Self-balancing trees (preview):** AVL trees, Red-Black trees, and B-trees (used by PostgreSQL) automatically rebalance to guarantee **O(log n)** height.

## Examples
### Example: Local Check Trap That Fails
Consider root \`10\`, left child \`5\`, and right child of \`5\` equal to \`12\`:
- Locally, \`5 < 10\` ✓ and \`12 > 5\` ✓.
- Globally, \`12\` is in the **left subtree** of \`10\`, violating \`12 < 10\`!
Passing \`(low, high)\` bounds immediately catches \`12\` because its allowed range is \`(-∞, 10)\`.

## Code Implementation (Python)
\`\`\`python
from collections import deque
from typing import Optional


class TreeNode:
    def __init__(
        self,
        value: int,
        left: Optional["TreeNode"] = None,
        right: Optional["TreeNode"] = None,
    ) -> None:
        self.value = value
        self.left = left
        self.right = right


def inorder_traversal(root: Optional[TreeNode]) -> list[int]:
    """Recursive Left -> Root -> Right traversal."""
    result: list[int] = []

    def dfs(node: Optional[TreeNode]) -> None:
        if node is None:
            return
        dfs(node.left)
        result.append(node.value)
        dfs(node.right)

    dfs(root)
    return result


def level_order_traversal(root: Optional[TreeNode]) -> list[list[int]]:
    """BFS level-order traversal grouped by depth."""
    if root is None:
        return []
    levels: list[list[int]] = []
    queue: deque[TreeNode] = deque([root])

    while queue:
        level_size = len(queue)
        current_level: list[int] = []
        for _ in range(level_size):
            node = queue.popleft()
            current_level.append(node.value)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        levels.append(current_level)
    return levels


def bst_insert(root: Optional[TreeNode], value: int) -> TreeNode:
    """Inserts value into a BST while preserving ordering (ignores duplicates)."""
    if root is None:
        return TreeNode(value)
    if value < root.value:
        root.left = bst_insert(root.left, value)
    elif value > root.value:
        root.right = bst_insert(root.right, value)
    return root


def is_valid_bst(root: Optional[TreeNode]) -> bool:
    """Validates the global BST invariant using inherited (low, high) bounds."""

    def check(node: Optional[TreeNode], low: float, high: float) -> bool:
        if node is None:
            return True
        if not (low < node.value < high):
            return False
        return check(node.left, low, node.value) and check(node.right, node.value, high)

    return check(root, float("-inf"), float("inf"))
\`\`\`

## Dry Run
Tracing \`inorder_traversal\` on BST with root \`8\`, left \`3\` (children \`1, 6\`), right \`10\` (right child \`14\`):
1. Recurse left to \`3\`, then left to \`1\` → visit **\`1\`**.
2. Return to \`3\` → visit **\`3\`**.
3. Recurse right to \`6\` → visit **\`6\`**.
4. Return to \`8\` → visit **\`8\`**.
5. Recurse right to \`10\` → visit **\`10\`**.
6. Recurse right to \`14\` → visit **\`14\`**.

Output: **\`[1, 3, 6, 8, 10, 14]\`** — perfectly sorted!

## Complexity Analysis
- **All traversals:** **O(n)** time (visits every node once), **O(h)** space for DFS stack (or **O(w)** max tree width for BFS queue).
- **BST search / insert:** **O(h)** time, where \`h = O(log n)\` when balanced and **O(n)** when skewed.
- **\`is_valid_bst\`:** **O(n)** time, **O(h)** recursion space.

## Common Mistakes
- **Only comparing parent to immediate children in \`is_valid_bst\`:** Misses deeper violations from ancestors.
- **Forgetting \`root is None\` empty-tree base case:** Crashes immediately when accessing \`root.value\` or enqueueing \`None\`.
- **Confusing height with depth:** Depth measures distance down from the **root**; height measures distance up from the deepest **leaf**.
- **Forgetting \`level_size = len(queue)\` in level-order BFS:** Mixing nodes from different levels together.

## Practice
1. **[Beginner]** Write down the preorder, inorder, and postorder outputs for a tree with root \`4\`, left \`2\`, right \`6\`, left-left \`1\`, left-right \`3\`.
2. **[Beginner]** What happens if you insert \`[10, 20, 30, 40, 50]\` into an unbalanced BST in that order? What is its height?
3. **[Intermediate]** Implement iterative \`inorder_traversal(root)\` using an explicit stack instead of recursion.
4. **[Intermediate]** Implement \`tree_height(root)\` and \`is_symmetric(root)\` in **O(n)** time.
5. **[Challenge]** Implement **BST deletion** (\`bst_delete(root, key)\`) handling all three cases: leaf node, one child, and two children (replace with inorder successor).

## Key Takeaways
- Every tree traversal visits all nodes in **O(n)** — pick the order that matches what your problem needs.
- **Inorder traversal** of a BST yields values in sorted order.
- Always enforce the **global** BST invariant via inherited bounds, never local parent-child checks alone.
- Unbalanced BSTs degrade to **O(n)** height, which is why real databases use balanced variants.`,
  },
  {
    modulePosition: 2,
    lessonPosition: 4,
    description:
      "Build a min-heap priority queue in a flat Python array and use it for fast top-K queries and scheduling workloads.",
    content: `# Priority Queues and Binary Heaps

## Introduction
In a normal queue, whoever arrived first gets served first. In real systems — emergency rooms, CPU task schedulers, Dijkstra's shortest path, and finding the top 10 trending topics — you need the **most urgent (smallest or largest)** item next, no matter when it arrived. A **Binary Heap** powers a **Priority Queue** with **O(1)** peek and **O(log n)** insert and pop.

## Detailed Explanation
### Step 1: Two Properties of a Min-Heap
1. **Shape property (complete binary tree):** Every level is completely filled except possibly the last, which fills strictly left to right.
2. **Heap-order property:** Every parent is \`<=\` both of its children. The global **minimum** always sits at the **root**!

*(Notice: siblings are NOT sorted against each other — only parent ≤ child!)*

### Step 2: Storing a Tree in a Flat Array (Zero Pointers!)
Because a binary heap is always a *complete* tree, there are never gaps in array indices (0-based):
- **Parent of \`i\`:** \`(i - 1) // 2\`
- **Left child of \`i\`:** \`2 * i + 1\`
- **Right child of \`i\`:** \`2 * i + 2\`

No \`TreeNode\` objects, no pointers, great CPU cache locality!

### Step 3: Sift-Up (Push) and Sift-Down (Pop)
- **\`push(x)\`:** Append \`x\` at the end of the array, then **sift up**: swap with its parent while \`x < parent\`.
- **\`pop_min()\`:** Save \`heap[0]\`, move the **last** element into index \`0\`, pop the end, then **sift down**: swap with the *smaller* of its two children while it is larger than that child.

## Important Concepts
- **Partial ordering vs. full sorting:** Finding the top \`k\` items from \`n\` using a heap of size \`k\` takes **O(n log k)** — far faster than sorting all \`n\` items (**O(n log n)**) when \`k ≪ n\`.
- **Max-heap in Python:** Python's \`heapq\` module is a **min-heap**. Store negated keys \`(-priority, item)\` for a max-heap!
- **Heapify in O(n):** Building a heap bottom-up starting from the last non-leaf node (\`n // 2 - 1\`) takes **O(n)** — faster than \`n\` separate pushes (**O(n log n)**).

## Examples
### Example: Top-K Largest Elements
Keep a **min-heap** of size at most \`k\`.
- Push each number into the heap.
- Whenever \`len(heap) > k\`, pop the **smallest** element out!
- At the end, the \`k\` largest elements remain inside the heap — no full sort required!

## Code Implementation (Python)
\`\`\`python
import heapq


class MinHeap:
    """Array-backed binary min-heap implementing a priority queue."""

    def __init__(self) -> None:
        self._data: list[int] = []

    def __len__(self) -> int:
        return len(self._data)

    def peek(self) -> int:
        if not self._data:
            raise IndexError("peek from empty heap")
        return self._data[0]

    def push(self, value: int) -> None:
        self._data.append(value)
        self._sift_up(len(self._data) - 1)

    def pop_min(self) -> int:
        if not self._data:
            raise IndexError("pop from empty heap")
        minimum = self._data[0]
        last = self._data.pop()
        if self._data:
            self._data[0] = last
            self._sift_down(0)
        return minimum

    def _sift_up(self, index: int) -> None:
        while index > 0:
            parent = (index - 1) // 2
            if self._data[index] < self._data[parent]:
                self._data[index], self._data[parent] = self._data[parent], self._data[index]
                index = parent
            else:
                break

    def _sift_down(self, index: int) -> None:
        n = len(self._data)
        while True:
            left = 2 * index + 1
            right = 2 * index + 2
            smallest = index

            if left < n and self._data[left] < self._data[smallest]:
                smallest = left
            if right < n and self._data[right] < self._data[smallest]:
                smallest = right

            if smallest == index:
                break
            self._data[index], self._data[smallest] = self._data[smallest], self._data[index]
            index = smallest


def top_k_largest(nums: list[int], k: int) -> list[int]:
    """Returns k largest elements in O(n log k) time and O(k) space."""
    if k <= 0:
        return []
    if k >= len(nums):
        return sorted(nums, reverse=True)

    heap: list[int] = []
    for num in nums:
        if len(heap) < k:
            heapq.heappush(heap, num)
        elif num > heap[0]:
            heapq.heapreplace(heap, num)
    return sorted(heap, reverse=True)
\`\`\`

## Dry Run
Tracing \`MinHeap\` pushes \`[10, 4, 7, 1]\`:
| Operation | Array state | Note |
| --- | --- | --- |
| \`push(10)\` | \`[10]\` | Root |
| \`push(4)\` | \`[4, 10]\` | \`4 < 10\`, sift up swaps 1↔0 |
| \`push(7)\` | \`[4, 10, 7]\` | \`7 >= 4\`, stays at index 2 |
| \`push(1)\` | \`[1, 4, 7, 10]\` | \`1 < 10\` (swap), \`1 < 4\` (swap) |
| \`pop_min()\` | \`[4, 10, 7]\` | Returns \`1\`; moves \`10\` to 0; swaps with smaller child \`4\` |

## Complexity Analysis
- **\`peek\`:** **O(1)** time, **O(1)** space.
- **\`push\` / \`pop_min\`:** **O(log n)** worst-case time, **O(1)** auxiliary space.
- **\`heapq.heapify\` (bottom-up):** **O(n)** time, **O(1)** extra space.
- **\`top_k_largest\`:** **O(n log k)** time, **O(k)** space.

## Common Mistakes
- **Swapping with the *larger* child during sift-down:** Breaks the min-heap invariant immediately! Always pick the **smallest** of \`(index, left, right)\`.
- **Using a max-heap for top-K largest:** Keeping a **min-heap** of size \`k\` lets you evict the smallest candidate in O(log k).
- **Expecting \`heap._data\` to be fully sorted:** Only \`_data[0]\` is guaranteed to be the minimum.
- **Comparing non-comparable tuples on ties in \`heapq\`:** Pushing \`(priority, payload)\` crashes if priorities tie and \`payload\` is a dict. Add a tie-breaker counter: \`(priority, seq, payload)\`.

## Practice
1. **[Beginner]** For a 0-based heap array of length 10, what are the parent and children indices of index \`3\`?
2. **[Beginner]** Is \`[2, 7, 5, 10, 8, 6]\` a valid min-heap? Check every parent against its children.
3. **[Intermediate]** Merge \`k\` sorted lists of total length \`N\` in **O(N log k)** time using \`heapq\`.
4. **[Intermediate]** Explain intuitively why bottom-up \`heapify\` runs in **O(n)** rather than **O(n log n)**.
5. **[Challenge]** Design a **MedianFinder** supporting \`add_num(x)\` in **O(log n)** and \`find_median()\` in **O(1)** using two heaps (a max-heap for the lower half and a min-heap for the upper half).

## Key Takeaways
- A binary heap is a complete tree stored compactly in an array with zero pointers.
- It provides **O(1) peek** and **O(log n) push/pop** by maintaining only partial parent-child ordering.
- Reach for heaps whenever you repeatedly need the min/max, scheduling, or top-K results.`,
  },
];
