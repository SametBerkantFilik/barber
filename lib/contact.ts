export function normalizeWhatsappNumber(value: string): string {
  return value.replace(/\D/g, "");
}

export function whatsappHref(number: string, message?: string): string | null {
  const normalized = normalizeWhatsappNumber(number);
  if (!normalized) return null;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${query}`;
}

export const FEEDBACK_WHATSAPP_MESSAGE =
  "Merhaba Studio Zenit, bir şikayet / geri bildirim iletmek istiyorum.";
