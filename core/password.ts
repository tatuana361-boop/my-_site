import { createHash, timingSafeEqual } from "node:crypto";
import { config } from "@/core/config";

export const MIN_ADMIN_PASSWORD = 12;

export function passwordStamp() {
  return createHash("sha256").update(`fp-admin:${config.adminPassword}`).digest("hex");
}

export function adminPasswordConfigured() {
  return config.adminPassword.length >= MIN_ADMIN_PASSWORD;
}

export function passwordMatches(input: string) {
  const expected = config.adminPassword;
  if (expected.length < MIN_ADMIN_PASSWORD || input.length < 1 || input.length > 200) return false;

  const left = createHash("sha256").update(`fp-admin:${input}`).digest();
  const right = createHash("sha256").update(`fp-admin:${expected}`).digest();
  return timingSafeEqual(left, right);
}
