/* 🎨 تم سایت — شب (مشکی/سبز) و روز (سفید/آبی) */

export type Theme = "green" | "light";

const KEY = "yanker-theme";

/** تم انتخاب‌شده کاربر (اگر هیچ انتخابی نکرده باشد null) */
export function getThemePreference(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "green" || v === "light" ? v : null;
  } catch {
    return null;
  }
}

/** ذخیره تم شخصی کاربر + اعمال فوری */
export function setThemePreference(t: Theme) {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* ignore */
  }
  applyTheme(t);
}

/** اعمال کلاس تم روی <html> */
export function applyTheme(t: Theme) {
  document.documentElement.classList.remove("theme-green", "theme-light");
  document.documentElement.classList.add(t === "light" ? "theme-light" : "theme-green");
}

/** تمی که الان اعمال شده */
export function currentAppliedTheme(): Theme {
  return document.documentElement.classList.contains("theme-light") ? "light" : "green";
}
