export type CodeTokenType =
  | "plain"
  | "keyword"
  | "string"
  | "comment"
  | "number";

export interface CodeToken {
  type: CodeTokenType;
  value: string;
}

const KEYWORDS = new Set([
  // JS / TS
  "const", "let", "var", "function", "return", "if", "else", "for", "while",
  "do", "switch", "case", "break", "continue", "default", "try", "catch",
  "finally", "throw", "new", "class", "extends", "implements", "interface",
  "type", "import", "export", "from", "as", "async", "await", "true", "false",
  "null", "undefined", "void", "typeof", "instanceof", "in", "of", "this",
  // Python
  "def", "elif", "lambda", "with", "yield", "pass", "raise", "and", "or",
  "not", "is", "None", "True", "False", "global", "nonlocal", "class",
  // SQL
  "SELECT", "FROM", "WHERE", "JOIN", "INNER", "LEFT", "RIGHT", "ON", "GROUP",
  "BY", "ORDER", "ASC", "DESC", "INSERT", "INTO", "VALUES", "UPDATE", "SET",
  "DELETE", "CREATE", "TABLE", "INDEX", "AND", "OR", "NOT", "NULL", "AS",
  "LIMIT", "OFFSET", "COUNT", "DISTINCT", "HAVING", "UNION",
  // C / Java / Go / Rust
  "int", "float", "double", "char", "bool", "boolean", "string", "public",
  "private", "protected", "static", "final", "struct", "enum", "fn", "mut",
  "pub", "match", "package", "func", "go", "defer",
]);

/**
 * Lightweight, zero-dependency syntax tokenizer for fenced code blocks.
 * Safe for pure React rendering (zero dangerouslySetInnerHTML).
 */
export function tokenizeCode(code: string, language: string): CodeToken[] {
  const lang = language.trim().toLowerCase();
  const isSql = lang === "sql" || lang === "postgres" || lang === "postgresql";
  const isPythonLike =
    lang === "py" || lang === "python" || lang === "bash" || lang === "sh" || lang === "yaml";

  const commentPattern = isSql
    ? "--[^\\n]*"
    : isPythonLike
      ? "#[^\\n]*"
      : "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";

  const regex = new RegExp(
    `(${commentPattern})|("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z_][A-Za-z0-9_]*)\\b`,
    "g",
  );

  const tokens: CodeToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "plain", value: code.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined) {
      tokens.push({ type: "comment", value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ type: "string", value: match[2] });
    } else if (match[3] !== undefined) {
      tokens.push({ type: "number", value: match[3] });
    } else if (match[4] !== undefined) {
      const word = match[4];
      const isKeyword =
        KEYWORDS.has(word) || (isSql && KEYWORDS.has(word.toUpperCase()));
      tokens.push({ type: isKeyword ? "keyword" : "plain", value: word });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push({ type: "plain", value: code.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: "plain", value: code }];
}
