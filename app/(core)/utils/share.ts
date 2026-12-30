// The share sheet of the device (messages, AirDrop, Classroom…).

/** Only after mount: the server doesn't know. */
export const canShare = () =>
  typeof navigator !== "undefined" && typeof navigator.share === "function";

export async function share(title: string, url: string) {
  try {
    await navigator.share({ title, url });
  } catch {
    // Closed without choosing: nothing to do.
  }
}
