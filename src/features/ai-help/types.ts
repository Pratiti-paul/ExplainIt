export type AiMessageRole = "user" | "assistant";

export interface AiMessage {
  id: string;
  role: AiMessageRole;
  content: string;
  timestampLabel: string;
  isPlaceholder?: boolean;
}

export interface AiConversation {
  id: string;
  title: string;
  updatedLabel: string;
  messages: AiMessage[];
  /** True once the user manually renames the conversation. */
  isTitleCustom?: boolean;
}

export interface SuggestedPrompt {
  id: string;
  categoryLabel: string;
  title: string;
  description: string;
  prompt: string;
  icon: "thinktank" | "debug" | "questions" | "recognition";
}

export interface ResponseFollowUpAction {
  id: "explain-simpler" | "another-example" | "quiz-me";
  label: string;
  ariaLabel: string;
  prompt: string;
}

export type MessageBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "code"; language: string; code: string }
  | { type: "unordered-list"; items: string[] }
  | { type: "ordered-list"; items: string[] };

export type InlineSegment =
  | { type: "text"; value: string }
  | { type: "code"; value: string }
  | { type: "bold"; value: string }
  | { type: "italic"; value: string };
