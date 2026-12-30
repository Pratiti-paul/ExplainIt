import type { LessonContentSeed } from "./module-1.ts";

export const MODULE_3_LESSONS: readonly LessonContentSeed[] = [
  {
    modulePosition: 3,
    lessonPosition: 1,
    description:
      "Represent graphs with adjacency lists and master Breadth-First Search (BFS) and Depth-First Search (DFS) for connectivity and shortest paths.",
    content: `# BFS, DFS, and Shortest Path Foundations

## Introduction
Trees forbid cycles and give every node one parent. Real networks — social connections, road maps, course prerequisites, and computer routers — have arbitrary connections and cycles. **Graphs** model all of them, and **BFS** and **DFS** are the two foundational engines for exploring graphs cleanly and finding shortest unweighted paths.

## Detailed Explanation
### Step 1: Representing a Graph (Adjacency List)
A graph \`G = (V, E)\` has vertices \`V\` (nodes) and edges \`E\` (connections), either **directed** (one-way) or **undirected** (two-way).
- **Adjacency list** (\`dict[node, list[neighbor]]\`): Uses **O(V + E)** space — ideal for almost all real-world sparse graphs.
- **Adjacency matrix** (\`V × V\` grid): Uses **O(V²)** space — good only for very dense graphs or instant edge-existence checks.

### Step 2: Breadth-First Search (BFS) — Ripple Outward
BFS uses a **Queue (FIFO)** to visit all neighbors at distance 1, then distance 2, then distance 3...
- **Golden property:** On any **unweighted** graph (every edge costs 1), the *first time* BFS reaches a node is guaranteed to be via a **shortest path**!

### Step 3: Depth-First Search (DFS) — Dive Deep, Then Backtrack
DFS uses recursion or an explicit **Stack (LIFO)** to follow one path as far as possible before backtracking.
- Ideal for counting connected components, detecting cycles, exploring mazes, and topological sorting.

**Critical difference from trees:** Graphs can contain **cycles**! Always track a \`visited\` set and mark a node visited **when you enqueue it** (in BFS), not only when you pop it — otherwise the same node gets enqueued dozens of times.

## Important Concepts
- **Connected component:** A maximal group of vertices reachable from each other.
- **Parent map:** Storing \`parent[neighbor] = curr\` lets you reconstruct the actual shortest path back to \`start\`.
- **Weighted vs. unweighted:** BFS gives shortest paths **only** for unweighted graphs. For non-negative edge weights, use Dijkstra's algorithm (BFS + min-heap!).

## Examples
### Example: Shortest Path in a Social Network
Given edges \`A–B, A–C, B–D, C–E, D–E, E–F\`, find the fewest hops from \`A\` to \`F\`:
- Distance 0: \`A\`
- Distance 1: \`B, C\`
- Distance 2: \`D, E\`
- Distance 3: \`F\` → shortest path \`A → C → E → F\` (**3 hops**).

## Code Implementation (Python)
\`\`\`python
from collections import deque
from typing import Optional


Graph = dict[str, list[str]]


def build_undirected_graph(edges: list[tuple[str, str]]) -> Graph:
    """Builds an adjacency list in O(V + E) space."""
    graph: Graph = {}
    for u, v in edges:
        graph.setdefault(u, []).append(v)
        graph.setdefault(v, []).append(u)
    return graph


def bfs_shortest_path(graph: Graph, start: str, target: str) -> Optional[list[str]]:
    """Returns a shortest unweighted path from start to target, or None."""
    if start not in graph or target not in graph:
        return None
    if start == target:
        return [start]

    visited: set[str] = {start}
    parent: dict[str, Optional[str]] = {start: None}
    queue: deque[str] = deque([start])

    while queue:
        curr = queue.popleft()
        for neighbor in graph.get(curr, []):
            if neighbor in visited:
                continue
            visited.add(neighbor)      # Mark visited on enqueue!
            parent[neighbor] = curr
            if neighbor == target:
                path: list[str] = []
                step: Optional[str] = target
                while step is not None:
                    path.append(step)
                    step = parent[step]
                path.reverse()
                return path
            queue.append(neighbor)
    return None


def count_connected_components(graph: Graph) -> int:
    """Counts disconnected clusters using DFS: O(V + E) time."""
    visited: set[str] = set()
    components = 0

    def dfs(node: str) -> None:
        stack = [node]
        visited.add(node)
        while stack:
            curr = stack.pop()
            for neighbor in graph.get(curr, []):
                if neighbor not in visited:
                    visited.add(neighbor)
                    stack.append(neighbor)

    for node in graph:
        if node not in visited:
            components += 1
            dfs(node)
    return components
\`\`\`

## Dry Run
Tracing \`bfs_shortest_path(graph, "A", "E")\` with \`A: [B, C], B: [A, D], C: [A, E], D: [B, E], E: [C, D]\`:
| Step | Popped \`curr\` | Newly enqueued | \`visited\` | Queue after |
| --- | --- | --- | --- | --- |
| Start | — | \`A\` | \`{A}\` | \`[A]\` |
| 1 | \`A\` | \`B, C\` | \`{A, B, C}\` | \`[B, C]\` |
| 2 | \`B\` | \`D\` | \`{A, B, C, D}\` | \`[C, D]\` |
| 3 | \`C\` | \`E\` (target!) | \`{A, B, C, D, E}\` | Reconstruct \`A → C → E\` |

Returns **\`["A", "C", "E"]\`** (length 2 edges).

## Complexity Analysis
- **Adjacency list storage:** **O(V + E)** space.
- **BFS / DFS traversal:** **O(V + E)** time, **O(V)** space for \`visited\` and queue/stack.

## Common Mistakes
- **Marking \`visited\` only when popping from the BFS queue:** Causes duplicate entries and can explode memory on dense graphs.
- **Forgetting disconnected nodes:** Looping DFS from a single start node misses isolated components.
- **Using BFS for weighted shortest paths:** A 3-edge path with weight 1+1+1=3 beats a 1-edge path with weight 100!
- **Assuming undirected input edges are symmetric:** Explicitly add both \`u → v\` and \`v → u\` when building undirected adjacency lists.

## Practice
1. **[Beginner]** Build the adjacency list for edges \`[(1, 2), (2, 3), (3, 1), (4, 5)]\`. How many connected components does it have?
2. **[Beginner]** Why does BFS guarantee the shortest path in an unweighted graph, whereas DFS does not?
3. **[Intermediate]** Solve **Number of Islands** on a 2D grid of \`"1"\` (land) and \`"0"\` (water) using BFS or DFS.
4. **[Intermediate]** Check whether an undirected graph is **bipartite** (2-colorable) using BFS.
5. **[Challenge]** Implement **multi-source BFS** to find the shortest distance from every cell in a grid to the nearest \`0\` in **O(rows × cols)** time.

## Key Takeaways
- Adjacency lists represent sparse graphs efficiently in **O(V + E)** space.
- Always track \`visited\` **on enqueue/push** to handle cycles safely.
- **BFS** finds shortest paths in unweighted graphs; **DFS** excels at exhaustive exploration and component analysis.`,
  },
  {
    modulePosition: 3,
    lessonPosition: 2,
    description:
      "Order dependent tasks cleanly using Kahn's algorithm on Directed Acyclic Graphs (DAGs) and detect circular dependencies reliably.",
    content: `# Topological Sorting & Dependency Resolution

## Introduction
Think about enrolling in university courses, compiling software packages, or running build scripts: you *cannot* take Algorithms before completing Intro Programming, and you *cannot* bundle an app before compiling its modules. **Topological sorting** produces a valid linear execution order where every prerequisite comes *before* what depends on it — and tells you immediately if a **circular dependency** makes ordering impossible.

## Detailed Explanation
### Step 1: Directed Acyclic Graphs (DAGs)
A **topological order** exists **if and only if** the directed graph is a **DAG** (no directed cycles).
- Edge \`u → v\` means **"\`u\` must happen before \`v\`"**.
- If \`A → B → C → A\`, no task can ever start first — there is a **cycle**.

### Step 2: Kahn's Algorithm (In-Degree BFS)
The **in-degree** of a vertex is how many incoming prerequisite edges point into it:
1. Compute \`in_degree[v]\` for every node.
2. Enqueue all nodes with **\`in_degree == 0\`** (they have zero unmet prerequisites and can start immediately!).
3. While the queue is non-empty:
   - Pop \`u\` and append it to \`order\`.
   - For each outgoing neighbor \`v\` of \`u\`: decrement \`in_degree[v]\` (one prerequisite is now complete!).
   - If \`in_degree[v] == 0\`, enqueue \`v\`.
4. **Cycle detection:** If \`len(order) == num_nodes\`, \`order\` is valid! If \`len(order) < num_nodes\`, some nodes were stuck waiting forever → **the graph contains a cycle**!

## Important Concepts
- **Non-uniqueness:** A DAG can have **multiple valid** topological orders (e.g., independent tasks can appear in either order).
- **Deterministic tie-breaking:** Replace the FIFO queue in Kahn's algorithm with a **min-heap** (\`heapq\`) to produce the lexicographically smallest valid order!
- **Edge direction discipline:** Mixing up \`prereq → course\` vs. \`course → prereq\` silently reverses the entire output. Always write the meaning of \`u → v\` in a comment.

## Examples
### Example: Course Prerequisites
Prerequisites: \`(CS101 → CS201)\`, \`(MATH101 → CS201)\`, \`(CS201 → CS301)\`:
- Initially \`in_degree = {CS101: 0, MATH101: 0, CS201: 2, CS301: 1}\`.
- Ready queue: \`[CS101, MATH101]\`.
- Take \`CS101\` → \`CS201\` drops to \`1\`.
- Take \`MATH101\` → \`CS201\` drops to \`0\` → enqueue \`CS201\`.
- Take \`CS201\` → \`CS301\` drops to \`0\` → enqueue \`CS301\`.
- Take \`CS301\`.
Valid order: **\`[CS101, MATH101, CS201, CS301]\`**.

## Code Implementation (Python)
\`\`\`python
from collections import deque
from typing import Optional


def topological_sort_kahn(
    nodes: list[str],
    edges: list[tuple[str, str]],
) -> Optional[list[str]]:
    """
    Returns a valid topological order for directed edges (u -> v means u before v),
    or None if the graph contains a cycle.
    """
    adj: dict[str, list[str]] = {node: [] for node in nodes}
    in_degree: dict[str, int] = {node: 0 for node in nodes}

    for prereq, dependent in edges:
        if prereq not in adj or dependent not in adj:
            raise ValueError(f"Unknown node in edge ({prereq}, {dependent})")
        adj[prereq].append(dependent)
        in_degree[dependent] += 1

    queue: deque[str] = deque(node for node in nodes if in_degree[node] == 0)
    order: list[str] = []

    while queue:
        curr = queue.popleft()
        order.append(curr)
        for neighbor in adj[curr]:
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)

    if len(order) != len(nodes):
        return None  # Cycle detected: not all nodes could be scheduled
    return order


def topological_sort_dfs(
    nodes: list[str],
    edges: list[tuple[str, str]],
) -> Optional[list[str]]:
    """Alternative 3-color DFS approach (0=unvisited, 1=visiting, 2=done)."""
    adj: dict[str, list[str]] = {node: [] for node in nodes}
    for u, v in edges:
        adj[u].append(v)

    state: dict[str, int] = {node: 0 for node in nodes}
    postorder: list[str] = []

    def has_cycle(node: str) -> bool:
        state[node] = 1  # Currently on recursion stack
        for nxt in adj[node]:
            if state[nxt] == 1:
                return True  # Back edge = cycle!
            if state[nxt] == 0 and has_cycle(nxt):
                return True
        state[node] = 2      # Fully processed
        postorder.append(node)
        return False

    for node in nodes:
        if state[node] == 0 and has_cycle(node):
            return None

    postorder.reverse()
    return postorder
\`\`\`

## Dry Run
Tracing \`topological_sort_kahn(["A", "B", "C"], [("A", "B"), ("B", "C"), ("C", "A")])\`:
- \`in_degree = {A: 1, B: 1, C: 1}\`.
- Ready queue: \`[]\` (empty!).
- \`order = []\`.
- \`len(order) = 0 != 3\` → immediately returns **\`None\`** (cycle detected!).

## Complexity Analysis
- **Kahn's algorithm:** **O(V + E)** time, **O(V + E)** space.
- **3-color DFS:** **O(V + E)** time, **O(V + E)** space (plus recursion depth **O(V)**).

## Common Mistakes
- **Reversing edge direction:** Adding \`(dependent → prereq)\` makes final courses come first!
- **Forgetting isolated nodes:** Nodes with zero edges must still appear in \`nodes\` and \`in_degree\`.
- **Using a 2-state \`visited\` set in directed cycle detection:** Visiting a finished node via another path is NOT a cycle (it's a diamond DAG like \`A → B, A → C, B → D, C → D\`). You need **3 states** (unvisited / on-stack / done) in DFS.
- **Returning \`order\` without checking \`len(order) == len(nodes)\`:** Silently returns a partial schedule when a cycle exists.

## Practice
1. **[Beginner]** Find **two different** valid topological orders for \`A → C, B → C, C → D\`.
2. **[Beginner]** Why is a topological sort impossible if a graph contains a cycle?
3. **[Intermediate]** Given a list of \`num_courses\` and \`prerequisites\`, return \`True\` if you can finish all courses (Course Schedule I).
4. **[Intermediate]** Modify Kahn's algorithm to output the **lexicographically smallest** valid order using \`heapq\`.
5. **[Challenge]** Compute the **minimum total time** to finish all tasks when independent tasks can run in parallel and each task has a duration (longest path in a DAG!).

## Key Takeaways
- Topological sorting orders tasks on a **DAG** so every prerequisite precedes its dependents.
- **Kahn's algorithm** runs in **O(V + E)** and detects cycles naturally via \`len(order) < len(nodes)\`.
- In DFS cycle detection on directed graphs, always distinguish **"currently visiting"** from **"completely done"** (3 colors).`,
  },
  {
    modulePosition: 3,
    lessonPosition: 3,
    description:
      "Transform exponential recursion into fast Dynamic Programming using top-down memoization, bottom-up tabulation, and space optimization.",
    content: `# From Recursion to Memoization and Tabulation

## Introduction
Dynamic Programming (DP) has a scary reputation, yet the core idea is remarkably humble: **never solve the exact same subproblem twice.** Whenever a recursive solution explodes because it keeps recomputing identical smaller inputs, caching those results turns **O(2ⁿ)** disasters into clean **O(n)** or **O(n·W)** solutions.

## Detailed Explanation
### Step 1: The Two Signals of DP
A problem fits Dynamic Programming when it has:
1. **Optimal substructure:** The optimal answer for a big problem is built from optimal answers to smaller subproblems.
2. **Overlapping subproblems:** Plain recursion recomputes the *same* subproblems over and over (like \`fib(3)\` inside \`fib(5)\`).

### Step 2: A Repeatable 4-Step Recipe
1. **Define the state:** What does \`dp[i]\` (or \`dp[i][j]\`) mean in plain English?
2. **Write the recurrence:** How does \`dp[i]\` depend on smaller states?
3. **Set base cases:** What are the simplest inputs you know directly?
4. **Choose computation order:**
   - **Top-down (Memoization):** Keep the natural recursion and cache answers in a dictionary or \`@lru_cache\`.
   - **Bottom-up (Tabulation):** Fill a \`dp\` array iteratively from base cases upward — avoids recursion stack overhead!
   - **Space optimization:** If \`dp[i]\` only looks at the previous 1–2 rows/values, keep just those variables!

## Important Concepts
- **Memoization vs. Tabulation:** Both share the same asymptotic time complexity (\`states × transitions per state\`). Memoization computes only *reachable* states; tabulation avoids call-stack overhead and often unlocks O(1) or O(W) space optimization.
- **Impossibility sentinel:** In minimization problems (like Coin Change), initialize \`dp\` entries to \`float("inf")\` and check whether the final entry is still infinity.

## Examples
### Example: Coin Change (Minimum Coins)
Given coins \`[1, 3, 4]\` and \`amount = 6\`:
- A **greedy** approach picks \`4 + 1 + 1 = 3\` coins — **WRONG!**
- **DP** tries every coin \`c\`: \`dp[a] = min(dp[a], 1 + dp[a - c])\`, discovering \`3 + 3 = 2\` coins — **optimal!**

## Code Implementation (Python)
\`\`\`python
from functools import lru_cache


def fib_memo(n: int) -> int:
    """Top-down memoized Fibonacci: O(n) time, O(n) space."""
    if n < 0:
        raise ValueError("n must be non-negative")

    @lru_cache(maxsize=None)
    def solve(k: int) -> int:
        if k <= 1:
            return k
        return solve(k - 1) + solve(k - 2)

    return solve(n)


def fib_tab(n: int) -> int:
    """Bottom-up space-optimized Fibonacci: O(n) time, O(1) space."""
    if n < 0:
        raise ValueError("n must be non-negative")
    if n <= 1:
        return n
    prev2, prev1 = 0, 1
    for _ in range(2, n + 1):
        prev2, prev1 = prev1, prev1 + prev2
    return prev1


def coin_change_min(coins: list[int], amount: int) -> int:
    """Returns minimum coins to make \`amount\`, or -1 if impossible."""
    if amount < 0:
        return -1
    if amount == 0:
        return 0

    inf = amount + 1  # Strictly larger than any valid coin count
    dp = [inf] * (amount + 1)
    dp[0] = 0

    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                dp[a] = min(dp[a], 1 + dp[a - coin])

    return dp[amount] if dp[amount] != inf else -1


def house_robber(nums: list[int]) -> int:
    """Max sum of non-adjacent elements: O(n) time, O(1) space."""
    prev2 = 0  # Best total up to i - 2
    prev1 = 0  # Best total up to i - 1
    for value in nums:
        take = prev2 + value
        skip = prev1
        prev2, prev1 = prev1, max(take, skip)
    return prev1
\`\`\`

## Dry Run
Tracing \`coin_change_min([1, 3, 4], amount=6)\` (\`inf = 7\`):
| \`a\` | Choices \`1 + dp[a - c]\` | \`dp[a]\` |
| --- | --- | --- |
| 0 | Base case | \`0\` |
| 1 | \`c=1 → 1 + dp[0] = 1\` | \`1\` |
| 2 | \`c=1 → 1 + dp[1] = 2\` | \`2\` |
| 3 | \`c=1 → 3\`, \`c=3 → 1\` | \`1\` |
| 4 | \`c=1 → 2\`, \`c=3 → 2\`, \`c=4 → 1\` | \`1\` |
| 5 | \`c=1 → 2\`, \`c=3 → 3\`, \`c=4 → 2\` | \`2\` |
| 6 | \`c=1 → 3\`, \`c=3 → 2\`, \`c=4 → 3\` | **\`2\`** |

Returns **\`2\`** (using coins \`3 + 3\`).

## Complexity Analysis
- **Naive Fibonacci recursion:** **O(2ⁿ)** time, **O(n)** stack space.
- **\`fib_memo\`:** **O(n)** time, **O(n)** cache + stack space.
- **\`fib_tab\`:** **O(n)** time, **O(1)** space.
- **\`coin_change_min\`:** **O(amount × len(coins))** time, **O(amount)** space.
- **\`house_robber\`:** **O(n)** time, **O(1)** space.

## Common Mistakes
- **Assuming greedy always works:** Coin Change with \`[1, 3, 4]\` proves greedy fails when local choices block globally better combinations.
- **Forgetting to define \`dp[i]\` clearly before coding:** Ambiguous states lead to off-by-one bugs.
- **Incorrect base case or \`amount == 0\` handling:** Returning \`-1\` instead of \`0\` coins when \`amount == 0\`.
- **Mutating a shared mutable list inside memoization:** Memoize immutable values (ints, tuples, bools).

## Practice
1. **[Beginner]** Draw the recursion tree for naive \`fib(5)\` and circle every repeated subproblem call.
2. **[Beginner]** Solve **Climbing Stairs** (1 or 2 steps at a time) using both memoization and O(1) space tabulation.
3. **[Intermediate]** Solve **Minimum Cost Climbing Stairs** where each step \`i\` has cost \`cost[i]\`.
4. **[Intermediate]** Compute the length of the **Longest Increasing Subsequence (LIS)** in **O(n²)** using DP.
5. **[Challenge]** Implement **0/1 Knapsack** with capacity \`W\` using a **1D rolling array** of size \`W + 1\` (explain why iterating capacity *backwards* prevents reusing an item twice!).

## Key Takeaways
- DP = recursion + remembering past answers (or filling a table bottom-up).
- Always nail down **state definition**, **recurrence**, and **base cases** on paper first.
- Check whether you can shrink memory by keeping only the previous few states.`,
  },
  {
    modulePosition: 3,
    lessonPosition: 4,
    description:
      "Synthesize everything across Modules 1–3 by matching real problem constraints to the right data structures and algorithmic patterns.",
    content: `# Capstone Problem-Solving Assessment

## Introduction
In real engineering and interviews, nobody puts a banner above a problem saying *"Use a Heap"* or *"Use Kahn's Algorithm."* Your most valuable skill is **pattern recognition**: reading constraints, identifying invariants, choosing the right tool, verifying edge cases, and explaining trade-offs clearly.

Work through these five capstone problems covering every module of this course before checking the reference solutions below.

## Detailed Explanation
Use this calm 5-step problem-solving checklist on every unseen problem:
1. **Restate inputs, outputs, and edge cases** (empty input, single item, duplicates, negative values, cycles).
2. **Read constraints for complexity hints:**
   - \`n <= 20\` → backtracking / O(2ⁿ) may fit.
   - \`n <= 2,000\` → O(n²) DP or nested loops.
   - \`n <= 100,000\` → aim for **O(n)** or **O(n log n)**.
   - \`n <= 10⁹\` → aim for **O(log n)** or **O(1)** math.
3. **Spot the signal** (monotonic → binary search; top-K → heap; shortest unweighted path → BFS; prerequisites → topo sort; overlapping choices → DP).
4. **Trace a tiny hand example** before typing code.
5. **State time, space, and edge cases clearly.**

## Important Concepts
Master pattern map across Modules 1–3:
- **Fast lookup / duplicates** → Hash Set / Hash Map (**O(1)** avg).
- **Ordered window / nesting** → Two Pointers / Stack / Queue.
- **Monotonic search boundary** → Binary Search (**O(log n)**).
- **Dynamic min/max / Top-K** → Binary Heap (**O(log n)**).
- **Hierarchy / sorted dynamic keys** → Binary Tree / BST.
- **Unweighted shortest path** → BFS (**O(V + E)**).
- **Dependency order / cycle check** → Kahn's Topological Sort (**O(V + E)**).
- **Optimization over repeated subproblems** → Dynamic Programming.

## Examples
### Capstone Problems
1. **Valid Parentheses & Nesting (Module 1):** Verify nested \`()[]{}\` strings in O(n).
2. **Shipping Capacity Within D Days (Module 2):** Given package weights in order and \`days\`, find the minimum ship capacity needed to ship everything within \`days\`.
3. **K Most Frequent Topics (Module 2):** Given a list of topic strings and \`k\`, return the \`k\` most frequent topics in **O(n log k)**.
4. **Task Dependency Order (Module 3):** Given \`n\` tasks and prerequisite pairs, return a valid execution order or \`None\` if circular.
5. **Maximum Non-Adjacent Score (Module 3):** Pick a subset of items with no two adjacent to maximize total score in O(n) time / O(1) space.

## Code Implementation (Python)
\`\`\`python
from collections import Counter, deque
import heapq
from typing import Optional


def min_ship_capacity(weights: list[int], days: int) -> Optional[int]:
    """Capstone 2 — Binary search on answer space: O(n log(sum(weights)))."""
    if not weights:
        return 0
    if days <= 0:
        return None

    def can_ship(capacity: int) -> bool:
        used_days = 1
        current_load = 0
        for w in weights:
            if current_load + w > capacity:
                used_days += 1
                current_load = w
                if used_days > days:
                    return False
            else:
                current_load += w
        return True

    low, high = max(weights), sum(weights)
    while low < high:
        mid = low + (high - low) // 2
        if can_ship(mid):
            high = mid
        else:
            low = mid + 1
    return low


def k_most_frequent(items: list[str], k: int) -> list[str]:
    """Capstone 3 — Counter + size-k min-heap: O(n log k)."""
    if k <= 0 or not items:
        return []
    freq = Counter(items)
    heap: list[tuple[int, str]] = []
    for item, count in freq.items():
        if len(heap) < k:
            heapq.heappush(heap, (count, item))
        elif count > heap[0][0]:
            heapq.heapreplace(heap, (count, item))
    heap.sort(reverse=True)
    return [item for _, item in heap]


def schedule_tasks(tasks: list[str], deps: list[tuple[str, str]]) -> Optional[list[str]]:
    """Capstone 4 — Kahn's algorithm: O(V + E)."""
    adj: dict[str, list[str]] = {t: [] for t in tasks}
    in_deg: dict[str, int] = {t: 0 for t in tasks}
    for before, after in deps:
        adj[before].append(after)
        in_deg[after] += 1

    queue: deque[str] = deque(t for t in tasks if in_deg[t] == 0)
    result: list[str] = []
    while queue:
        curr = queue.popleft()
        result.append(curr)
        for nxt in adj[curr]:
            in_deg[nxt] -= 1
            if in_deg[nxt] == 0:
                queue.append(nxt)
    return result if len(result) == len(tasks) else None
\`\`\`

## Dry Run
Tracing \`min_ship_capacity([1, 2, 3, 4, 5], days=2)\` (\`low = 5, high = 15\`):
| Step | \`low\` | \`high\` | \`mid\` | Days needed | Feasible (\`<= 2\`)? | Next bounds |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 5 | 15 | 10 | Day 1: \`1+2+3+4=10\`, Day 2: \`5\` → **2** | Yes | \`high = 10\` |
| 2 | 5 | 10 | 7 | Day 1: \`1+2+3=6\`, Day 2: \`4\`, Day 3: \`5\` → **3** | No | \`low = 8\` |
| 3 | 8 | 10 | 9 | Day 1: \`1+2+3=6\`, Day 2: \`4+5=9\` → **2** | Yes | \`high = 9\` |
| 4 | 8 | 9 | 8 | Day 1: \`1+2+3=6\`, Day 2: \`4\`, Day 3: \`5\` → **3** | No | \`low = 9\` |

Terminates at \`low == high == 9\`!

## Complexity Analysis
- **\`min_ship_capacity\`:** **O(n log(sum(weights)))** time, **O(1)** extra space.
- **\`k_most_frequent\`:** **O(n + m log k)** time (where \`m\` = unique items), **O(m)** space.
- **\`schedule_tasks\`:** **O(V + E)** time, **O(V + E)** space.

## Common Mistakes
- **Setting \`low = 1\` instead of \`max(weights)\` in \`min_ship_capacity\`:** A ship smaller than the heaviest single package can never carry it!
- **Sorting all \`m\` items when asked for top \`k\`:** Works in O(m log m), misses the cleaner O(m log k) heap optimization when \`k\` is small.
- **Jumping into coding before verifying invariants:** Spend two minutes tracing a tiny case and stating your invariant first.

## Practice
1. **[Beginner]** For each of these inputs, name the best primary structure: (a) undo history, (b) autocomplete top-5 suggestions, (c) shortest hop count in a metro map.
2. **[Intermediate]** Combine a **hash map** and a **doubly linked list** to sketch the design of an **O(1) LRU Cache**.
3. **[Intermediate]** Explain why **\`min_ship_capacity\`** would *fail* if packages could be split across multiple days vs. kept intact.
4. **[Challenge]** Design a course prerequisite planner that outputs **which semester** each course can be taken in (minimum number of parallel semesters), returning \`-1\` if a cycle exists.

## Key Takeaways
- Great problem solving is **constraint reading + invariant clarity + pattern selection**.
- Combine structures when one alone isn't enough (e.g., Counter + Heap, Queue + Parent Map, Hash Map + Linked List).
- Practice explaining *why* your solution works in plain language — if you can explain it simply, you truly understand it.`,
  },
];
