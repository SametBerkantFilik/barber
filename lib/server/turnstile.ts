import "server-only";

interface TurnstileResponse {
  success?: boolean;
  hostname?: string;
  "error-codes"?: string[];
}

export function turnstileConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() && process.env.TURNSTILE_SECRET_KEY?.trim());
}

export function turnstileRequired() {
  return ["1", "true", "yes", "on"].includes(String(process.env.TURNSTILE_REQUIRED || "").toLowerCase());
}

export async function verifyTurnstile(token: string, remoteIp?: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (!secret || !siteKey) return !turnstileRequired();
  if (!token || token.length > 4096) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp && remoteIp !== "unknown") body.set("remoteip", remoteIp);

  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return false;
    const data = await response.json() as TurnstileResponse;
    return data.success === true;
  } catch (error) {
    console.error("Turnstile doğrulaması başarısız", error);
    return false;
  }
}
