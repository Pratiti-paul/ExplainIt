import type { QuestionItem, TrendingTopic } from "../types";

/**
 * Frontend-only sample dataset for the Ask & Answer Question Feed UI.
 * Real newly posted questions are stored in Neon PostgreSQL.
 */
export const SAMPLE_QUESTIONS: readonly QuestionItem[] = [
  {
    id: "q-binary-search-bounds",
    content:
      "Why do lower_bound and upper_bound use different loop invariants in Binary Search? I keep introducing off-by-one bugs when switching between inclusive and half-open intervals.",
    tags: ["Binary Search", "Arrays", "DSA"],
    author: { username: "ananya_rao" },
    postedAtLabel: "45m ago",
    postedAtTimestamp: 10,
    upvotes: 34,
    answersCount: 5,
    status: "solved",
  },
  {
    id: "q-react-reconciliation-keys",
    content:
      "How does React decide whether to reuse or remount a component when list keys change? When reordering items with local input state, index keys cause subtle glitches.",
    tags: ["React", "Frontend", "Rendering"],
    author: { username: "devon_b" },
    postedAtLabel: "2h ago",
    postedAtTimestamp: 9,
    upvotes: 48,
    answersCount: 7,
    status: "solved",
  },
  {
    id: "q-scaled-dot-product-attention",
    content:
      "Why do transformers divide dot-product attention scores by sqrt(d_k)? Can someone walk through the variance derivation for independent unit-variance query and key vectors?",
    tags: ["Machine Learning", "Transformers", "Deep Learning"],
    author: { username: "meera_ml" },
    postedAtLabel: "3h ago",
    postedAtTimestamp: 8,
    upvotes: 62,
    answersCount: 9,
    status: "solved",
  },
  {
    id: "q-sql-composite-index-order",
    content:
      "In SQL, when does the column order of a composite B-tree index stop helping a WHERE clause? If I index (department_id, created_at), will filtering only on created_at use it?",
    tags: ["SQL", "DBMS", "Indexing"],
    author: { username: "kabir_db" },
    postedAtLabel: "5h ago",
    postedAtTimestamp: 7,
    upvotes: 29,
    answersCount: 0,
    status: "unanswered",
  },
  {
    id: "q-python-numpy-broadcasting",
    content:
      "How should I build a clear mental model for NumPy broadcasting rules on 3D tensors? Shapes like (4, 1, 6) and (3, 6) combine cleanly while (4, 3, 6) and (4, 6) fail.",
    tags: ["Python", "NumPy", "Data Science"],
    author: { username: "priya_ds" },
    postedAtLabel: "7h ago",
    postedAtTimestamp: 6,
    upvotes: 41,
    answersCount: 4,
    status: "solved",
  },
  {
    id: "q-eigenvalues-geometric-meaning",
    content:
      "What is the simplest geometric intuition connecting eigenvectors to PCA variance maximization? I can compute the algebra, yet struggle to explain why the top eigenvector points along greatest spread.",
    tags: ["Linear Algebra", "Machine Learning", "Math"],
    author: { username: "liam_c" },
    postedAtLabel: "11h ago",
    postedAtTimestamp: 5,
    upvotes: 55,
    answersCount: 6,
    status: "solved",
  },
  {
    id: "q-dbms-3nf-vs-bcnf",
    content:
      "Can you share a concrete schema example that satisfies 3NF but still violates BCNF? A small course-scheduling table makes the anomaly much easier to grasp than formal notation.",
    tags: ["DBMS", "SQL", "Normalization"],
    author: { username: "sofia_m" },
    postedAtLabel: "1d ago",
    postedAtTimestamp: 4,
    upvotes: 19,
    answersCount: 0,
    status: "unanswered",
  },
  {
    id: "q-sliding-window-variable-size",
    content:
      "When is a variable-size sliding window guaranteed to stay O(n) on Arrays? For positive integers the pointers only move forward, but negative numbers seem to break monotonicity.",
    tags: ["Arrays", "DSA", "Sliding Window"],
    author: { username: "rohan_algo" },
    postedAtLabel: "1d ago",
    postedAtTimestamp: 3,
    upvotes: 27,
    answersCount: 0,
    status: "unanswered",
  },
  {
    id: "q-python-bias-variance-cv",
    content:
      "Why can k-fold cross-validation still overestimate accuracy when scaling features in Python? Calling StandardScaler before splitting folds introduces data leakage and optimistic scores.",
    tags: ["Python", "Machine Learning", "Validation"],
    author: { username: "hannah_p" },
    postedAtLabel: "2d ago",
    postedAtTimestamp: 2,
    upvotes: 38,
    answersCount: 3,
    status: "solved",
  },
  {
    id: "q-cs-mutex-vs-semaphore",
    content:
      "What makes ownership semantics the key difference between a mutex and a binary semaphore? Both can restrict a critical section to one thread at a time, yet operating systems warn against swapping them.",
    tags: ["Operating Systems", "Concurrency", "CS"],
    author: { username: "arjun_sys" },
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
