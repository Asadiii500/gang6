import { X } from "lucide-react";
import {
  forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from "react";
import { cn } from "../utils/cn";
import { rankMeta, type RankId, type RankMeta } from "../data/types";

/* ─────────────── کارت ─────────────── */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 max-w-full rounded-3xl border border-white/8 bg-white/[0.03] backdrop-blur-sm", className)}>
      {children}
    </div>
  );
}

/* ─────────────── دکمه ─────────────── */
type BtnVariant = "primary" | "outline" | "ghost" | "neon" | "danger";

const BTN_STYLES: Record<BtnVariant, string> = {
  primary: "bg-[var(--accent-1)] text-white hover:brightness-110 shadow-lg shadow-emerald-500/20 border border-transparent",
  outline: "border border-white/15 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08] hover:border-white/25",
  ghost: "text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent",
  neon: "border border-emerald-400/40 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20 shadow-[0_0_24px_-6px_rgba(52,211,153,0.5)]",
  danger: "border border-rose-400/40 bg-rose-400/10 text-rose-300 hover:bg-rose-400/20",
};

export function Btn({ variant = "primary", className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return (
    <button
      {...rest}
      className={cn(
        "btn-sweep inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40",
        BTN_STYLES[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

/* ─────────────── نشان ─────────────── */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-slate-300", className)}>
      {children}
    </span>
  );
}

/* ─────────────── آواتار ─────────────── */
const AVATAR_GRADIENTS = [
  "from-emerald-400 to-teal-600", "from-sky-400 to-blue-600", "from-violet-400 to-purple-600",
  "from-amber-400 to-orange-600", "from-rose-400 to-pink-600", "from-cyan-400 to-sky-600",
  "from-lime-400 to-emerald-600", "from-fuchsia-400 to-violet-600",
];

export function Avatar({ name, size = "md", src }: { name: string; size?: "sm" | "md" | "lg"; src?: string | null }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const g = AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-11 w-11 text-base", lg: "h-16 w-16 text-2xl" };
  if (src) {
    return <img src={src} alt={name} className={cn("shrink-0 rounded-2xl border border-white/15 object-cover shadow-lg", sizes[size])} />;
  }
  return (
    <div className={cn("flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-black text-white shadow-lg", g, sizes[size])}>
      {name.trim().charAt(0) || "؟"}
    </div>
  );
}

/* ─────────────── قرص رنک ─────────────── */
export function RankPill({ rank, registry, small }: { rank: RankId; registry: RankMeta[]; small?: boolean }) {
  const meta = rankMeta(rank, registry);
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-full border font-bold",
        meta.bg, meta.border,
        small ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"
      )}
      style={{ color: meta.color }}
    >
      {meta.image ? (
        <img src={meta.image} alt={meta.label} className={cn("shrink-0 rounded-full object-cover", small ? "h-3.5 w-3.5" : "h-4 w-4")} />
      ) : (
        <span className="shrink-0">{meta.emoji}</span>
      )}
      <span className="min-w-0 truncate">{meta.label}</span>
      <span className="shrink-0 rounded-md border border-white/20 bg-black/40 px-1.5 py-px text-[9px] font-black leading-none text-white/90" dir="ltr">
        {meta.level.toLocaleString("fa-IR")}
      </span>
    </span>
  );
}

/* ─────────────── کارت آمار ─────────────── */
export function StatCard({ emoji, value, label, gradient, delay }: { emoji: string; value: ReactNode; label: string; gradient: string; delay?: string }) {
  return (
    <Card className={cn("anim-fade-up relative overflow-hidden p-5", delay)}>
      <div className={cn("pointer-events-none absolute -left-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-20 blur-2xl", gradient)} />
      <div className="text-2xl">{emoji}</div>
      <div className="mt-2 text-2xl font-black text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-400">{label}</div>
    </Card>
  );
}

/* ─────────────── عنوان صفحه ─────────────── */
export function PageTitle({ icon, title, desc, action }: { icon?: ReactNode; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 sm:mb-6 sm:gap-4">
      {icon && <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] sm:h-12 sm:w-12">{icon}</div>}
      <div className="min-w-0 flex-1">
        <h2 className="title-shimmer text-lg font-black sm:text-xl">{title}</h2>
        {desc && <p className="mt-0.5 text-xs text-slate-400 sm:text-sm">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

/* ─────────────── مودال ─────────────── */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-4 sm:items-center" dir="rtl">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={cn("anim-pop relative flex max-h-[88vh] w-full flex-col rounded-3xl border border-white/10 bg-modal p-6 shadow-2xl", wide ? "max-w-2xl" : "max-w-md")}>
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <h3 className="text-lg font-black text-white">{title}</h3>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">{children}</div>
      </div>
    </div>
  );
}

/* ─────────────── حالت خالی ─────────────── */
export function EmptyState({ emoji, title, desc }: { emoji: string; title: string; desc?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center">
      <div className="text-3xl">{emoji}</div>
      <div className="mt-2 text-sm font-black text-slate-200">{title}</div>
      {desc && <div className="mt-1 text-xs text-slate-500">{desc}</div>}
    </div>
  );
}

/* ─────────────── فرم‌ها ─────────────── */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-slate-400">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400/20";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input(props, ref) {
    return <input {...props} ref={ref} className={cn(inputCls, props.className)} />;
  }
);

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputCls, "min-h-[100px] resize-y", props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputCls, "appearance-none", props.className)} />;
}
