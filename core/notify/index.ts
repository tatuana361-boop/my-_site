import { logEvent } from "@/core/log";
import { formspree } from "./formspree";
import { telegram } from "./telegram";

export type Notification = {
  /** Готовый текст для мессенджеров. */
  text: string;
  /** Структурированные поля для форм и вебхуков. */
  data: Record<string, string>;
};

export type NotifyStatus = "sent" | "unconfigured" | "failed";

export type NotifyChannel = {
  id: string;
  send: (notification: Notification) => Promise<NotifyStatus>;
};

const channels: NotifyChannel[] = [telegram, formspree];

/** Рассылает уведомление. true — хотя бы один канал принял его. Ненастроенный канал успехом не считается. */
export async function notify(notification: Notification) {
  const results = await Promise.allSettled(channels.map((channel) => channel.send(notification)));
  let sent = false;
  results.forEach((result, index) => {
    const channel = channels[index].id;
    if (result.status === "rejected") {
      logEvent("notify_failed", { channel, reason: "network" });
      return;
    }
    if (result.value === "sent") sent = true;
  });
  return sent;
}
