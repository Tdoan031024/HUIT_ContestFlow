export function userErrorMessage(reason: unknown, fallback: string): string {
  // Browser network and JSON errors are not actionable product messages.
  if (!(reason instanceof Error) || reason.name !== 'Error') return fallback;
  return reason.message.trim() || fallback;
}
