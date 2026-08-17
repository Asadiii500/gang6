import { useEffect, useState, type ReactNode } from "react";
import { AmbientParticles, Parallax } from "./effects";
import {
  Bell, Boxes, Gavel, Home, Megaphone, Menu, MessageSquare, Moon, Newspaper, Settings, Shield,
  Sun, Sword, Ticket, Trophy, UserCheck, UserRound, Wallet, X, type LucideIcon,
} from "lucide-react";
import { cn } from "../utils/cn";
import { useData } from "../context/store";
import { canViewGang, rankMeta, type PageId } from "../data/types";
import { getThemePreference, setThemePreference } from "../utils/theme";
import { Avatar, Btn, Modal } from "./ui";
import Footer from "./Footer";

const NAV: { id: PageId; label: string; icon: LucideIcon; membersOnly?: boolean; staffOnly?: boolean }[] = [
  { id: "dashboard", label: "داشبورد", icon: Home },
  { id: "members", label: "اعضا", icon: UserRound, membersOnly: true },
  { id: "community", label: "انجمن", icon: Megaphone, membersOnly: true },
  { id: "chat", label: "چت گنگ", icon: MessageSquare, membersOnly: true },
  { id: "tickets", label: "تیکت‌ها", icon: Ticket },
  { id: "arsenal", label: "انبار گنگ", icon: Boxes, membersOnly: true },
  { id: "leaderboard", label: "برترین‌ها", icon: Trophy, membersOnly: true },
  { id: "missions", label: "عملیات‌ها", icon: Sword, membersOnly: true },
  { id: "updates", label: "استف آپدیت", icon: Newspaper, membersOnly: true },
  { id: "ranks", label: "رنک‌ها", icon: Shield },
  { id: "treasury", label: "خزانه گنگ", icon: Wallet, membersOnly: true },
  { id: "joins", label: "درخواست‌ها", icon: UserCheck, staffOnly: true },
  { id: "profile", label: "پروفایل", icon: UserRound },
  { id: "punishments", label: "پانیشمنت‌ها", icon: Gavel, staffOnly: true },
  { id: "admin", label: "پنل مدیریت", icon: Settings, staffOnly: true },
];

export default function Layout({
  page, onNav, children,
}: {
  page: PageId;
  onNav: (p: PageId) => void;
  children: ReactNode;
}) {
  const { state, currentUser, logout, registry, markAllRead, fmtDate, fmtTime } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [theme, setTheme] = useState<"green" | "light">(() => getThemePreference() ?? "green");

  if (!currentUser) return null;

  /* 📊 نوار پیشرفت اسکرول */
  const [prog, setProg] = useState(0);
  useEffect(() => {
    const on = () => {
      const d = document.documentElement;
      const max = d.scrollHeight - window.innerHeight;
      setProg(max > 0 ? (window.scrollY / max) * 100 : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const pendingJoins = state.joinRequests.filter((j) => j.status === "pending").length;
  const myNotifs = state.notifications.filter((n) => n.forId === null || n.forId === currentUser.id).slice(0, 30);
  const unread = myNotifs.filter((n) => !n.read).length;

  const toggleTheme = () => {
    const next = theme === "green" ? "light" : "green";
    setThemePreference(next);
    setTheme(next);
  };

  const manage = rankMeta(currentUser.rank, registry)?.manage ?? false;
  const isNewbie = !canViewGang(currentUser.rank, registry);
  const items = NAV.filter((n) => !n.staffOnly || manage).filter((n) => !n.membersOnly || !isNewbie);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* پس‌زمینه با پارالکس */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="bg-grid absolute inset-0" />
        <Parallax speed={-0.14} className="absolute inset-0">
          <div className="aurora-blob absolute -top-40 right-[-10%] h-96 w-96 rounded-full bg-emerald-500/[0.07] blur-[110px]" />
        </Parallax>
        <Parallax speed={0.1} className="absolute inset-0">
          <div className="aurora-blob aurora-delay-1 absolute top-1/3 left-[-10%] h-96 w-96 rounded-full bg-cyan-500/[0.05] blur-[110px]" />
        </Parallax>
        <AmbientParticles count={13} />
      </div>

      {/* اتمسفر سینمایی روی کل برنامه */}
      <div className="scanlines scanlines-anim pointer-events-none fixed inset-0 z-[5] opacity-30" />
      <div className="vignette pointer-events-none fixed inset-0 z-[5]" />

      {/* نوار پیشرفت اسکرول نئونی */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
        <div
          className="h-full bg-gradient-to-l from-emerald-400 via-teal-300 to-cyan-400 shadow-[0_0_14px_rgba(52,211,153,0.9)] transition-[width] duration-100"
          style={{ width: `${prog}%` }}
        />
      </div>

      {/* سایدبار دسکتاپ */}
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-64 border-l border-white/8 bg-panel/90 backdrop-blur-xl lg:block">
        <div className="flex h-full flex-col">
          {/* لوگو */}
          <div className="flex items-center gap-3 border-b border-white/8 px-5 py-5">
            <span className="relative inline-block">
              <span className="ring-pulse absolute -inset-1.5 rounded-2xl border border-emerald-400/30" />
              <span className="anim-float block text-3xl">{state.settings.favicon || "🏴"}</span>
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-black text-white">{state.settings.gangName}</p>
              <p className="text-[10px] font-bold tracking-widest text-emerald-300" dir="ltr">{state.settings.gangTag} · GANG</p>
            </div>
          </div>

          {/* ناوبری */}
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {items.map((n) => {
              const active = page === n.id;
              const Icon = n.icon;
              const badge = n.id === "joins" && pendingJoins > 0 ? pendingJoins : null;
              return (
                <button
                  key={n.id}
                  onClick={() => onNav(n.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition-all",
                        active
                          ? "bg-[var(--accent-1)]/10 text-[var(--accent-1)] shadow-[inset_0_0_0_1px_rgba(52,211,153,0.25)]"
                          : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                      )}
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" />
                      <span className="flex-1 truncate text-right">{n.label}</span>
                      {badge && (
                        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--accent-1)] px-1.5 text-[10px] font-black text-white">
                          {badge.toLocaleString("fa-IR")}
                        </span>
                      )}
                </button>
              );
            })}
          </nav>

          {/* کارت کاربر */}
          <div className="border-t border-white/8 p-4">
            <div className="flex items-center gap-3">
              <Avatar name={currentUser.gamertag} size="sm" src={currentUser.avatar} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-white">{currentUser.gamertag}</p>
                <p className="text-[10px] font-bold text-emerald-300">⚡ {currentUser.xp.toLocaleString("fa-IR")} XP</p>
              </div>
              <button onClick={logout} title="خروج" className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* موبایل */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="anim-pop absolute inset-y-0 right-0 w-72 overflow-y-auto border-l border-white/10 bg-panel p-4">
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{state.settings.favicon || "🏴"}</span>
                <span className="font-black text-white">{state.settings.gangName}</span>
              </div>
              <button onClick={() => setMobileOpen(false)} className="rounded-xl p-2 text-slate-400 hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {items.map((n) => {
                const active = page === n.id;
                const Icon = n.icon;
                return (
                  <button
                    key={n.id}
                    onClick={() => { onNav(n.id); setMobileOpen(false); }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold",
                      active ? "bg-emerald-400/10 text-emerald-300" : "text-slate-400 hover:bg-white/[0.04]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {n.label}
                  </button>
                );
              })}
              <button
                onClick={logout}
                className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-rose-300 hover:bg-rose-500/10"
              >
                <X className="h-4 w-4" />
                خروج از گنگ
              </button>
            </nav>
          </aside>
        </div>
      )}

      {/* هدر موبایل */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-white/8 bg-panel/85 px-3.5 py-2.5 backdrop-blur-xl sm:px-4 lg:hidden">
        {/* دکمه منو — جدا از لوگو */}
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="باز کردن منوی گنگ"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:border-emerald-400/30 hover:text-white"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* لوگو — فقط نمایشی */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="text-xl">{state.settings.favicon || "🏴"}</span>
          <span className="truncate font-black text-white">{state.settings.gangName}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300 min-[400px]:inline">
            ⚡ {currentUser.xp.toLocaleString("fa-IR")}
          </span>
          <button onClick={toggleTheme} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300">
            {theme === "green" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button onClick={() => setShowNotif(true)} className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300">
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute -left-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-emerald-400 text-[9px] font-black text-emerald-950">
                {unread.toLocaleString("fa-IR")}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* پنل اعلان‌ها */}
      <Modal open={showNotif} onClose={() => setShowNotif(false)} title={`🔔 اعلان‌ها (${unread.toLocaleString("fa-IR")} جدید)`}>
        <div className="max-h-[60vh] space-y-2.5 overflow-y-auto">
        {myNotifs.length === 0 && <p className="py-6 text-center text-sm text-slate-500">اعلانی نداری.</p>}
        {myNotifs.map((n) => (
          <div
            key={n.id}
            className={cn(
              "flex items-start gap-2.5 rounded-xl border p-3",
              n.read
                ? "border-white/5 bg-white/[0.02] opacity-60"
                : "border-[var(--accent-1)]/30 bg-[var(--accent-1)]/[0.07]"
            )}
          >
              <span className="shrink-0 text-base sm:text-xl">{n.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-[11px] leading-5 text-slate-200 sm:text-xs sm:leading-6">{n.text}</p>
                <p className="mt-0.5 text-[8px] text-slate-500 sm:text-[9px]">{fmtDate(n.at)} {fmtTime(n.at)}</p>
              </div>
              {!n.read && <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />}
            </div>
          ))}
          {unread > 0 && (
            <Btn className="w-full" onClick={() => markAllRead()}>✓ خواندم همه را</Btn>
          )}
        </div>
      </Modal>

      {/* محتوا — ترنزیشن سینمایی بین صفحات */}
      <main className="relative lg:mr-64">
        <div key={page} className="anim-page">
          {children}
          <Footer onNav={onNav} />
        </div>
      </main>
    </div>
  );
}
