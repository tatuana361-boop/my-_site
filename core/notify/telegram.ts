import { config } from "@/core/config";
import { logEvent } from "@/core/log";
import type { NotifyChannel } from "./index";

export const telegram: NotifyChannel = {
  id: "telegram",
  async send({ text }) {
    const { token, chatId } = config.telegram;
    if (!token || !chatId) return "unconfigured";

    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        logEvent("notify_failed", { channel: "telegram", status: response.status });
        return "failed";
      }
      return "sent";
    } catch {
      logEvent("notify_failed", { channel: "telegram", reason: "network" });
      return "failed";
    }
  },
};
