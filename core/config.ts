const env = (name: string) => process.env[name]?.trim() ?? "";

export const config = {
  get adminPassword() {
    return process.env.ADMIN_PASSWORD ?? "";
  },
  get openai() {
    return { apiKey: env("OPENAI_API_KEY"), model: env("OPENAI_MODEL") || "gpt-4o-mini" };
  },
  get telegram() {
    return { token: env("TELEGRAM_BOT_TOKEN"), chatId: env("TELEGRAM_CHAT_ID") };
  },
  get formspreeEndpoint() {
    return env("FORMSPREE_ENDPOINT");
  },
};
