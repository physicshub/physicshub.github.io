// app/(core)/utils/sendFeedback.ts
import { saveFeedback } from "../lib/community";

/** Kept in the database and posted to Discord. One of the two is enough for it
 *  not to be lost. */
export async function sendFeedback(
  rating: number,
  comment: string,
  path: string
) {
  const [saved, posted] = await Promise.all([
    saveFeedback({
      rating,
      comment,
      page: path.slice(0, 300),
      user_agent: navigator.userAgent.slice(0, 500),
      language: navigator.language,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      theme: document.body.dataset.theme === "light" ? "light" : "dark",
    }).then(
      ({ error }) => {
        if (error) console.error("Feedback not saved:", error);
        return !error;
      },
      () => false // community layer switched off, or offline
    ),
    sendFeedbackToDiscord(rating, comment, path),
  ]);
  return saved || posted;
}

const sendFeedbackToDiscord = async (
  rating: number,
  comment: string,
  path: string
) => {
  const WEBHOOK_URL =
    process.env.NEXT_PUBLIC_DISCORD_WEBHOOK_URL_FEEDBACK || "";

  if (!WEBHOOK_URL) {
    console.error("Webhook Discord URL missing in env variables.");
    return false;
  }

  const message = {
    embeds: [
      {
        title: "🌟 New User Feedback",
        color: rating >= 4 ? 0x00ff00 : rating <= 2 ? 0xff0000 : 0xffff00,
        fields: [
          { name: "Rating", value: "⭐".repeat(rating), inline: true },
          { name: "Page", value: path, inline: true },
          {
            name: "Device",
            value:
              navigator.userAgent.split(") ")[0].split(" (")[1] || "Unknown",
            inline: true,
          },
          {
            // Discord refuses more than 1024 characters; the database has it all.
            name: "Comment",
            value: `\`\`\`${comment.slice(0, 1000) || "No comment provided"}\`\`\``,
          },
        ],
        timestamp: new Date().toISOString(),
      },
    ],
  };

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(message),
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    return true;
  } catch (error) {
    console.error("Error sending feedback:", error);
    return false;
  }
};
