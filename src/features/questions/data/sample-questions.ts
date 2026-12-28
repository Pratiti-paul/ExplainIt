import type { QuestionItem, TrendingTopic } from "../types";

/**
 * Frontend-only sample dataset for Phase 4A (Ask & Answer Question Feed UI).
 * Replace with database queries in the backend phase.
 */
export const SAMPLE_QUESTIONS: readonly QuestionItem[] = [
  {
    id: "q-binary-search-bounds",
    title:
      "Why do lower_bound and upper_bound use different loop invariants in Binary Search?",
    preview:
      "I keep introducing off-by-one bugs when switching between inclusive and half-open intervals. How do you explain the exact invariant that keeps both versions bug-free?",
    category: "Data Structures & Algorithms",
    tags: ["Binary Search", "Arrays", "DSA"],
    author: { name: "Ananya Rao", username: "ananya_rao" },
    postedAtLabel: "45m ago",
    postedAtTimestamp: 10,
    upvotes: 34,
    answersCount: 5,
    status: "solved",
  },
  {
    id: "q-react-reconciliation-keys",
    title:
      "How does React decide whether to reuse or remount a component when list keys change?",
    preview:
      "When reordering items containing local input state, index keys cause subtle glitches. What actually happens inside React's reconciliation pass with stable IDs versus array indexes?",
    category: "Computer Science",
    tags: ["React", "Frontend", "Rendering"],
    author: { name: "Devon Brooks", username: "devon_b" },
    postedAtLabel: "2h ago",
    postedAtTimestamp: 9,
    upvotes: 48,
    answersCount: 7,
    status: "solved",
  },
  {
    id: "q-scaled-dot-product-attention",
    title:
      "Why do transformers divide the dot-product attention scores by sqrt(d_k)?",
    preview:
      "Intuitively, I know it stabilizes gradients before softmax, but can someone walk through the variance derivation for independent unit-variance query and key vectors?",
    category: "Artificial Intelligence",
    tags: ["Machine Learning", "Transformers", "Deep Learning"],
    author: { name: "Meera Nair", username: "meera_ml" },
    postedAtLabel: "3h ago",
    postedAtTimestamp: 8,
    upvotes: 62,
    answersCount: 9,
    status: "solved",
  },
  {
    id: "q-sql-composite-index-order",
    title:
      "In SQL, when does the column order of a composite B-tree index stop helping a WHERE clause?",
    preview:
      "Suppose I create an index on (department_id, created_at). Will a query filtering only on created_at use it, and how does PostgreSQL decide whether to fall back to a sequential scan?",
    category: "Databases",
    tags: ["SQL", "DBMS", "Indexing"],
    author: { name: "Kabir Sen", username: "kabir_db" },
    postedAtLabel: "5h ago",
    postedAtTimestamp: 7,
    upvotes: 29,
    answersCount: 0,
    status: "unanswered",
  },
  {
    id: "q-python-numpy-broadcasting",
    title:
      "How should I build a clear mental model for NumPy broadcasting rules on 3D tensors?",
    preview:
      "Shapes like (4, 1, 6) and (3, 6) combine cleanly while (4, 3, 6) and (4, 6) fail. Looking for a step-by-step explanation I can reuse when teaching Python for data science.",
    category: "Data Science",
    tags: ["Python", "NumPy", "Data Science"],
    author: { name: "Priya Kapoor", username: "priya_ds" },
    postedAtLabel: "7h ago",
    postedAtTimestamp: 6,
    upvotes: 41,
    answersCount: 4,
    status: "solved",
  },
  {
    id: "q-eigenvalues-geometric-meaning",
    title:
      "What is the simplest geometric intuition connecting eigenvectors to PCA variance maximization?",
    preview:
      "I can compute the covariance matrix eigenvalues algebraically, yet I still struggle to explain why the top eigenvector always points along the direction of greatest spread.",
    category: "Mathematics",
    tags: ["Linear Algebra", "Machine Learning", "Math"],
    author: { name: "Liam Chen", username: "liam_c" },
    postedAtLabel: "11h ago",
    postedAtTimestamp: 5,
    upvotes: 55,
    answersCount: 6,
    status: "solved",
  },
  {
    id: "q-dbms-3nf-vs-bcnf",
    title:
      "Can you share a concrete schema example that satisfies 3NF but still violates BCNF?",
    preview:
      "Textbooks list the functional dependency conditions formally, though a small academic course-scheduling table makes the anomaly much easier to grasp.",
    category: "Databases",
    tags: ["DBMS", "SQL", "Normalization"],
    author: { name: "Sofia Morales", username: "sofia_m" },
    postedAtLabel: "1d ago",
    postedAtTimestamp: 4,
    upvotes: 19,
    answersCount: 0,
    status: "unanswered",
  },
  {
    id: "q-sliding-window-variable-size",
    title:
      "When is a variable-size sliding window guaranteed to stay O(n) on Arrays?",
    preview:
      "For positive integers the right and left pointers only move forward, but negative numbers seem to break monotonicity. What formal property should we verify before applying it?",
    category: "Data Structures & Algorithms",
    tags: ["Arrays", "DSA", "Sliding Window"],
    author: { name: "Rohan Iyer", username: "rohan_algo" },
    postedAtLabel: "1d ago",
    postedAtTimestamp: 3,
    upvotes: 27,
    answersCount: 0,
    status: "unanswered",
  },
  {
    id: "q-python-bias-variance-cv",
    title:
      "Why can k-fold cross-validation still overestimate accuracy when scaling features in Python?",
    preview:
      "When calling StandardScaler before splitting folds in scikit-learn, my validation scores look noticeably optimistic. How do you explain data leakage clearly to beginners?",
    category: "Data Science",
    tags: ["Python", "Machine Learning", "Validation"],
    author: { name: "Hannah Park", username: "hannah_p" },
    postedAtLabel: "2d ago",
    postedAtTimestamp: 2,
    upvotes: 38,
    answersCount: 3,
    status: "solved",
  },
  {
    id: "q-cs-mutex-vs-semaphore",
    title:
      "What makes ownership semantics the key difference between a mutex and a binary semaphore?",
    preview:
      "Both can restrict a critical section to one thread at a time, yet operating systems courses warn against using a binary semaphore for mutual exclusion. Why does ownership matter?",
    category: "Computer Science",
    tags: ["Operating Systems", "Concurrency", "CS"],
    author: { name: "Arjun Verma", username: "arjun_sys" },
    postedAtLabel: "3d ago",
    postedAtTimestamp: 1,
    upvotes: 22,
    answersCount: 0,
    status: "unanswered",
  },
] as const;

export const TRENDING_TOPICS: readonly TrendingTopic[] = [
  { label: "Python", query: "Python" },
  { label: "DSA", query: "DSA" },
  { label: "Machine Learning", query: "Machine Learning" },
  { label: "SQL", query: "SQL" },
  { label: "React", query: "React" },
] as const;

export const POPULAR_TAGS: readonly string[] = [
  "Arrays",
  "Binary Search",
  "Python",
  "React",
  "Machine Learning",
  "DBMS",
] as const;
