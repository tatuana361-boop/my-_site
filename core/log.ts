/** Журнал без текста заявок, паролей и токенов. */
export function logEvent(event: string, fields: Record<string, string | number | boolean> = {}) {
  console.error(JSON.stringify({ time: new Date().toISOString(), event, ...fields }));
}
