import { z } from "zod";

export const AI_HELP_MAX_REQUEST_BYTES = 64_000;
export const AI_HELP_MAX_MESSAGES = 30;
export const AI_HELP_CONTEXT_WINDOW = 24;
export const AI_HELP_MAX_MESSAGE_CHARS = 12_000;

export const AI_HELP_RATE_LIMIT = {
  limit: 20,
  windowMs: 60_000,
} as const;

export const aiChatMessageSchema = z.object({
  // Explicitly disallow "system", "developer", "tool", or any privileged role from clients.
  role: z.enum(["user", "assistant"]),
  content: z
    .string()
    .trim()
    .min(1, "Messages cannot be empty.")
    .max(
      AI_HELP_MAX_MESSAGE_CHARS,
      `Each message must be under ${AI_HELP_MAX_MESSAGE_CHARS.toLocaleString("en-US")} characters.`,
    ),
});

export const aiChatRequestSchema = z.object({
  messages: z
    .array(aiChatMessageSchema)
    .min(1, "Please include at least one message.")
    .max(
      AI_HELP_MAX_MESSAGES,
      `Conversations are limited to ${AI_HELP_MAX_MESSAGES} messages per request.`,
    )
    .refine(
      (messages) => messages[messages.length - 1]?.role === "user",
      "The latest message must be from the user.",
    ),
});

export type AiChatMessageInput = z.infer<typeof aiChatMessageSchema>;
export type AiChatRequestInput = z.infer<typeof aiChatRequestSchema>;

/**
 * Keeps the most recent messages within the server context window while
 * ensuring the sequence never starts with an orphan assistant message.
 */
export function trimConversationContext(
  messages: readonly AiChatMessageInput[],
  maxMessages: number = AI_HELP_CONTEXT_WINDOW,
): AiChatMessageInput[] {
  const sliced =
    messages.length > maxMessages
      ? messages.slice(messages.length - maxMessages)
      : [...messages];

  while (sliced.length > 1 && sliced[0]?.role === "assistant") {
    sliced.shift();
  }

  return sliced;
}
