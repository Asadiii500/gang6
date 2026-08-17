import { useState } from "react";
import {
  Archive, ArrowDown, ArrowUp, Crown, Download, Pencil, Plus, RefreshCw, Save,
  Search, Settings, Shield, Target, Trash2, Upload, Users, Zap,
} from "lucide-react";
import { cn } from "../utils/cn";
import { useData } from "../context/store";
import { buildRegistry, levelOf, rankAbove, rankMeta } from "../data/types";
import { Avatar, Btn, Card, EmptyState, Field, Input, Modal, PageTitle, RankPill, StatCard, TextArea } from "../components/ui";
import { CountUp } from "../components/effects";

const fa = (n: number) => n.toLocaleString("fa-IR");

/* ─────────────── تب‌های پنل — هر بخش رنگ خودش ─────────────── */
type AdminTab = "users" | "ranks" | "settings" | "quests" | "backup";

const TABS: {
  id: AdminTab;
  label: string;
  icon: typeof Users;
  active: string;
}[] = [
  { id: "users", label: "کاربران", icon: Users, active: "border-emerald-400/50 bg-emerald-400/15 text-emerald-300" },
  { id: "ranks", label: "رنک‌ها", icon: Shield, active: "border-violet-400/50 bg-violet-400/15 text-violet-300" },
  { id: "settings", label: "تنظیمات", icon: Settings, active: "border-sky-400/50 bg-sky-400/15 text-sky-300" },
  { id: "quests", label: "کوئست‌ها", icon: Target, active: "border-amber-400/50 bg-amber-400/15 text-amber-300" },
  { id: "backup", label: "بکاپ", icon: Archive, active: "border-rose-400/50 bg-rose-400/15 text-rose-300" },
];

/* هدر رنگی کارت‌های تنظیمات */
function CardHead({ emoji, title, desc, tone }: { emoji: string; title: string; desc: string; tone: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 border-b border-white/8 px-5 py-3.5", tone)}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-base">{emoji}</span>
      <div className="min-w-0">
        <h3 className="text-sm font-black">{title}</h3>
        <p className="text-[9px] text-slate-500">{desc}</p>
      </div>
    </div>
  );
}

export function AdminPanel() {
  const {
    state, registry, currentUser,
    grantXp, setUserRank, promoteFromQueue,
    addRank, updateRank, deleteRank, moveRank, resetRanks,
    updateSettings, addQuest, deleteQuest, importState,
  } = useData();
  const [tab, setTab] = useState<AdminTab>("users");
  const meR = rankMeta(currentUser!.rank, registry);

  /* ─── حالت کاربران ─── */
  const [q, setQ] = useState("");
  const [rankFilter, setRankFilter] = useState("all");
  const [xpUser, setXpUser] = useState<string | null>(null);
  const [xpAmt, setXpAmt] = useState("");
  const [xpNote, setXpNote] = useState("");

  /* ─── حالت رنک‌ها ─── */
  const [rankEdit, setRankEdit] = useState<string | null>(null);
  const [showNewRank, setShowNewRank] = useState(false);
  const [rLabel, setRLabel] = useState("");
  const [rEmoji, setREmoji] = useState("");
  const [rColor, setRColor] = useState("");
  const [rDesc, setRDesc] = useState("");
  const [rXp, setRXp] = useState("");
  const [rManage, setRManage] = useState(false);

  /* ─── حالت تنظیمات ─── */
  const [sName, setSName] = useState(state.settings.gangName);
  const [sTag, setSTag] = useState(state.settings.gangTag);
  const [sFav, setSFav] = useState(state.settings.favicon);
  const [sTheme, setSTheme] = useState(state.settings.theme);
  const [sAch, setSAch] = useState(String(state.settings.achXp));
  const [sHero, setSHero] = useState(state.settings.texts.heroLine);
  const [sDesc, setSDesc] = useState(state.settings.texts.heroDesc);

  /* ─── حالت کوئست‌ها ─── */
  const [qName, setQName] = useState("");
  const [qXp, setQXp] = useState("");

  const openRankEdit = (id: string) => {
    const r = state.ranks.find((x) => x.id === id);
    if (!r) return;
    setRankEdit(id);
    setRLabel(r.label);
    setREmoji(r.emoji);
    setRColor(r.color);
    setRDesc(r.desc);
    setRXp(String(r.xpReq));
    setRManage(r.manage);
  };

  const users = [...state.users]
    .sort((a, b) => levelOf(b.rank, registry) - levelOf(a.rank, registry) || b.totalXp - a.totalXp)
    .filter((u) => rankFilter === "all" || u.rank === rankFilter)
    .filter((u) => !q.trim() || u.gamertag.includes(q.trim()) || u.username.toLowerCase().includes(q.trim().toLowerCase()));

  const openTickets = state.tickets.filter((t) => t.status !== "closed").length;
  const treasury = state.treasury.filter((t) => !t.status || t.status === "confirmed").reduce((s, t) => s + t.amount, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Settings className="h-5 w-5 text-emerald-300" />}
        title="پنل مدیریت"
        desc={`مدیریت گنگ ${state.settings.gangName} — کاربران، رنک‌ها، تنظیمات، کوئست‌ها و بکاپ`}
      />

      {/* ─── آمار سریع ─── */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <StatCard emoji="👥" value={<CountUp value={state.users.length} />} label="اعضای گنگ" gradient="from-emerald-400 to-teal-600" delay="delay-1" />
        <StatCard emoji="🛡️" value={<CountUp value={state.ranks.length} />} label="رنک" gradient="from-violet-400 to-purple-600" delay="delay-2" />
        <StatCard emoji="🎫" value={<CountUp value={openTickets} />} label="تیکت باز" gradient="from-sky-400 to-blue-600" delay="delay-3" />
        <StatCard emoji="💰" value={<CountUp value={treasury} />} label="موجودی خزانه" gradient="from-amber-400 to-orange-600" delay="delay-4" />
      </div>

      {/* ─── تب‌ها (چسبان + اسکرول افقی در موبایل) ─── */}
      <div className="sticky top-16 z-20 -mx-4 mt-5 border-y border-white/8 bg-page/95 px-3 py-2 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:bg-white/[0.02] sm:px-2.5 lg:top-2">
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] sm:grid sm:grid-cols-5 sm:gap-2 sm:overflow-visible sm:pb-0">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                title={t.label}
                aria-label={t.label}
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-[11px] font-black transition-all sm:h-auto sm:w-auto sm:gap-1.5 sm:px-2.5 sm:py-2.5 sm:text-xs",
                  active ? t.active : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── محتوای تب‌ها ─── */}
      <div key={tab} className="anim-fade-up mt-4 sm:mt-5">
        {/* ═══════ کاربران ═══════ */}
        {tab === "users" && (
          <div className="space-y-3">
            {/* نوار ابزار */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی گیم‌تگ یا نام کاربری..." className="w-full pr-10" />
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={rankFilter}
                  onChange={(e) => setRankFilter(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-white/10 bg-field px-3 text-xs font-bold text-slate-300 outline-none focus:border-emerald-400/50 sm:flex-none"
                >
                  <option value="all">همه رنک‌ها</option>
                  {registry.map((r) => (
                    <option key={r.id} value={r.id}>{r.emoji} {r.label}</option>
                  ))}
                </select>
                <span className="hidden shrink-0 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[10px] font-bold text-slate-500 sm:block">
                  {fa(users.length)} نفر
                </span>
              </div>
            </div>

            {users.length === 0 && <EmptyState emoji="👥" title="کاربری پیدا نشد" desc="عبارت جستجو را عوض کن" />}

            <div className="space-y-2.5">
              {users.map((u) => {
                const ur = rankMeta(u.rank, registry);
                const next = rankAbove(u.rank, registry);
                const manageable = ur.level < meR.level;
                const ready = next && next.xpReq > 0 && u.xp >= next.xpReq && manageable;
                return (
                  <div key={u.id} className="relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] p-4 transition-colors hover:border-white/15">
                    {/* نوار رنگی رنک */}
                    <span className="absolute inset-y-0 right-0 w-[3px] opacity-80" style={{ background: ur.color }} />

                    <div className="flex items-center gap-3">
                      <Avatar name={u.gamertag} src={u.avatar} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="truncate text-sm font-black text-white">{u.gamertag}</p>
                          <RankPill rank={u.rank} registry={registry} small />
                          {ur.manage && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500">
                          <span className="font-bold text-emerald-300">⚡ {fa(u.xp)}</span>
                          <span>🏆 {fa(u.totalXp)} کل</span>
                          {u.verified && <span className="text-cyan-300">✓ تاییدشده</span>}
                        </div>
                        {next && next.xpReq > 0 && (
                          <div className="mt-2 max-w-xs">
                            <div className="flex justify-between text-[8px] text-slate-600">
                              <span>تا {next.emoji} {next.label}</span>
                              <span>{fa(Math.min(u.xp, next.xpReq))} / {fa(next.xpReq)}</span>
                            </div>
                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500 transition-all"
                                style={{ width: `${Math.min(100, (u.xp / next.xpReq) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 rounded-xl border border-white/15 bg-black/30 px-2.5 py-1.5 text-xs font-black text-white" dir="ltr">
                        {fa(ur.level)}
                      </span>
                    </div>

                    {/* اکشن‌ها — فقط برای رنک‌های پایین‌تر از خودم */}
                    {manageable && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3">
                        <Btn
                          variant="outline"
                          className="px-3 py-1.5 text-[11px]"
                          onClick={() => { setXpUser(u.id); setXpAmt(""); setXpNote(""); }}
                        >
                          <Zap className="h-3.5 w-3.5 text-emerald-300" />
                          XP
                        </Btn>
                        {ready && (
                          <Btn variant="neon" className="px-3 py-1.5 text-[11px]" onClick={() => promoteFromQueue(u.id)}>
                            📈 ارتقا
                          </Btn>
                        )}
                        <select
                          value={u.rank}
                          onChange={(e) => setUserRank(u.id, e.target.value)}
                          className="mr-auto h-8 rounded-lg border border-violet-400/25 bg-violet-400/[0.06] px-2 text-[10px] font-bold text-violet-200 outline-none"
                        >
                          {registry.filter((r) => r.level < meR.level).map((r) => (
                            <option key={r.id} value={r.id}>{r.emoji} {r.label}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ═══════ رنک‌ها ═══════ */}
        {tab === "ranks" && (
          <div className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] leading-6 text-slate-500">
                رنک‌ها بر اساس جایگاه (Level) مرتب‌اند — رنگ هر رنک، نوار کناری کارتش است.
              </p>
              <div className="flex gap-2">
                <Btn variant="outline" className="flex-1 sm:flex-none" onClick={resetRanks}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  بازنشانی
                </Btn>
                <Btn
                  className="flex-1 sm:flex-none"
                  onClick={() => { setShowNewRank(true); setRLabel(""); setREmoji("🎖️"); setRColor(""); setRDesc(""); setRXp("100"); setRManage(false); }}
                >
                  <Plus className="h-4 w-4" />
                  رنک جدید
                </Btn>
              </div>
            </div>

            {buildRegistry(state.ranks).map((r) => {
              const count = state.users.filter((u) => u.rank === r.id).length;
              return (
                <div key={r.id} className="relative overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <span className="absolute inset-y-0 right-0 w-[3px]" style={{ background: r.color }} />

                  <div className="flex flex-wrap items-center gap-3">
                    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl border text-xl", r.bg, r.border)}>
                      {r.emoji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-sm font-black" style={{ color: r.color }}>{r.label}</p>
                        <span className="rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[9px] font-bold text-slate-300" dir="ltr">{fa(r.level)}</span>
                        {r.manage && (
                          <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-black text-amber-300">مدیریت</span>
                        )}
                        <span className="text-[9px] text-slate-600">👥 {fa(count)}</span>
                      </div>
                      <p className="mt-1 text-[10px] leading-5 text-slate-500">{r.desc}</p>
                    </div>
                    <div className="shrink-0 text-left">
                      <p className="text-xs font-black text-emerald-300">⚡ {fa(r.xpReq)}</p>
                      <p className="text-[8px] text-slate-600">XP لازم</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3">
                    <div className="flex overflow-hidden rounded-lg border border-white/10">
                      <button onClick={() => moveRank(r.id, "up")} title="بالا" className="grid h-8 w-9 place-items-center text-slate-400 transition-colors hover:bg-white/10 hover:text-white">
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => moveRank(r.id, "down")} title="پایین" className="grid h-8 w-9 place-items-center border-r border-white/10 text-slate-400 transition-colors hover:bg-white/10 hover:text-white">
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <Btn variant="outline" className="px-3 py-1.5 text-[11px]" onClick={() => openRankEdit(r.id)}>
                      <Pencil className="h-3 w-3 text-sky-300" />
                      ویرایش
                    </Btn>
                    <Btn variant="danger" className="px-3 py-1.5 text-[11px]" onClick={() => deleteRank(r.id)}>
                      <Trash2 className="h-3 w-3" />
                      حذف
                    </Btn>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ═══════ تنظیمات ═══════ */}
        {tab === "settings" && (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* هویت گنگ — سبز */}
            <Card className="overflow-hidden">
              <CardHead emoji="🏷️" title="هویت گنگ" desc="نام، تگ، آیکون و تم سایت" tone="bg-emerald-400/[0.06] text-emerald-200" />
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                <Field label="نام گنگ"><Input value={sName} onChange={(e) => setSName(e.target.value)} /></Field>
                <Field label="تگ گنگ"><Input value={sTag} onChange={(e) => setSTag(e.target.value)} dir="ltr" /></Field>
                <Field label="آیکون سایت (ایموجی)"><Input value={sFav} onChange={(e) => setSFav(e.target.value)} /></Field>
                <Field label="تم سایت">
                  <select
                    value={sTheme}
                    onChange={(e) => setSTheme(e.target.value as "green" | "light")}
                    className="w-full rounded-xl border border-white/10 bg-field px-4 py-2.5 text-sm text-white outline-none focus:border-emerald-400/50"
                  >
                    <option value="green">🌙 شب — مشکی سبز</option>
                    <option value="light">☀️ روز — سفید آبی</option>
                  </select>
                </Field>
              </div>
              <div className="px-5 pb-5">
                <Btn className="w-full" onClick={() => updateSettings({ gangName: sName, gangTag: sTag, favicon: sFav, theme: sTheme })}>
                  <Save className="h-4 w-4" />
                  ذخیره هویت گنگ
                </Btn>
              </div>
            </Card>

            {/* سیستم XP — آبی */}
            <Card className="overflow-hidden">
              <CardHead emoji="⚡" title="سیستم XP" desc="جایزه دستاوردها و تنظیمات تجربه" tone="bg-sky-400/[0.06] text-sky-200" />
              <div className="grid gap-3 p-5">
                <Field label="XP هر دستاورد">
                  <Input type="number" value={sAch} onChange={(e) => setSAch(e.target.value)} dir="ltr" />
                </Field>
                <div className="rounded-xl border border-sky-400/20 bg-sky-400/[0.05] px-4 py-3 text-[10px] leading-5 text-sky-200/80">
                  💡 وقتی یکی از اعضا دستاورد جدیدی بگیرد، این مقدار XP به او اضافه می‌شود.
                </div>
                <Btn className="w-full" onClick={() => updateSettings({ achXp: Number(sAch) || 0 })}>
                  <Save className="h-4 w-4" />
                  ذخیره تنظیمات XP
                </Btn>
              </div>
            </Card>

            {/* صفحه ورود — بنفش */}
            <Card className="overflow-hidden lg:col-span-2">
              <CardHead emoji="🏠" title="صفحه ورود" desc="متن‌هایی که تازه‌واردها اول می‌بینند" tone="bg-violet-400/[0.06] text-violet-200" />
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                <Field label="عنوان هیرو"><Input value={sHero} onChange={(e) => setSHero(e.target.value)} /></Field>
                <Field label="توضیح هیرو"><TextArea value={sDesc} onChange={(e) => setSDesc(e.target.value)} className="min-h-[88px]" /></Field>
              </div>
              <div className="px-5 pb-5">
                <Btn className="w-full" onClick={() => updateSettings({ texts: { heroLine: sHero, heroDesc: sDesc } })}>
                  <Save className="h-4 w-4" />
                  ذخیره صفحه ورود
                </Btn>
              </div>
            </Card>
          </div>
        )}

        {/* ═══════ کوئست‌ها ═══════ */}
        {tab === "quests" && (
          <Card className="overflow-hidden">
            <CardHead emoji="🎯" title="کوئست‌های گنگ" desc={`${fa(state.quests.length)} کوئست فعال — با جایزه XP برای اعضا`} tone="bg-amber-400/[0.06] text-amber-200" />
            <div className="p-5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input value={qName} onChange={(e) => setQName(e.target.value)} placeholder="نام کوئست..." className="flex-1" />
                <div className="flex gap-2">
                  <Input value={qXp} onChange={(e) => setQXp(e.target.value)} placeholder="XP" dir="ltr" className="w-24 sm:w-28" />
                  <Btn onClick={() => { if (qName.trim()) { addQuest({ name: qName, xp: Number(qXp) || 0 }); setQName(""); setQXp(""); } }}>
                    <Plus className="h-4 w-4" />
                    افزودن
                  </Btn>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {state.quests.length === 0 && <EmptyState emoji="🎯" title="کوئستی تعریف نشده" desc="اولین کوئست گنگ را اضافه کن" />}
                {state.quests.map((quest) => (
                  <div key={quest.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3">
                    <span className="text-lg">🎯</span>
                    <p className="min-w-0 flex-1 truncate text-xs font-black text-white">{quest.name}</p>
                    <span className="shrink-0 rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-black text-amber-300">⚡ {fa(quest.xp)}</span>
                    <button onClick={() => deleteQuest(quest.id)} className="shrink-0 rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-rose-500/10 hover:text-rose-300">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* ═══════ بکاپ ═══════ */}
        {tab === "backup" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="overflow-hidden">
              <CardHead emoji="📦" title="خروجی بکاپ" desc="کل دیتای گنگ به صورت JSON" tone="bg-rose-400/[0.06] text-rose-200" />
              <div className="p-5">
                <p className="text-[11px] leading-6 text-slate-500">
                  کاربران، رنک‌ها، تیکت‌ها، خزانه و همه چیز — دانلود کن و جای دیگری بازیابی کن.
                </p>
                <a
                  href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(state))}`}
                  download={`${state.settings.gangName}-backup.json`}
                  className="mt-4 block"
                >
                  <Btn className="w-full">
                    <Download className="h-4 w-4" />
                    دانلود بکاپ
                  </Btn>
                </a>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <CardHead emoji="📥" title="بازیابی بکاپ" desc="جایگزینی دیتا با فایل قبلی" tone="bg-cyan-400/[0.06] text-cyan-200" />
              <div className="p-5">
                <p className="text-[11px] leading-6 text-slate-500">فایل JSON بکاپ را انتخاب کن — دیتای فعلی جایگزین می‌شود.</p>
                <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-400/30 bg-cyan-400/[0.04] px-4 py-6 text-xs font-bold text-cyan-300 transition-colors hover:bg-cyan-400/10">
                  <Upload className="h-4 w-4" />
                  انتخاب فایل بکاپ
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => importState(String(reader.result));
                      reader.readAsText(f);
                    }}
                  />
                </label>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* ─── مودال XP ─── */}
      <Modal open={!!xpUser} onClose={() => setXpUser(null)} title="اعطای XP ⚡">
        <div className="space-y-3">
          <Field label="مقدار XP (منفی = کم کردن)">
            <Input type="number" value={xpAmt} onChange={(e) => setXpAmt(e.target.value)} placeholder="مثلاً: 50" dir="ltr" />
          </Field>
          <Field label="توضیح"><Input value={xpNote} onChange={(e) => setXpNote(e.target.value)} placeholder="مثلاً: شرکت در عملیات" /></Field>
          <Btn
            className="w-full"
            onClick={() => {
              if (xpUser && xpAmt && !isNaN(Number(xpAmt))) grantXp(xpUser, Number(xpAmt), xpNote);
              setXpUser(null);
            }}
          >
            ثبت XP
          </Btn>
        </div>
      </Modal>

      {/* ─── مودال ویرایش/ساخت رنک ─── */}
      <Modal open={!!rankEdit || showNewRank} onClose={() => { setRankEdit(null); setShowNewRank(false); }} title={rankEdit ? "ویرایش رنک" : "رنک جدید 👑"} wide>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نام رنک"><Input value={rLabel} onChange={(e) => setRLabel(e.target.value)} /></Field>
            <Field label="ایموجی"><Input value={rEmoji} onChange={(e) => setREmoji(e.target.value)} /></Field>
            <Field label="رنگ (HEX)"><Input value={rColor} onChange={(e) => setRColor(e.target.value)} dir="ltr" /></Field>
            <Field label="XP لازم برای ارتقا به این رنک"><Input type="number" value={rXp} onChange={(e) => setRXp(e.target.value)} dir="ltr" /></Field>
          </div>
          <Field label="توضیح"><TextArea value={rDesc} onChange={(e) => setRDesc(e.target.value)} /></Field>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={rManage} onChange={(e) => setRManage(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
            دسترسی مدیریت
          </label>
          <Btn
            className="w-full"
            onClick={() => {
              if (rankEdit) updateRank(rankEdit, { label: rLabel, emoji: rEmoji, color: rColor, desc: rDesc, xpReq: Number(rXp) || 0, manage: rManage });
              else addRank({ label: rLabel, emoji: rEmoji, color: rColor, desc: rDesc, xpReq: Number(rXp) || 0, manage: rManage });
              setRankEdit(null);
              setShowNewRank(false);
            }}
          >
            ذخیره رنک
          </Btn>
        </div>
      </Modal>
    </div>
  );
}
