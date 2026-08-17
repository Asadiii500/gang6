/* 🔐 ابزارهای امنیتی — بدون وابستگی خارجی (Web Crypto API) */

/** هش SHA-256 — رمزها هیچ‌وقت متن‌ساده ذخیره نمی‌شوند */
export async function sha256Hex(text: string): Promise<string> {
  try {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    /* fallback — محیط بدون crypto.subtle */
    return simpleHash(text);
  }
}

function simpleHash(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
}

/** رمزهای هش‌شده با این پیشوند ذخیره می‌شوند */
export const isHashed = (pw: string) => pw.startsWith("h$");

/** توکن تصادفی امن */
export function randomToken(len = 32): string {
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return [...arr].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** چک‌سام FNV-1a — تشخیص دستکاری دیتای ذخیره‌شده */
export function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

/** طول عمر نشست — ۷ روز */
export const SESSION_TTL = 7 * 24 * 60 * 60 * 1000;

/** طول عمر کد تایید — ۵ دقیقه */
export const OTP_TTL = 5 * 60 * 1000;
