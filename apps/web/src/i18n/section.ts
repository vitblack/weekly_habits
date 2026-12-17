/**
 * A group of messages in every language, side by side. Romanian is the source: English
 * must have exactly the same keys and function signatures, or the build fails.
 */
export function section<T>(messages: { ro: T; en: NoInfer<T> }) {
  return messages;
}
