import { ChevronLeft } from "lucide-react";
import { useData } from "../context/store";
import type { PageId } from "../data/types";
import { GlitchText } from "./effects";

const VALUES = ["وفاداری", "احترام", "قدرت", "برادری", "صداقت", "شجاعت"];

export default function Footer({ onNav }: { onNav: (p: PageId) => void }) {
  const { state } = useData();
  const year = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date());

  const links: { id: PageId; label: string; emoji: string }[] = [
    { id: "dashboard", label: "داشبورد", emoji: "🏠" },
    { id: "members", label: "اعضا", emoji: "👥" },
    { id: "chat", label: "چت گنگ", emoji: "💬" },
    { id: "tickets", label: "تیکت‌ها", emoji: "🎫" },
    { id: "arsenal", label: "انبار گنگ", emoji: "📦" },
    { id: "profile", label: "پروفایل", emoji: "🪪" },
  ];

  const stats = [
    { e: "👥", v: state.users.length.toLocaleString("fa-IR"), l: "عضو" },
    { e: "🎯", v: state.missions.filter((m) => m.status === "upcoming").length.toLocaleString("fa-IR"), l: "عملیات فعال" },
    { e: "💰", v: state.treasury.filter((t) => !t.status || t.status === "confirmed").reduce((s, t) => s + t.amount, 0).toLocaleString("fa-IR"), l: "موجودی خزانه" },
    { e: "🏆", v: state.users.reduce((s, u) => s + u.achievements.length, 0).toLocaleString("fa-IR"), l: "دستاورد" },
  ];

  return (
    <footer className="relative mt-16 overflow-hidden border-t border-white/8 bg-panel/60">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-emerald-400/70 to-transparent" />

      {/* شبکه + آب‌نقش غول‌پیکر */}
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />
      <div className="pointer-events-none absolute -bottom-16 left-1/2 -translate-x-1/2 select-none text-[180px] font-black leading-none text-white/[0.02]">
        {state.settings.gangTag}
      </div>

      <div className="relative mx-auto max-w-6xl px-6 pt-14 pb-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* ─── برند ─── */}
          <div>
            <div className="flex items-center gap-3">
              <span className="anim-float text-4xl">🏴</span>
              <div>
                <GlitchText text={state.settings.gangName} className="text-xl font-black text-white" />
                <p className="text-[10px] font-bold tracking-widest text-emerald-300" dir="ltr">{state.settings.gangTag} · GANG</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-7 text-slate-400">
              خانواده قبل از هر چیز، قدرت بعد از هر چیز. پایگاه رسمی گنگ {state.settings.gangName} — جایی که
              هیچ‌کی تنها نیست.
            </p>
          </div>

          {/* ─── دسترسی سریع ─── */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-black text-white">⚡ دسترسی سریع</h4>
            <ul className="mt-4 space-y-1">
              {links.map((l) => {
                const inner = (
                  <>
                    <ChevronLeft className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                    <span className="mr-0.5 text-xs opacity-60">{l.emoji}</span>
                    {l.label}
                  </>
                );
                return (
                  <li key={l.id}>
                    <button
                      onClick={() => onNav(l.id)}
                      className="group flex w-full items-center gap-1.5 rounded-xl px-2 py-2 text-sm text-slate-400 transition-colors hover:bg-white/[0.04] hover:text-emerald-300"
                    >
                      {inner}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* ─── آمار زنده ─── */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-black text-white">📊 آمار گنگ</h4>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {stats.map((s) => (
                <div
                  key={s.l}
                  className="group rounded-2xl border border-white/8 bg-white/[0.02] p-3.5 text-center transition-all hover:border-emerald-400/30 hover:bg-emerald-400/[0.04]"
                >
                  <p className="text-lg">{s.e}</p>
                  <p className="mt-1 text-sm font-black text-white">{s.v}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ─── ارزش‌ها ─── */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-black text-white">🤙 ارزش‌های ما</h4>
            <div className="mt-4 flex flex-wrap gap-2">
              {VALUES.map((v) => (
                <span
                  key={v}
                  className="cursor-default rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-bold text-slate-300 transition-all hover:-translate-y-0.5 hover:border-emerald-400/40 hover:text-emerald-300 hover:shadow-[0_6px_18px_-6px_rgba(52,211,153,0.5)]"
                >
                  {v}
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs leading-6 text-amber-200/90">
              💬 حرف گنگ: «قدرت واقعی توی تعداد آدم‌ها نیست — توی وفاداری اوناست.»
            </p>
          </div>
        </div>

        {/* ─── نوار پایانی ─── */}
        <div className="relative mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/8 pt-6 sm:flex-row">
          <p className="text-xs text-slate-500">
            © {year} — گنگ {state.settings.gangName} <span dir="ltr">({state.settings.gangTag})</span> · همه حقوق
            برای خانواده محفوظه.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            ساخته‌شده با <span className="anim-glow text-base">❤️</span> توسط{" "}
            <a
              href="https://asanovin.ir"
              target="_blank"
              rel="noopener noreferrer"
              className="font-black text-emerald-300 underline-offset-4 transition-all hover:text-emerald-200 hover:underline"
            >
              Asanovin
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
