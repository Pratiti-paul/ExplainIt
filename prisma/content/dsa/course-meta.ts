export const DSA_COURSE_SLUG = "data-structures-and-algorithms";

export const ORIGINAL_SEED_METADATA = {
  shortDescription:
    "Build lasting problem-solving intuition across trees, graphs, dynamic programming, and complexity analysis.",
  description:
    "Designed for learners who want more than memorized templates, this structured course develops the mental models behind efficient software. Every module pairs visual walkthroughs with carefully reasoned proofs, edge-case analysis, and practical coding exercises.",
  moduleDescriptions: {
    1: "Measure algorithmic growth and master contiguous and linked memory models.",
    2: "Use ordering invariants to narrow search spaces and structure hierarchical data.",
    3: "Model networked problems and eliminate redundant subproblem computation.",
  } as Record<number, string>,
};

export const DSA_COURSE_CONTENT = {
  title: "Data Structures and Algorithms",
  shortDescription:
    "Master complexity analysis, linear and hierarchical data structures, sorting, graphs, and dynamic programming through first-principles Python implementations and step-by-step dry runs.",
  description: [
    "Data Structures and Algorithms (DSA) is the foundation of writing software that stays fast, predictable, and easy to reason about as data grows. Instead of asking you to memorize code templates, this course teaches you *why* each structure exists, which invariant keeps it correct, and how to compare trade-offs calmly before writing a single line of code.",
    "",
    "### What You Will Learn",
    "- How to analyze runtime and memory growth using Big-O and Big-Theta notation — and spot hidden performance bottlenecks before they happen.",
    "- How arrays, dynamic lists, linked lists, stacks, and queues organize memory and why insertion, deletion, and lookup costs differ.",
    "- How ordering invariants power binary search (including on answer spaces), Merge Sort, Quick Sort, Binary Search Trees, and binary heaps.",
    "- How to model real-world networks and dependencies with graphs, traverse them with BFS/DFS, and resolve execution order with topological sort.",
    "- How to turn exponential recursive solutions into efficient dynamic programming using memoization and bottom-up tabulation.",
    "",
    "### Who This Course Is For",
    "- Computer science students building a strong, intuitive foundation alongside coursework.",
    "- Self-taught developers and Python programmers moving beyond basic syntax into algorithmic problem solving.",
    "- Engineers preparing for technical interviews who want genuine understanding instead of brittle memorization.",
    "",
    "### Prerequisites",
    "- Comfort reading and writing basic Python (variables, loops, conditionals, functions, lists, dictionaries, and simple recursion).",
    "- High-school algebra (basic familiarity with exponents, logarithms, and simple sums helps, though every formula is explained in plain language).",
    "",
    "### Expected Learning Outcomes",
    "By the end of all three modules and 12 lessons, you will be able to select an appropriate data structure for a problem, implement core algorithms cleanly in Python with edge cases handled, trace execution state on paper, and justify both time and space complexity clearly.",
    "",
    "### Skills You Will Acquire",
    "- Asymptotic analysis and amortized cost reasoning",
    "- Memory-layout intuition (contiguous vs. pointer-based structures)",
    "- Invariant-driven binary search and divide-and-conquer sorting",
    "- Tree, heap, and graph modeling and traversal",
    "- Dynamic programming state design and optimization",
    "- Systematic dry-running, debugging, and edge-case testing",
  ].join("\n"),
  category: "Programming",
  difficulty: "INTERMEDIATE" as const,
  estimatedDuration: "18 hours",
};

export const DSA_MODULE_DESCRIPTIONS: Record<number, string> = {
  1: [
    "Build the analytical foundation for the entire course: measuring how algorithms scale with Big-O and Big-Theta notation, then comparing contiguous memory (arrays and dynamic resizing) against pointer-based structures (linked lists, stacks, and queues).",
    "",
    "What you will learn in Module 1:",
    "- How to read loops and recursion to estimate time and space growth accurately.",
    "- Why dynamic arrays append in O(1) amortized time despite occasional O(n) resizes.",
    "- How to implement singly linked lists, stacks, and queues cleanly and choose between them based on workload.",
    "- How to verify your reasoning with a structured trade-off quiz.",
  ].join("\n"),
  2: [
    "Discover how ordering invariants unlock logarithmic search and reliable sorting, then step beyond flat sequences into hierarchical structures — Binary Trees, Binary Search Trees, and Binary Heaps.",
    "",
    "What you will learn in Module 2:",
    "- How to apply binary search not only to sorted arrays, but also to monotonic answer spaces.",
    "- How Merge Sort and Quick Sort divide and conquer, when each shines, and what stability means.",
    "- How to traverse binary trees recursively and iteratively and preserve BST ordering invariants.",
    "- How to build a priority queue backed by a binary heap for O(log n) scheduling.",
  ].join("\n"),
  3: [
    "Move from trees to general networks and overlapping subproblems. You will model relationships with graphs, compute shortest paths and valid dependency orders, and systematically transform brute-force recursion into fast dynamic programming.",
    "",
    "What you will learn in Module 3:",
    "- How to represent graphs with adjacency lists and run BFS and DFS cleanly without infinite loops.",
    "- How Kahn's algorithm and DFS detect cycles and produce topological orderings on DAGs.",
    "- How to identify overlapping subproblems and derive both top-down memoization and bottom-up tabulation.",
    "- How to combine concepts across unseen problems in the capstone problem-solving assessment.",
  ].join("\n"),
};
