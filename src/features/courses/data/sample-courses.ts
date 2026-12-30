import type {
  CourseCategoryFilter,
  SampleCourse,
} from "../types.ts";

export const COURSE_CATEGORIES: readonly CourseCategoryFilter[] = [
  "All",
  "Programming",
  "Web Development",
  "Artificial Intelligence",
  "Data Science",
  "Mathematics",
  "Other",
] as const;

/**
 * Illustrative sample courses for foundational UI development only.
 * Not connected to Neon PostgreSQL or Prisma.
 */
export const SAMPLE_COURSES: readonly SampleCourse[] = [
  {
    id: "course-dsa",
    slug: "data-structures-and-algorithms",
    title: "Data Structures and Algorithms",
    shortDescription:
      "Build lasting problem-solving intuition across trees, graphs, dynamic programming, and complexity analysis.",
    overview:
      "Designed for learners who want more than memorized templates, this structured course develops the mental models behind efficient software. Every module pairs visual walkthroughs with carefully reasoned proofs, edge-case analysis, and practical coding exercises.",
    category: "Programming",
    difficulty: "Intermediate",
    instructor: {
      name: "Dr. Meera Kulkarni",
      role: "Algorithms Educator & Systems Researcher",
      bio: "Former university lecturer focused on making foundational computer science approachable through clear visual invariants.",
    },
    lessonCount: 12,
    durationLabel: "18 hours",
    coverTone: "burgundy",
    coverCode: "CS-201",
    featured: true,
    tags: ["Algorithms", "Big-O", "Graphs", "Dynamic Programming"],
    learningOutcomes: [
      "Analyze time and space complexity rigorously using Big-O notation.",
      "Choose between arrays, hash maps, trees, heaps, and graphs based on workload constraints.",
      "Recognize recurring algorithmic patterns including sliding window, two pointers, and binary search.",
      "Break complex recursive problems into clean dynamic programming solutions.",
    ],
    modules: [
      {
        id: "dsa-m1",
        title: "Module 1: Complexity & Core Linear Structures",
        summary: "Measure algorithmic growth and master contiguous and linked memory models.",
        lessons: [
          { id: "dsa-l1", title: "Big-O, Big-Theta, and Practical Growth Rates", durationMinutes: 35, type: "reading" },
          { id: "dsa-l2", title: "Arrays, Dynamic Resizing, and Amortized Cost", durationMinutes: 40, type: "exercise" },
          { id: "dsa-l3", title: "Linked Lists, Stacks, and Queues in Practice", durationMinutes: 45, type: "exercise" },
          { id: "dsa-l4", title: "Complexity Check & Trade-Off Quiz", durationMinutes: 20, type: "quiz" },
        ],
      },
      {
        id: "dsa-m2",
        title: "Module 2: Search, Sorting & Hierarchical Data",
        summary: "Use ordering invariants to narrow search spaces and structure hierarchical data.",
        lessons: [
          { id: "dsa-l5", title: "Binary Search Beyond Sorted Arrays", durationMinutes: 45, type: "exercise" },
          { id: "dsa-l6", title: "Merge Sort, Quick Sort, and Stability", durationMinutes: 50, type: "reading" },
          { id: "dsa-l7", title: "Binary Trees, Traversals, and BST Invariants", durationMinutes: 55, type: "exercise" },
          { id: "dsa-l8", title: "Priority Queues and Binary Heaps", durationMinutes: 40, type: "project" },
        ],
      },
      {
        id: "dsa-m3",
        title: "Module 3: Graphs & Dynamic Programming",
        summary: "Model networked problems and eliminate redundant subproblem computation.",
        lessons: [
          { id: "dsa-l9", title: "BFS, DFS, and Shortest Path Foundations", durationMinutes: 50, type: "exercise" },
          { id: "dsa-l10", title: "Topological Sorting & Dependency Resolution", durationMinutes: 40, type: "reading" },
          { id: "dsa-l11", title: "From Recursion to Memoization and Tabulation", durationMinutes: 60, type: "exercise" },
          { id: "dsa-l12", title: "Capstone Problem-Solving Assessment", durationMinutes: 45, type: "quiz" },
        ],
      },
    ],
  },
  {
    id: "course-python",
    slug: "python-fundamentals",
    title: "Python Fundamentals",
    shortDescription:
      "Learn Python cleanly from first principles: data types, control flow, functions, and idiomatic problem-solving.",
    overview:
      "Start writing clear, readable Python without guesswork. This beginner-friendly sequence focuses on understanding how Python executes code, structuring reusable functions, handling files and errors safely, and building confidence through small projects.",
    category: "Programming",
    difficulty: "Beginner",
    instructor: {
      name: "Arjun Nair",
      role: "Software Engineer & Python Mentor",
      bio: "Has guided thousands of beginners from their first script to clean, maintainable backend tooling.",
    },
    lessonCount: 9,
    durationLabel: "12 hours",
    coverTone: "wine",
    coverCode: "PY-101",
    tags: ["Python", "Beginner", "Functions", "Problem Solving"],
    learningOutcomes: [
      "Write expressive Python using lists, tuples, dictionaries, and sets.",
      "Design clean functions with clear parameters, return values, and docstrings.",
      "Handle exceptions and file I/O gracefully without silent bugs.",
      "Debug programs systematically using trace tables and assertions.",
    ],
    modules: [
      {
        id: "py-m1",
        title: "Module 1: Language Foundations",
        summary: "Values, types, expressions, and structured control flow.",
        lessons: [
          { id: "py-l1", title: "Variables, Types, and Mental Models of Binding", durationMinutes: 30, type: "reading" },
          { id: "py-l2", title: "Conditionals, Loops, and Early Returns", durationMinutes: 40, type: "exercise" },
          { id: "py-l3", title: "Strings, Formatting, and Input Parsing", durationMinutes: 35, type: "exercise" },
        ],
      },
      {
        id: "py-m2",
        title: "Module 2: Collections & Modular Functions",
        summary: "Organize data and decompose tasks cleanly.",
        lessons: [
          { id: "py-l4", title: "Lists, Dictionaries, Sets, and Comprehensions", durationMinutes: 45, type: "exercise" },
          { id: "py-l5", title: "Writing Reusable Functions & Understanding Scope", durationMinutes: 40, type: "reading" },
          { id: "py-l6", title: "Practice Check: Refactoring Spaghetti Code", durationMinutes: 25, type: "quiz" },
        ],
      },
      {
        id: "py-m3",
        title: "Module 3: Files, Errors & Mini Project",
        summary: "Combine fundamentals into a practical CLI tool.",
        lessons: [
          { id: "py-l7", title: "Working with Files, CSV, and JSON", durationMinutes: 40, type: "exercise" },
          { id: "py-l8", title: "Exceptions and Defensive Programming", durationMinutes: 30, type: "reading" },
          { id: "py-l9", title: "Mini Project: Personal Study Log Analyzer", durationMinutes: 60, type: "project" },
        ],
      },
    ],
  },
  {
    id: "course-fullstack",
    slug: "full-stack-web-development",
    title: "Full Stack Web Development",
    shortDescription:
      "Design, build, and ship accessible modern web applications from semantic UI to relational APIs.",
    overview:
      "Follow the complete lifecycle of a modern web application. You will connect semantic HTML, responsive CSS systems, typed React interfaces, server-side API design, authentication concepts, and relational PostgreSQL modeling into cohesive full-stack features.",
    category: "Web Development",
    difficulty: "Intermediate",
    instructor: {
      name: "Claire Bennett",
      role: "Staff Frontend & Web Architect",
      bio: "Specializes in accessible design systems, web performance, and pragmatic full-stack engineering.",
    },
    lessonCount: 9,
    durationLabel: "24 hours",
    coverTone: "scholar",
    coverCode: "WEB-210",
    tags: ["React", "TypeScript", "APIs", "Accessibility"],
    learningOutcomes: [
      "Structure responsive, accessible layouts using semantic HTML and modern CSS.",
      "Build modular React components with predictable state and strict TypeScript.",
      "Design RESTful and server-action endpoints with server-side validation.",
      "Integrate authentication flows and relational queries safely.",
    ],
    modules: [
      {
        id: "web-m1",
        title: "Module 1: Interfaces & Design Systems",
        summary: "Build calm, responsive, keyboard-friendly user interfaces.",
        lessons: [
          { id: "web-l1", title: "Semantic HTML, Landmarks, and Accessibility", durationMinutes: 45, type: "reading" },
          { id: "web-l2", title: "Design Tokens, Spacing Scales, and Grid Layout", durationMinutes: 50, type: "exercise" },
          { id: "web-l3", title: "Component Composition in React & TypeScript", durationMinutes: 55, type: "exercise" },
        ],
      },
      {
        id: "web-m2",
        title: "Module 2: Server Logic & Data Modeling",
        summary: "Connect UI safely to validated APIs and PostgreSQL.",
        lessons: [
          { id: "web-l4", title: "HTTP Lifecycle, Routing, and Server Rendering", durationMinutes: 45, type: "reading" },
          { id: "web-l5", title: "Schema Validation & Safe Error Handling", durationMinutes: 40, type: "exercise" },
          { id: "web-l6", title: "Authentication Sessions & Authorization Checks", durationMinutes: 50, type: "reading" },
        ],
      },
      {
        id: "web-m3",
        title: "Module 3: Integration & Quality",
        summary: "Test, optimize, and prepare applications for learners.",
        lessons: [
          { id: "web-l7", title: "Performance Fundamentals & Core Web Vitals", durationMinutes: 40, type: "reading" },
          { id: "web-l8", title: "Writing Focused Unit & Integration Tests", durationMinutes: 45, type: "exercise" },
          { id: "web-l9", title: "Project: Collaborative Study Notes App", durationMinutes: 90, type: "project" },
        ],
      },
    ],
  },
  {
    id: "course-ml",
    slug: "introduction-to-machine-learning",
    title: "Introduction to Machine Learning",
    shortDescription:
      "Understand supervised learning, model evaluation, generalization, and neural network intuition from scratch.",
    overview:
      "Move past black-box library calls by building true mathematical and experimental intuition for machine learning. You will learn how models learn from data, why overfitting happens, how to pick meaningful metrics, and how modern neural networks extend linear models.",
    category: "Artificial Intelligence",
    difficulty: "Intermediate",
    instructor: {
      name: "Prof. Daniel Okafor",
      role: "Applied ML Researcher & Lecturer",
      bio: "Researches interpretable machine learning and teaches practical ML foundations to engineering cohorts.",
    },
    lessonCount: 9,
    durationLabel: "16 hours",
    coverTone: "rose",
    coverCode: "AI-205",
    tags: ["Machine Learning", "Regression", "Evaluation", "Neural Nets"],
    learningOutcomes: [
      "Frame real-world problems as regression, classification, or clustering tasks.",
      "Train, regularize, and interpret linear and tree-based models.",
      "Evaluate models honestly using cross-validation and precision/recall trade-offs.",
      "Explain gradient descent and backpropagation intuitively.",
    ],
    modules: [
      {
        id: "ml-m1",
        title: "Module 1: Learning From Data",
        summary: "Loss functions, optimization, and linear models.",
        lessons: [
          { id: "ml-l1", title: "What Makes a Problem Suitable for ML?", durationMinutes: 35, type: "reading" },
          { id: "ml-l2", title: "Linear Regression & Gradient Descent", durationMinutes: 55, type: "exercise" },
          { id: "ml-l3", title: "Logistic Regression & Classification Boundaries", durationMinutes: 45, type: "exercise" },
        ],
      },
      {
        id: "ml-m2",
        title: "Module 2: Generalization & Evaluation",
        summary: "Diagnose bias, variance, and metric pitfalls.",
        lessons: [
          { id: "ml-l4", title: "Train/Validation Splits & Data Leakage", durationMinutes: 40, type: "reading" },
          { id: "ml-l5", title: "Regularization: Ridge, Lasso, and Pruning", durationMinutes: 45, type: "exercise" },
          { id: "ml-l6", title: "Confusion Matrices, ROC-AUC, and Calibration", durationMinutes: 35, type: "quiz" },
        ],
      },
      {
        id: "ml-m3",
        title: "Module 3: Ensembles & Neural Foundations",
        summary: "From decision trees to layered representations.",
        lessons: [
          { id: "ml-l7", title: "Decision Trees, Random Forests, and Boosting", durationMinutes: 50, type: "reading" },
          { id: "ml-l8", title: "Perceptrons, Activations, and Backpropagation", durationMinutes: 55, type: "reading" },
          { id: "ml-l9", title: "Mini Project: Predicting Housing Prices Responsibly", durationMinutes: 75, type: "project" },
        ],
      },
    ],
  },
  {
    id: "course-dbms",
    slug: "database-management-systems",
    title: "Database Management Systems",
    shortDescription:
      "Master relational modeling, SQL querying, indexing internals, and transactions for reliable applications.",
    overview:
      "Strong data modeling makes every feature simpler and faster. This course explores relational design, normalization trade-offs, expressive SQL, B-tree indexing, query execution plans, and ACID transactions using realistic PostgreSQL scenarios.",
    category: "Data Science",
    difficulty: "Intermediate",
    instructor: {
      name: "Sana Rahman",
      role: "Data Infrastructure Engineer",
      bio: "Designs high-throughput PostgreSQL schemas and mentors engineers on query performance and reliability.",
    },
    lessonCount: 9,
    durationLabel: "14 hours",
    coverTone: "plum",
    coverCode: "DB-220",
    tags: ["SQL", "PostgreSQL", "Indexing", "Transactions"],
    learningOutcomes: [
      "Model entities, constraints, and relations cleanly in third normal form.",
      "Write readable SQL using joins, CTEs, aggregations, and window functions.",
      "Read query execution plans and design effective composite indexes.",
      "Reason about transaction isolation levels, locks, and race conditions.",
    ],
    modules: [
      {
        id: "db-m1",
        title: "Module 1: Relational Modeling & SQL",
        summary: "Turn messy domain requirements into clean schemas.",
        lessons: [
          { id: "db-l1", title: "Keys, Relationships, and Referential Integrity", durationMinutes: 40, type: "reading" },
          { id: "db-l2", title: "Normalization vs. Practical Denormalization", durationMinutes: 35, type: "reading" },
          { id: "db-l3", title: "Joins, Subqueries, CTEs, and Window Functions", durationMinutes: 55, type: "exercise" },
        ],
      },
      {
        id: "db-m2",
        title: "Module 2: Storage & Indexing",
        summary: "Understand why some queries finish in milliseconds.",
        lessons: [
          { id: "db-l4", title: "Pages, Heap Files, and B-Tree Index Internals", durationMinutes: 45, type: "reading" },
          { id: "db-l5", title: "Composite Indexes & Query Plans (EXPLAIN)", durationMinutes: 50, type: "exercise" },
          { id: "db-l6", title: "Indexing Trade-Offs Check", durationMinutes: 20, type: "quiz" },
        ],
      },
      {
        id: "db-m3",
        title: "Module 3: Concurrency & Reliability",
        summary: "Keep data consistent under concurrent writes.",
        lessons: [
          { id: "db-l7", title: "ACID Guarantees and Transaction Boundaries", durationMinutes: 40, type: "reading" },
          { id: "db-l8", title: "Isolation Levels, MVCC, and Deadlocks", durationMinutes: 50, type: "reading" },
          { id: "db-l9", title: "Case Study: Schema Design for a Learning Platform", durationMinutes: 65, type: "project" },
        ],
      },
    ],
  },
  {
    id: "course-math-cs",
    slug: "mathematics-for-computer-science",
    title: "Mathematics for Computer Science",
    shortDescription:
      "Develop fluency in discrete logic, proof techniques, probability, and linear algebra for CS and AI.",
    overview:
      "Mathematics powers every layer of computing, from algorithm correctness to machine learning. This calm, intuition-first course builds confidence with formal logic, induction, counting, probability distributions, and geometric linear algebra.",
    category: "Mathematics",
    difficulty: "Beginner",
    instructor: {
      name: "Dr. Hannah Sato",
      role: "Discrete Mathematics Educator",
      bio: "Focuses on visual proofs and connecting abstract theorems directly to code and real systems.",
    },
    lessonCount: 9,
    durationLabel: "15 hours",
    coverTone: "blush",
    coverCode: "MTH-104",
    tags: ["Logic", "Proofs", "Probability", "Linear Algebra"],
    learningOutcomes: [
      "Read and write clear direct, contrapositive, and inductive proofs.",
      "Apply sets, relations, and graph theory vocabulary confidently.",
      "Compute conditional probabilities and expectations without falling for fallacies.",
      "Visualize vectors, dot products, and matrix transformations geometrically.",
    ],
    modules: [
      {
        id: "mth-m1",
        title: "Module 1: Logic & Proof Techniques",
        summary: "Reason clearly about correctness and edge cases.",
        lessons: [
          { id: "mth-l1", title: "Propositional Logic, Truth Tables, and De Morgan's Laws", durationMinutes: 35, type: "reading" },
          { id: "mth-l2", title: "Quantifiers and Proof by Contradiction", durationMinutes: 40, type: "exercise" },
          { id: "mth-l3", title: "Mathematical Induction & Loop Invariants", durationMinutes: 50, type: "exercise" },
        ],
      },
      {
        id: "mth-m2",
        title: "Module 2: Counting & Discrete Probability",
        summary: "Quantify uncertainty and algorithmic behavior.",
        lessons: [
          { id: "mth-l4", title: "Permutations, Combinations, and Inclusion-Exclusion", durationMinutes: 40, type: "exercise" },
          { id: "mth-l5", title: "Conditional Probability and Bayes' Theorem", durationMinutes: 45, type: "reading" },
          { id: "mth-l6", title: "Probability Intuition Check", durationMinutes: 25, type: "quiz" },
        ],
      },
      {
        id: "mth-m3",
        title: "Module 3: Linear Algebra Essentials",
        summary: "Geometric intuition behind modern computing and ML.",
        lessons: [
          { id: "mth-l7", title: "Vectors, Norms, and Dot Products", durationMinutes: 40, type: "reading" },
          { id: "mth-l8", title: "Matrices as Linear Transformations", durationMinutes: 45, type: "exercise" },
          { id: "mth-l9", title: "Applied Mini Project: Cosine Similarity Explorer", durationMinutes: 60, type: "project" },
        ],
      },
    ],
  },
] as const;

export function countCourseLessons(course: SampleCourse): number {
  return course.modules.reduce((total, mod) => total + mod.lessons.length, 0);
}

export function findSampleCourseBySlug(slug: string): SampleCourse | null {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;
  return (
    SAMPLE_COURSES.find((course) => course.slug.toLowerCase() === normalized) ??
    null
  );
}

export function filterSampleCourses(
  courses: readonly SampleCourse[],
  options: {
    query?: string;
    category?: CourseCategoryFilter;
  },
): SampleCourse[] {
  const query = (options.query ?? "").trim().toLowerCase();
  const category = options.category ?? "All";

  return courses.filter((course) => {
    if (category !== "All" && course.category !== category) {
      return false;
    }

    if (!query) return true;

    const haystack = [
      course.title,
      course.shortDescription,
      course.category,
      course.difficulty,
      course.instructor.name,
      ...course.tags,
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });
}
