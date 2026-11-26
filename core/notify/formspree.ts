import { config } from "@/core/config";
import { logEvent } from "@/core/log";
import type { NotifyChannel } from "./index";

function allowedEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && url.hostname === "formspree.io" && url.pathname.startsWith("/f/");
  } catch {
    return false;
  }
}

export const formspree: NotifyChannel = {
  id: "formspree",
  async send({ data }) {
    const endpoint = config.formspreeEndpoint;
    if (!endpoint) return "unconfigured";
    if (!allowedEndpoint(endpoint)) {
      logEvent("notify_failed", { channel: "formspree", reason: "endpoint" });
      return "failed";
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        logEvent("notify_failed", { channel: "formspree", status: response.status });
        return "failed";
      }
      return "sent";
    } catch {
      logEvent("notify_failed", { channel: "formspree", reason: "network" });
      return "failed";
    }
  },
};
