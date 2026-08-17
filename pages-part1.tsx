import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  Activity, Bell, Boxes, CalendarDays, ChevronLeft, MessageSquare, Pin, Plus, Search, Send, Shield,
  Sparkles, Sword, Ticket as TicketIcon, Trophy, Users, Wallet, Zap,
} from "lucide-react";
import { cn } from "../utils/cn";
import { useData } from "../context/store";
import {
  ITEM_CATEGORIES, ITEM_EMOJIS, TICKET_TYPES, canViewGang, getCategory, getTicketStatus,
  getTicketType, levelOf, rankMeta, rankAbove, type ChatMessage, type ItemCategory,
  type PageId, type TicketStatus, type TicketType,
} from "../data/types";
import { Avatar, Badge, Btn, Card, EmptyState, Field, Input, Modal, PageTitle, RankPill, StatCard, TextArea } from "../components/ui";
import { CountUp, GlitchText, Reveal, Spotlight, TickerTape, Tilt } from "../components/effects";

const fmtFa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

/* ═══════════════ داشبورد ═══════════════ */
export function Dashboard({ onNav }: { onNav: (p: PageId) => void }) {
  const { state, currentUser, registry, fmtDate, userName } = useData();
  const me = rankMeta(currentUser!.rank, registry);
  const pinned = state.announcements.filter((a) => a.pinned).slice(0, 2);
  const upcoming = state.events.filter((e) => e.date > Date.now()).slice(0, 3);
  const openTickets = state.tickets.filter((t) => t.status !== "closed").length;
  const treasuryTotal = state.treasury.filter((t) => !t.status || t.status === "confirmed").reduce((s, t) => s + t.amount, 0);
  const myPunishments = state.punishments.filter((p) => p.userId === currentUser!.id && p.active && (p.expiresAt === null || p.expiresAt > Date.now()));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* تیکر‌تاپ گنگ */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-white/8 bg-black/30">
        <TickerTape
          items={[
            `🏴 ${state.settings.gangName.toUpperCase()} — FAMILY FIRST`,
            "⚡ NO TRUST, NO FEAR",
            "💰 POWER & LOYALTY",
            "🎯 OPERATIONS EVERY WEEK",
            "👑 RESPECT THE CODE",
          ]}
        />
      </div>

      {/* خوش‌آمد */}
      <div className="anim-fade-up flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={currentUser!.gamertag} size="lg" src={currentUser!.avatar} />
          <div>
            <h1 className="text-xl font-black text-white sm:text-2xl">
              سلام، <span className="text-neon">{currentUser!.gamertag}</span> 👋
            </h1>
            <div className="mt-1.5 flex items-center gap-2">
              <RankPill rank={currentUser!.rank} registry={registry} small />
              <span className="text-[11px] font-bold text-emerald-300">⚡ {fmtFa(currentUser!.xp)} XP</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <GlitchText text={state.settings.gangName} className="text-xs" />
          <span>·</span>
          <span>به خانواده خوش اومدی</span>
        </div>
      </div>

      {/* پانیشمنت فعال من */}
      {myPunishments.length > 0 && (
        <div className="anim-fade-up mt-6 space-y-2">
          {myPunishments.map((p) => (
            <div key={p.id} className="rounded-2xl border border-rose-400/30 bg-rose-400/[0.07] px-4 py-3 text-xs leading-6 text-rose-200">
              ⚖️ پانیشمنت فعال: <b>{p.type === "mute" ? "میوت" : p.type === "ban" ? "بن" : "اخطار"}</b> — {p.reason}
              {p.expiresAt ? ` (تا ${fmtDate(p.expiresAt)})` : ""}
            </div>
          ))}
        </div>
      )}

      {/* آمار — شمارنده زنده */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard emoji="👥" value={<CountUp value={state.users.length} />} label="عضو گنگ" gradient="from-emerald-400 to-teal-600" delay="delay-1" />
        <StatCard emoji="🎯" value={<CountUp value={state.missions.filter((m) => m.status === "upcoming").length} />} label="عملیات فعال" gradient="from-sky-400 to-blue-600" delay="delay-2" />
        <StatCard emoji="💰" value={<CountUp value={treasuryTotal} />} label="موجودی خزانه" gradient="from-amber-400 to-orange-600" delay="delay-3" />
        <StatCard emoji="🎫" value={<CountUp value={openTickets} />} label="تیکت باز" gradient="from-violet-400 to-purple-600" delay="delay-4" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* اعلان‌های پین‌شده */}
        <div className="space-y-4 lg:col-span-2">
          {pinned.length > 0 && (
            <div className="space-y-3">
              <h2 className="flex items-center gap-2 text-sm font-black text-white">
                <Pin className="h-4 w-4 text-amber-300" />
                اعلان‌های مهم
              </h2>
              {pinned.map((a) => (
                <Card key={a.id} className="anim-fade-up border-amber-400/20 bg-gradient-to-l from-amber-400/[0.06] via-transparent to-transparent p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-black text-white">{a.title}</h3>
                    <span className="shrink-0 text-[10px] text-slate-500">{fmtDate(a.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-7 text-slate-400">{a.body}</p>
                  <p className="mt-3 text-[10px] font-bold text-slate-500">— {userName(a.authorId)}</p>
                </Card>
              ))}
            </div>
          )}

          {/* دسترسی سریع */}
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black text-white">
              <Zap className="h-4 w-4 text-emerald-300" />
              دسترسی سریع
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { id: "chat" as PageId, emoji: "💬", label: "چت گنگ" },
                { id: "tickets" as PageId, emoji: "🎫", label: "تیکت‌ها" },
                { id: "arsenal" as PageId, emoji: "📦", label: "انبار گنگ" },
                { id: "missions" as PageId, emoji: "🎯", label: "عملیات‌ها" },
              ]
                .filter((q) => canViewGang(currentUser!.rank, registry) || q.id === "tickets")
                .map((q) => (
                <button
                  key={q.id}
                  onClick={() => onNav(q.id)}
                  className="glass anim-fade-up rounded-2xl p-4 text-center transition-all hover:-translate-y-0.5 hover:border-emerald-400/40"
                >
                  <span className="text-2xl">{q.emoji}</span>
                  <p className="mt-1.5 text-xs font-black text-slate-200">{q.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* فعالیت اخیر */}
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black text-white">
              <Activity className="h-4 w-4 text-cyan-300" />
              فعالیت‌های اخیر گنگ
            </h2>
            <div className="mt-3 space-y-2">
              {state.activity.slice(0, 6).map((a, i) => (
                <Reveal key={a.id} delay={Math.min(i * 50, 250)}>
                <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3">
                  <span className="text-lg">{a.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[12px] leading-6 text-slate-300">{a.text}</p>
                    <p className="mt-0.5 text-[9px] text-slate-500">{fmtDate(a.at)}</p>
                  </div>
                </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>

        {/* ستون کناری */}
        <div className="space-y-6">
          {/* رنک من */}
          <Card className="anim-fade-up relative overflow-hidden p-5">
            <div className="pointer-events-none absolute -left-8 -top-8 text-[90px] opacity-10">{me.emoji}</div>
            <p className="text-xs font-bold text-slate-500">رنک فعلی تو</p>
            <div className="mt-3">
              <RankPill rank={currentUser!.rank} registry={registry} />
            </div>
            <p className="mt-3 text-[11px] leading-6 text-slate-500">{me.desc}</p>
            {me.manage && <p className="mt-2 text-[10px] font-bold text-amber-300">🔑 دسترسی مدیریت داری</p>}
          </Card>

          {/* رویدادهای پیش‌رو */}
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black text-white">
              <CalendarDays className="h-4 w-4 text-fuchsia-300" />
              رویدادهای پیش‌رو
            </h2>
            <div className="mt-3 space-y-2">
              {upcoming.length === 0 && <EmptyState emoji="🗓️" title="رویدادی ثبت نشده" />}
              {upcoming.map((e, i) => (
                <Reveal key={e.id} delay={Math.min(i * 60, 240)}>
                <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3">
                  <span className="text-xl">{e.emoji}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-white">{e.title}</p>
                    <p className="mt-0.5 text-[10px] leading-5 text-slate-500">{e.desc}</p>
                    <p className="mt-1 text-[9px] font-bold text-emerald-300">{fmtDate(e.date)}</p>
                  </div>
                </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* برترین‌های هفته */}
          <div>
            <h2 className="flex items-center gap-2 text-sm font-black text-white">
              <Trophy className="h-4 w-4 text-amber-300" />
              برترین‌های گنگ
            </h2>
            <div className="mt-3 space-y-2">
              {[...state.users].sort((a, b) => b.totalXp - a.totalXp).slice(0, 3).map((u, i) => (
                <Reveal key={u.id} delay={Math.min(i * 70, 210)}>
                <div className="flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3">
                  <span className="text-lg">{["🥇", "🥈", "🥉"][i]}</span>
                  <Avatar name={u.gamertag} size="sm" src={u.avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-black text-white">{u.gamertag}</p>
                    <p className="text-[9px] text-slate-500">{fmtFa(u.totalXp)} XP کل</p>
                  </div>
                </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ اعضا ═══════════════ */
export function Members() {
  const { state, registry, currentUser, fmtDate, grantXp, promoteFromQueue } = useData();
  const [q, setQ] = useState("");
  const [xpUser, setXpUser] = useState<string | null>(null);
  const [xpAmt, setXpAmt] = useState("");
  const [xpNote, setXpNote] = useState("");
  const meR = rankMeta(currentUser!.rank, registry);

  const sorted = [...state.users].sort((a, b) => levelOf(b.rank, registry) - levelOf(a.rank, registry) || b.totalXp - a.totalXp);
  const list = sorted.filter((u) => {
    const r = rankMeta(u.rank, registry);
    return u.gamertag.includes(q.trim()) || u.username.includes(q.trim()) || r.label.toLowerCase().includes(q.trim().toLowerCase());
  });

  const target = xpUser ? state.users.find((u) => u.id === xpUser) : null;
  const nextRank = target ? rankAbove(target.rank, registry) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Users className="h-5 w-5 text-emerald-300" />}
        title="اعضای گنگ"
        desc={`${fmtFa(state.users.length)} نفر در خانواده ${state.settings.gangName}`}
        action={
          <div className="relative">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی عضو..." className="w-48 pr-9 sm:w-64" />
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((u, i) => {
          const r = rankMeta(u.rank, registry);
          const next = rankAbove(u.rank, registry);
          const ready = next && next.xpReq > 0 && u.xp >= next.xpReq && levelOf(u.rank, registry) < meR.level;
          return (
            <Reveal key={u.id} delay={Math.min(i * 60, 300)} className="h-full">
            <Tilt className="h-full">
              <Spotlight className="h-full p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={u.gamertag} src={u.avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-white">{u.gamertag}</p>
                    <p className="text-[10px] text-slate-500" dir="ltr">@{u.username}</p>
                  </div>
                  {u.verified && <span title="تاییدشده">✅</span>}
                </div>
                <div className="mt-3">
                  <RankPill rank={u.rank} registry={registry} small />
                </div>
                <p className="mt-3 line-clamp-2 text-[11px] leading-6 text-slate-400">{u.bio}</p>
                <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
                  <div className="flex items-center gap-3 text-[10px] text-slate-500">
                    <span>⚡ {fmtFa(u.xp)} XP</span>
                    <span>🏆 {fmtFa(u.totalXp)} کل</span>
                  </div>
                  <span className="text-[9px] text-slate-600">آخرین: {u.lastSeen ? fmtDate(u.lastSeen) : fmtDate(u.joinedAt)}</span>
                </div>

                {/* نوار پیشرفت رنک */}
                {next && next.xpReq > 0 && (
                  <div className="mt-3">
                    <div className="flex justify-between text-[9px] text-slate-500">
                      <span>تا {next.label}</span>
                      <span>{fmtFa(Math.min(u.xp, next.xpReq))} / {fmtFa(next.xpReq)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500 transition-all" style={{ width: `${Math.min(100, (u.xp / next.xpReq) * 100)}%` }} />
                    </div>
                  </div>
                )}

                {meR.manage && levelOf(u.rank, registry) < meR.level && (
                  <div className="mt-3 flex gap-2">
                    <Btn variant="outline" className="flex-1 px-2 py-1.5 text-[11px]" onClick={() => { setXpUser(u.id); setXpAmt(""); setXpNote(""); }}>
                      ⚡ XP
                    </Btn>
                    {ready && (
                      <Btn variant="neon" className="flex-1 px-2 py-1.5 text-[11px]" onClick={() => promoteFromQueue(u.id)}>
                        📈 ارتقا
                      </Btn>
                    )}
                  </div>
                )}
              </Spotlight>
            </Tilt>
            </Reveal>
          );
        })}
      </div>

      {/* مودال XP */}
      <Modal open={!!xpUser} onClose={() => setXpUser(null)} title={target ? `اعطای XP به ${target.gamertag}` : "اعطای XP"}>
        <div className="space-y-3">
          {target && nextRank && nextRank.xpReq > 0 && (
            <p className="rounded-xl border border-sky-400/20 bg-sky-400/[0.06] px-4 py-2.5 text-[11px] leading-6 text-sky-200">
              XP فعلی: {fmtFa(target.xp)} — نیاز برای «{nextRank.label}»: {fmtFa(nextRank.xpReq)}
            </p>
          )}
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
    </div>
  );
}

/* ═══════════════ انجمن ═══════════════ */
export function Community() {
  const { state, currentUser, registry, fmtDate, userName, addAnnouncement, deleteAnnouncement, togglePin, addEvent } = useData();
  const meR = rankMeta(currentUser!.rank, registry);
  const [showAnn, setShowAnn] = useState(false);
  const [aTitle, setATitle] = useState("");
  const [aBody, setABody] = useState("");
  const [aPin, setAPin] = useState(false);
  const [showEv, setShowEv] = useState(false);
  const [eTitle, setETitle] = useState("");
  const [eDesc, setEDesc] = useState("");
  const [eEmoji, setEEmoji] = useState("📅");
  const [eDate, setEDate] = useState("");

  const anns = [...state.announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
  const events = [...state.events].sort((a, b) => a.date - b.date);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Bell className="h-5 w-5 text-emerald-300" />}
        title="انجمن گنگ"
        desc="اعلان‌ها، رویدادها و قرارهای خانواده"
        action={meR.manage && (
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => { setShowEv(true); setETitle(""); setEDesc(""); setEDate(""); }}>📅 رویداد</Btn>
            <Btn onClick={() => { setShowAnn(true); setATitle(""); setABody(""); setAPin(false); }}><Plus className="h-4 w-4" /> اعلان جدید</Btn>
          </div>
        )}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* اعلان‌ها */}
        <div className="space-y-3">
          <h2 className="text-sm font-black text-white">📢 اعلان‌های گنگ</h2>
          {anns.length === 0 && <EmptyState emoji="📢" title="هنوز اعلانی منتشر نشده" />}
          {anns.map((a, i) => (
            <Card key={a.id} className={cn("anim-fade-up p-5", a.pinned && "border-amber-400/25")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {a.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                    <h3 className="text-sm font-black text-white">{a.title}</h3>
                  </div>
                  <p className="mt-2 text-[13px] leading-7 text-slate-400">{a.body}</p>
                  <p className="mt-3 text-[10px] text-slate-500">
                    {userName(a.authorId)} · {fmtDate(a.createdAt)}
                  </p>
                </div>
                {meR.manage && (
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => togglePin(a.id)} title="سنجاق" className="rounded-lg p-1.5 text-slate-500 hover:bg-white/10 hover:text-amber-300">
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => deleteAnnouncement(a.id)} title="حذف" className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300">
                      ✕
                    </button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* رویدادها */}
        <div className="space-y-3">
          <h2 className="text-sm font-black text-white">🗓️ رویدادهای پیش‌رو</h2>
          {events.length === 0 && <EmptyState emoji="🗓️" title="رویدادی ثبت نشده" />}
          {events.map((e, i) => (
            <Card key={e.id} className={cn("anim-fade-up p-5", e.date < Date.now() && "opacity-50")}>
              <div className="flex items-start gap-3">
                <span className="text-3xl">{e.emoji}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-white">{e.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-7 text-slate-400">{e.desc}</p>
                  <p className="mt-2 text-[11px] font-bold text-emerald-300">📅 {fmtDate(e.date)}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* مودال اعلان */}
      <Modal open={showAnn} onClose={() => setShowAnn(false)} title="اعلان جدید 📢" wide>
        <div className="space-y-4">
          <Field label="عنوان"><Input value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="مثلاً: قوانین جدید" /></Field>
          <Field label="متن"><TextArea value={aBody} onChange={(e) => setABody(e.target.value)} placeholder="متن اعلان..." /></Field>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={aPin} onChange={(e) => setAPin(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
            سنجاق به بالای لیست
          </label>
          <Btn className="w-full" onClick={() => { if (aTitle.trim()) { addAnnouncement({ title: aTitle, body: aBody, pinned: aPin }); setShowAnn(false); } }}>
            منتشر کن
          </Btn>
        </div>
      </Modal>

      {/* مودال رویداد */}
      <Modal open={showEv} onClose={() => setShowEv(false)} title="رویداد جدید 🗓️" wide>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="عنوان"><Input value={eTitle} onChange={(e) => setETitle(e.target.value)} placeholder="مثلاً: قرار هفتگی" /></Field>
            <Field label="ایموجی"><Input value={eEmoji} onChange={(e) => setEEmoji(e.target.value)} /></Field>
          </div>
          <Field label="توضیح"><TextArea value={eDesc} onChange={(e) => setEDesc(e.target.value)} /></Field>
          <Field label="تاریخ (شمسی)"><Input value={eDate} onChange={(e) => setEDate(e.target.value)} placeholder="مثلاً: ۱۴۰۴/۰۵/۲۰" /></Field>
          <Btn className="w-full" onClick={() => { if (eTitle.trim()) { addEvent({ title: eTitle, desc: eDesc, emoji: eEmoji, date: Date.now() + 2 * 86400000 }); setShowEv(false); } }}>
            ثبت رویداد
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ═══════════════ چت گنگ ═══════════════ */

/** هایلایت تگ‌ها (عضو/رنک) داخل متن پیام */
function ChatText({ text, mentions }: { text: string; mentions?: ChatMessage["mentions"] }) {
  if (!mentions || mentions.length === 0) return <>{text}</>;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = mentions.map((m) => esc(m.label)).join("|");
  const parts = text.split(new RegExp(`@(${pattern})`));
  return (
    <>
      {parts.map((p, i) => {
        const m = mentions.find((x) => x.label === p);
        if (m) {
          return (
            <span
              key={i}
              className={cn(
                "mx-0.5 rounded-md px-1 py-0.5 font-black",
                m.kind === "rank" ? "bg-amber-400/15 text-amber-300" : "bg-cyan-400/15 text-cyan-300"
              )}
            >
              @{p}
            </span>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export function Chat() {
  const { state, currentUser, registry, sendMessage, fmtTime } = useData();
  const [text, setText] = useState("");
  const [mentions, setMentions] = useState<{ kind: "user" | "rank"; id: string; label: string }[]>([]);
  const [pickOpen, setPickOpen] = useState(false);
  const [query, setQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const myPun = state.punishments.find(
    (p) => p.userId === currentUser!.id && p.active && p.type !== "warn" && (p.expiresAt === null || p.expiresAt > Date.now())
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.messages.length]);

  /* 🔍 کاندیداهای تگ — اعضا + رنک‌ها */
  const userCands = state.users
    .filter(
      (u) =>
        u.id !== currentUser!.id &&
        (!query || u.gamertag.includes(query) || u.username.toLowerCase().includes(query.toLowerCase()))
    )
    .slice(0, 6);
  const rankCands = registry
    .filter((r) => !query || r.label.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 4);

  const onChange = (v: string) => {
    setText(v);
    const at = v.lastIndexOf("@");
    const q = at >= 0 ? v.slice(at + 1) : "";
    if (at >= 0 && !q.includes(" ") && !q.includes("\n")) {
      setQuery(q);
      setPickOpen(true);
    } else {
      setPickOpen(false);
    }
  };

  const pick = (c: { kind: "user" | "rank"; id: string; label: string }) => {
    const at = text.lastIndexOf("@");
    const before = at >= 0 ? text.slice(0, at) : text;
    setText(`${before}@${c.label} `);
    setMentions((m) => [...m, c]);
    setPickOpen(false);
    inputRef.current?.focus();
  };

  const send = () => {
    if (!text.trim()) return;
    sendMessage(text, mentions.map((m) => ({ kind: m.kind, id: m.id, label: m.label })));
    setText("");
    setMentions([]);
    setPickOpen(false);
  };

  const hasCands = pickOpen && (userCands.length > 0 || rankCands.length > 0);

  return (
    <div className="mx-auto flex h-[calc(100vh-6rem)] max-w-4xl flex-col px-4 py-6 sm:px-6">
      <PageTitle
        icon={<MessageSquare className="h-5 w-5 text-emerald-300" />}
        title="چت گنگ"
        desc={`${fmtFa(state.messages.length)} پیام — فقط اعضای رسمی (Soldier به بالا) دسترسی دارند`}
      />

      {/* پیام‌ها */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded-3xl border border-white/5 bg-white/[0.02] p-4">
        {state.messages.slice(-100).map((m) => {
          const u = state.users.find((x) => x.id === m.userId);
          const mine = m.userId === currentUser!.id;
          return (
            <div key={m.id} className={cn("flex items-start gap-3", mine && "flex-row-reverse")}>
              <Avatar name={u?.gamertag ?? "؟"} size="sm" src={u?.avatar} />
              <div className={cn("max-w-[75%]", mine && "text-left")}>
                <div className={cn("flex items-baseline gap-2", mine && "flex-row-reverse")}>
                  <span className={cn("text-xs font-black", mine ? "text-emerald-300" : "text-white")}>
                    {u?.gamertag}
                  </span>
                  {u && <RankPill rank={u.rank} registry={registry} small />}
                  <span className="text-[9px] text-slate-600">{fmtTime(m.at)}</span>
                </div>
                <div
                  className={cn(
                    "mt-1.5 inline-block rounded-2xl px-4 py-2.5 text-[13px] leading-7",
                    mine
                      ? "rounded-tl-md bg-gradient-to-l from-emerald-500/20 to-teal-500/20 text-ink"
                      : "rounded-tr-md bg-white/[0.06] text-slate-200"
                  )}
                >
                  <ChatText text={m.text} mentions={m.mentions} />
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* ورودی + منشن */}
      <div className="relative mt-3">
        {hasCands && (
          <div className="absolute bottom-full right-0 left-0 z-20 mb-2 overflow-hidden rounded-2xl border border-emerald-400/25 bg-modal shadow-2xl">
            <p className="flex items-center gap-1.5 border-b border-white/10 bg-white/[0.02] px-3 py-2 text-[10px] font-black text-slate-400">
              @ تگ کردن — عضو یا رنک
            </p>
            <div className="max-h-48 overflow-y-auto p-1.5">
              {rankCands.map((r) => (
                <button
                  key={`r-${r.id}`}
                  onClick={() => pick({ kind: "rank", id: r.id, label: `${r.level} | ${r.label}` })}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-xs font-black text-amber-300 transition-colors hover:bg-amber-400/10"
                >
                  <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-md bg-amber-400/15 px-1.5 font-mono text-[11px] font-black text-amber-300" dir="ltr">
                    {r.level.toLocaleString("fa-IR")}
                  </span>
                  <span dir="ltr">|</span>
                  <span className="truncate" dir="ltr">{r.label}</span>
                  <span className="mr-auto shrink-0 text-[9px] font-bold text-slate-500">همه {r.label}ها</span>
                </button>
              ))}
              {userCands.map((u) => (
                <button
                  key={`u-${u.id}`}
                  onClick={() => pick({ kind: "user", id: u.id, label: u.gamertag })}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-right text-xs font-bold text-slate-200 transition-colors hover:bg-white/[0.06]"
                >
                  <Avatar name={u.gamertag} size="sm" src={u.avatar} />
                  {u.gamertag}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={text}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={myPun ? (myPun.type === "ban" ? "🔇 بن شدی — نمی‌تونی بنویسی" : "🔇 میوت شدی — تا پایان سکوت نمی‌تونی بنویسی") : "پیامت رو بنویس... برای تگ زدن @ رو بزن"}
            disabled={!!myPun}
            className="flex-1"
          />
          <Btn onClick={send} disabled={!!myPun || !text.trim()}>
            <Send className="h-4 w-4" />
          </Btn>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════ تیکت‌ها ═══════════════ */
export function Tickets() {
  const { state, currentUser, registry, addTicket, setTicketStatus, userName, fmtDate, fmtTime } = useData();
  const meR = rankMeta(currentUser!.rank, registry);
  const [filter, setFilter] = useState<"all" | "mine">(meR.manage ? "all" : "mine");
  const [showNew, setShowNew] = useState(false);
  const [tType, setTType] = useState<TicketType>("promo");
  const [tTitle, setTTitle] = useState("");
  const [tBody, setTBody] = useState("");
  const [detail, setDetail] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const list = state.tickets
    .filter((t) => filter === "all" || t.userId === currentUser!.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  const open = detail ? state.tickets.find((t) => t.id === detail) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<TicketIcon className="h-5 w-5 text-emerald-300" />}
        title="تیکت‌ها"
        desc="درخواست، شکایت، پیشنهاد و درخواست ارتقا"
        action={
          <div className="flex gap-2">
            {meR.manage && (
              <div className="flex overflow-hidden rounded-xl border border-white/10">
                {(["all", "mine"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn("px-3 py-2 text-xs font-bold transition-colors", filter === f ? "bg-emerald-400/15 text-emerald-300" : "text-slate-400 hover:text-white")}
                  >
                    {f === "all" ? "همه" : "مال من"}
                  </button>
                ))}
              </div>
            )}
            <Btn onClick={() => { setShowNew(true); setTType("promo"); setTTitle(""); setTBody(""); }}>
              <Plus className="h-4 w-4" />
              تیکت جدید
            </Btn>
          </div>
        }
      />

      <div className="space-y-3">
        {list.length === 0 && <EmptyState emoji="🎫" title="تیکتی ثبت نشده" desc="اولین تیکتت رو ثبت کن!" />}
        {list.map((t, i) => {
          const tt = getTicketType(t.type);
          const ts = getTicketStatus(t.status);
          const replies = t.replies.length;
          return (
            <Reveal key={t.id} delay={Math.min(i * 50, 250)}>
            <Card className="cursor-pointer p-5 transition-all hover:border-emerald-400/30">
              <div onClick={() => setDetail(t.id)}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="text-xl">{tt.emoji}</span>
                    <h3 className="truncate text-sm font-black text-white">{t.title}</h3>
                  </div>
                  <span className={cn("shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-bold", ts.cls)}>{ts.label}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-[12px] leading-7 text-slate-400">{t.body}</p>
                <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
                  <span>✍️ {userName(t.userId)} · {tt.label}</span>
                  <span className="flex items-center gap-3">
                    <span>💬 {fmtFa(replies)}</span>
                    <span>{fmtDate(t.createdAt)}</span>
                  </span>
                </div>
              </div>
            </Card>
            </Reveal>
          );
        })}
      </div>

      {/* مودال تیکت جدید */}
      <Modal open={showNew} onClose={() => setShowNew(false)} title="تیکت جدید 🎫" wide>
        <div className="space-y-4">
          <Field label="نوع تیکت">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TICKET_TYPES.map((tp) => (
                <button
                  key={tp.id}
                  onClick={() => setTType(tp.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-xs font-bold transition-all",
                    tType === tp.id ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" : "border-white/10 text-slate-400 hover:border-white/25"
                  )}
                >
                  {tp.emoji} {tp.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="عنوان"><Input value={tTitle} onChange={(e) => setTTitle(e.target.value)} placeholder="موضوع کوتاه" /></Field>
          <Field label="متن تیکت"><TextArea value={tBody} onChange={(e) => setTBody(e.target.value)} placeholder="کامل توضیح بده..." /></Field>
          <Btn className="w-full" onClick={() => { if (tTitle.trim()) { addTicket({ type: tType, title: tTitle, body: tBody }); setShowNew(false); } }}>
            ثبت تیکت
          </Btn>
        </div>
      </Modal>

      {/* مودال جزئیات تیکت */}
      <Modal open={!!open} onClose={() => { setDetail(null); setReply(""); }} title={open ? `🎫 ${open.title}` : ""} wide>
        {open && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
              <span className="text-base">{getTicketType(open.type).emoji}</span>
              <span>{getTicketType(open.type).label}</span>
              <span>·</span>
              <span>✍️ {userName(open.userId)}</span>
              <span>·</span>
              <span>{fmtDate(open.createdAt)} {fmtTime(open.createdAt)}</span>
              <span className={cn("rounded-full border px-2.5 py-0.5 font-bold", getTicketStatus(open.status).cls)}>
                {getTicketStatus(open.status).label}
              </span>
            </div>
            <p className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 text-[13px] leading-7 text-slate-300">{open.body}</p>

            {open.replies.length > 0 && (
              <div className="space-y-2">
                {open.replies.map((r, i) => (
                  <div key={i} className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.04] p-3.5">
                    <p className="text-[10px] font-black text-emerald-300">{userName(r.byId)} · {fmtDate(r.at)} {fmtTime(r.at)}</p>
                    <p className="mt-1 text-[12px] leading-6 text-slate-300">{r.text}</p>
                  </div>
                ))}
              </div>
            )}

            {open.status !== "closed" && (
              <div className="flex gap-2">
                <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="پاسخ..." className="flex-1" />
                <Btn variant="neon" onClick={() => { if (reply.trim()) { setTicketStatus(open.id, open.status === "open" ? "in_progress" : open.status, reply); setReply(""); } }}>
                  پاسخ
                </Btn>
              </div>
            )}
            {meR.manage && open.status !== "closed" && (
              <div className="flex gap-2">
                <Btn variant="outline" className="flex-1" onClick={() => setTicketStatus(open.id, "in_progress")}>🔍 در حال بررسی</Btn>
                <Btn variant="danger" className="flex-1" onClick={() => { setTicketStatus(open.id, "closed"); setDetail(null); }}>بستن تیکت</Btn>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ═══════════════ انبار گنگ ═══════════════ */
export function Arsenal() {
  const { state, currentUser, registry, addItem, updateItemQty } = useData();
  const meR = rankMeta(currentUser!.rank, registry);
  const [cat, setCat] = useState<ItemCategory | "all">("all");
  const [showAdd, setShowAdd] = useState(false);
  const [iName, setIName] = useState("");
  const [iCat, setICat] = useState<ItemCategory>("weapon");
  const [iEmoji, setIEmoji] = useState("🔫");
  const [iRank, setIRank] = useState("recruit");
  const [iQty, setIQty] = useState("1");
  const [iDesc, setIDesc] = useState("");

  const list = state.items.filter((i) => cat === "all" || i.category === cat);
  const myLvl = levelOf(currentUser!.rank, registry);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Boxes className="h-5 w-5 text-emerald-300" />}
        title="انبار گنگ"
        desc={`${fmtFa(state.items.length)} آیتم مشترک خانواده`}
        action={meR.manage && (
          <Btn onClick={() => { setShowAdd(true); setIName(""); setIDesc(""); }}>
            <Plus className="h-4 w-4" />
            آیتم جدید
          </Btn>
        )}
      />

      {/* فیلتر دسته‌بندی */}
      <div className="mb-5 flex flex-wrap gap-2">
        {ITEM_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all",
              cat === c.id ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25"
            )}
          >
            {c.emoji} {c.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.length === 0 && <div className="sm:col-span-2 lg:col-span-3"><EmptyState emoji="📦" title="آیتمی در این دسته نیست" /></div>}
        {list.map((i, idx) => {
          const minR = rankMeta(i.minRank, registry);
          const locked = myLvl < minR.level;
          return (
            <Reveal key={i.id} delay={Math.min(idx * 50, 250)}>
            <Card className={cn("relative overflow-hidden p-5", locked && "opacity-60")}>
              <div className="flex items-start gap-3">
                <span className="text-4xl">{i.emoji}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-black text-white">{i.name}</h3>
                  <Badge className="mt-1.5 px-2 py-0.5 text-[9px]">{getCategory(i.category).emoji} {getCategory(i.category).label}</Badge>
                </div>
                <span className="shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-black text-white">
                  {fmtFa(i.quantity)} عدد
                </span>
              </div>
              <p className="mt-3 text-[12px] leading-6 text-slate-400">{i.description}</p>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-3">
                <RankPill rank={i.minRank} registry={registry} small />
                {meR.manage && (
                  <div className="flex gap-1.5">
                    <Btn variant="outline" className="h-8 w-8 px-0 py-0 text-sm" onClick={() => updateItemQty(i.id, -1)}>−</Btn>
                    <Btn variant="outline" className="h-8 w-8 px-0 py-0 text-sm" onClick={() => updateItemQty(i.id, 1)}>+</Btn>
                  </div>
                )}
              </div>
            </Card>
            </Reveal>
          );
        })}
      </div>

      {/* مودال آیتم جدید */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="آیتم جدید 📦" wide>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نام آیتم"><Input value={iName} onChange={(e) => setIName(e.target.value)} /></Field>
            <Field label="تعداد"><Input type="number" value={iQty} onChange={(e) => setIQty(e.target.value)} dir="ltr" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="دسته‌بندی">
              <select value={iCat} onChange={(e) => setICat(e.target.value as ItemCategory)} className="w-full rounded-xl border border-white/10 bg-field px-4 py-2.5 text-sm text-white">
                {ITEM_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                  <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
                ))}
              </select>
            </Field>
            <Field label="حداقل رنک">
              <select value={iRank} onChange={(e) => setIRank(e.target.value)} className="w-full rounded-xl border border-white/10 bg-field px-4 py-2.5 text-sm text-white">
                {registry.map((r) => (
                  <option key={r.id} value={r.id}>{r.emoji} {r.label}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="ایموجی">
            <div className="flex flex-wrap gap-1.5">
              {ITEM_EMOJIS.map((em) => (
                <button key={em} onClick={() => setIEmoji(em)} className={cn("rounded-xl border p-2 text-lg transition-all", iEmoji === em ? "border-emerald-400/50 bg-emerald-400/10" : "border-white/10 hover:border-white/25")}>
                  {em}
                </button>
              ))}
            </div>
          </Field>
          <Field label="توضیح"><TextArea value={iDesc} onChange={(e) => setIDesc(e.target.value)} /></Field>
          <Btn className="w-full" onClick={() => {
            if (iName.trim()) {
              addItem({ name: iName, category: iCat, emoji: iEmoji, minRank: iRank, quantity: Math.max(0, Number(iQty) || 0), description: iDesc });
              setShowAdd(false);
            }
          }}>
            افزودن به انبار
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ═══════════════ برترین‌ها ═══════════════ */
export function Leaderboard() {
  const { state, registry } = useData();
  const sorted = [...state.users].sort((a, b) => b.totalXp - a.totalXp);
  const maxXp = sorted[0]?.totalXp || 1;
  const [p2, p1, p3] = [sorted[1], sorted[0], sorted[2]];

  const podium = [
    {
      u: p2, place: 2, medal: "🥈", delay: "delay-1",
      bar: "h-14 sm:h-24", barCls: "from-slate-300/70 to-slate-500/30",
      glow: "shadow-[0_0_30px_-8px_rgba(203,213,225,0.35)]",
    },
    {
      u: p1, place: 1, medal: "👑", delay: "delay-2",
      bar: "h-24 sm:h-36", barCls: "from-amber-300 via-amber-500 to-yellow-700",
      glow: "shadow-[0_0_45px_-8px_rgba(251,191,36,0.55)]",
    },
    {
      u: p3, place: 3, medal: "🥉", delay: "delay-3",
      bar: "h-10 sm:h-20", barCls: "from-orange-400/70 to-amber-700/30",
      glow: "shadow-[0_0_30px_-8px_rgba(251,146,60,0.35)]",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageTitle icon={<Trophy className="h-5 w-5 text-amber-300" />} title="برترین‌های گنگ" desc="رتبه‌بندی بر اساس XP کل" />

      {/* ─── سکو ─── */}
      <div className="relative mb-6">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 rounded-full bg-amber-400/[0.06] blur-3xl" />
        <div className="relative flex items-end justify-center gap-2 sm:gap-8">
          {podium.map((c) => {
            if (!c.u) return <div key={c.place} className="min-w-0 flex-1 sm:flex-none sm:w-40" />;
            const isFirst = c.place === 1;
            return (
              <div
                key={c.u.id}
                className={cn(
                  "anim-fade-up flex min-w-0 flex-1 flex-col items-center justify-end sm:flex-none sm:w-40",
                  c.delay
                )}
              >
                <span className={cn("text-xl sm:text-3xl", isFirst && "anim-float")}>{c.medal}</span>

                <div className={cn("relative mt-1.5", isFirst && "animated-border rounded-2xl")}>
                  <Avatar name={c.u.gamertag} size={isFirst ? "lg" : "md"} src={c.u.avatar} />
                  {isFirst && <span className="ring-pulse absolute -inset-1 rounded-2xl border border-amber-400/40" />}
                </div>

                <p
                  className={cn(
                    "mt-2 w-full truncate px-1 text-center font-black",
                    isFirst ? "text-gold text-sm sm:text-base" : "text-xs text-white sm:text-sm"
                  )}
                >
                  {c.u.gamertag}
                </p>
                <p className={cn("text-[9px] font-bold sm:text-[10px]", isFirst ? "text-amber-300" : "text-slate-500")}>
                  ⚡ {fmtFa(c.u.totalXp)} XP
                </p>
                <div className="mt-1 max-w-full overflow-hidden">
                  <RankPill rank={c.u.rank} registry={registry} small />
                </div>

                {/* میله سکو */}
                <div
                  className={cn(
                    "mt-2 w-full max-w-[110px] rounded-t-2xl border border-b-0 border-white/10 bg-gradient-to-t",
                    c.bar, c.barCls, c.glow
                  )}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* ─── لیست کامل ─── */}
      <div className="mt-8 space-y-2">
        {sorted.map((u, i) => {
          const medal =
            i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : fmtFa(i + 1);
          return (
            <Reveal key={u.id} delay={Math.min(i * 50, 250)}>
            <div
              className={cn(
                "relative flex items-center gap-2.5 overflow-hidden rounded-2xl border p-3 sm:gap-3.5 sm:p-4",
                i === 0
                  ? "animated-border border-amber-400/25 bg-gradient-to-l from-amber-400/[0.07] via-transparent to-transparent"
                  : "border-white/8 bg-white/[0.03]"
              )}
            >
              <span
                className={cn(
                  "grid h-8 w-8 shrink-0 place-items-center rounded-xl border text-sm font-black",
                  i === 0
                    ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                    : i === 1
                    ? "border-slate-300/30 bg-slate-300/10 text-slate-200"
                    : i === 2
                    ? "border-orange-400/30 bg-orange-400/10 text-orange-300"
                    : "border-white/10 bg-white/[0.04] text-slate-500"
                )}
              >
                {medal}
              </span>
              <Avatar name={u.gamertag} size="sm" src={u.avatar} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="truncate text-xs font-black text-white sm:text-sm">{u.gamertag}</p>
                  <RankPill rank={u.rank} registry={registry} small />
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-500"
                      style={{ width: `${Math.max(4, (u.totalXp / maxXp) * 100)}%` }}
                    />
                  </div>
                  <span className="shrink-0 text-[10px] font-black text-emerald-300">⚡ {fmtFa(u.totalXp)}</span>
                </div>
              </div>
            </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════ رنک‌ها ═══════════════ */
export function RanksPage() {
  const { state, registry } = useData();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <PageTitle icon={<Shield className="h-5 w-5 text-emerald-300" />} title="رنک‌های گنگ" desc="نردبان قدرت — از Recruit تا Don" />

      <div className="space-y-3">
        {registry.map((r, i) => {
          const count = state.users.filter((u) => u.rank === r.id).length;
          return (
            <Reveal key={r.id} delay={Math.min(i * 50, 300)} from="right">
            <Card className={cn("flex h-full items-center gap-4 p-5", r.manage && "border-emerald-400/20")}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-xl">
                {r.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black" style={{ color: r.color }}>{r.label}</h3>
                  <span className="rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[9px] font-bold text-slate-300" dir="ltr">{r.level.toLocaleString("fa-IR")}</span>
                  {r.manage && <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-black text-amber-300">مدیریت</span>}
                  {count > 0 && <span className="text-[10px] text-slate-500">👥 {fmtFa(count)} نفر</span>}
                </div>
                <p className="mt-1 text-[11px] leading-6 text-slate-400">{r.desc}</p>
              </div>
              {r.xpReq > 0 && (
                <div className="shrink-0 text-left">
                  <p className="text-xs font-black text-emerald-300">⚡ {fmtFa(r.xpReq)}</p>
                  <p className="text-[9px] text-slate-500">XP لازم</p>
                </div>
              )}
            </Card>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════ پروفایل ═══════════════ */
export function Profile() {
  const { state, currentUser, registry, logout, updateBio, updateAvatar, changePassword, markAllRead } = useData();
  const me = state.users.find((u) => u.id === currentUser!.id)!;
  const meR = rankMeta(me.rank, registry);
  const [bio, setBio] = useState(me.bio);
  const [showPass, setShowPass] = useState(false);
  const [oldP, setOldP] = useState("");
  const [newP, setNewP] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /* 📸 آپلود عکس پروفایل — فقط رنک‌های دارای دسترسی مدیریت */
  const onPickAvatar = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setMsg("فقط فایل تصویر مجاز است");
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      setMsg("حجم تصویر حداکثر ۲ مگابایت باشد");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        /* برش خودکار مربعی + فشرده‌سازی تا localStorage پر نشود */
        const canvas = document.createElement("canvas");
        const size = 160;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, size, size);
          updateAvatar(canvas.toDataURL("image/jpeg", 0.85));
          setMsg("عکس پروفایل ذخیره شد ✓");
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(f);
  };

  const ach = (id: string) => me.achievements.includes(id);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle icon={<Users className="h-5 w-5 text-emerald-300" />} title="پروفایل من" />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* کارت من */}
        <Card className="anim-fade-up p-6 text-center">
          <div className="mx-auto w-max"><Avatar name={me.gamertag} size="lg" src={me.avatar} /></div>
          <h2 className="mt-4 text-lg font-black text-white">{me.gamertag}</h2>
          <p className="text-[11px] text-slate-500" dir="ltr">@{me.username}</p>
          <div className="mt-3 flex justify-center"><RankPill rank={me.rank} registry={registry} /></div>

          {/* عکس پروفایل — فقط رنک‌های مدیریت */}
          <div className="mt-4">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickAvatar} />
            {meR.manage ? (
              <div className="flex flex-col gap-2">
                <Btn variant="outline" onClick={() => fileRef.current?.click()}>
                  📸 تغییر عکس پروفایل
                </Btn>
                {me.avatar && (
                  <Btn variant="ghost" className="text-xs" onClick={() => { updateAvatar(null); setMsg("عکس پروفایل حذف شد"); }}>
                    🗑️ حذف عکس
                  </Btn>
                )}
                <p className="text-[9px] leading-5 text-slate-600">
                  عکس به صورت خودکار مربعی و فشرده ذخیره می‌شود — فقط خودت می‌توانی بگذاری یا حذف کنی.
                </p>
              </div>
            ) : (
              <p className="text-[9px] leading-5 text-slate-600">
                🔒 گذاشتن عکس پروفایل فقط برای رنک‌های دارای دسترسی مدیریت است.
              </p>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3">
              <p className="text-lg font-black text-emerald-300">⚡ {fmtFa(me.xp)}</p>
              <p className="text-[10px] text-slate-500">XP فعلی</p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3">
              <p className="text-lg font-black text-white">{fmtFa(me.totalXp)}</p>
              <p className="text-[10px] text-slate-500">XP کل</p>
            </div>
          </div>
          <p className="mt-4 text-[10px] text-slate-500">عضو از {new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(me.joinedAt)}</p>
          <div className="mt-5 flex flex-col gap-2">
            <Btn variant="outline" onClick={() => setShowPass(true)}>🔑 تغییر رمز</Btn>
            <Btn variant="danger" onClick={logout}>خروج از گنگ</Btn>
          </div>
        </Card>

        {/* بیو و دستاوردها */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="anim-fade-up p-5">
            <h3 className="text-sm font-black text-white">✍️ بیوگرافی</h3>
            <TextArea value={bio} onChange={(e) => setBio(e.target.value)} className="mt-3" />
            <Btn className="mt-3" onClick={() => { updateBio(bio); setMsg("بیو ذخیره شد ✓"); }}>
              ذخیره
            </Btn>
          </Card>

          <Card className="anim-fade-up p-5">
            <h3 className="text-sm font-black text-white">🏆 دستاوردها ({fmtFa(me.achievements.length)}/{fmtFa(ACHIEVEMENT_LIST.length)})</h3>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {ACHIEVEMENT_LIST.map((a) => (
                <div key={a.id} className={cn("flex items-start gap-3 rounded-2xl border p-3.5", ach(a.id) ? "border-emerald-400/30 bg-emerald-400/[0.05]" : "border-white/5 bg-white/[0.02] opacity-50")}>
                  <span className="text-2xl">{ach(a.id) ? a.emoji : "🔒"}</span>
                  <div>
                    <p className="text-xs font-black text-white">{a.name}</p>
                    <p className="mt-0.5 text-[10px] leading-5 text-slate-500">{a.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* تاریخچه XP */}
          <Card className="anim-fade-up p-5">
            <h3 className="text-sm font-black text-white">⚡ تاریخچه XP</h3>
            <div className="mt-4 space-y-2">
              {state.xpLogs.filter((l) => l.userId === me.id).slice(0, 10).map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-slate-300">{l.note}</p>
                    <p className="text-[9px] text-slate-500">{l.byId ? state.users.find((u) => u.id === l.byId)?.gamertag ?? "—" : "سیستم"}</p>
                  </div>
                  <span className={cn("shrink-0 text-xs font-black", l.delta > 0 ? "text-emerald-300" : "text-rose-300")}>
                    {l.delta > 0 ? "+" : ""}{fmtFa(l.delta)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {msg && <p className="mt-4 text-center text-xs font-bold text-emerald-300">{msg}</p>}

      {/* مودال تغییر رمز */}
      <Modal open={showPass} onClose={() => setShowPass(false)} title="تغییر رمز 🔑">
        <div className="space-y-3">
          <Field label="رمز فعلی"><Input type="password" value={oldP} onChange={(e) => setOldP(e.target.value)} dir="ltr" /></Field>
          <Field label="رمز جدید"><Input type="password" value={newP} onChange={(e) => setNewP(e.target.value)} dir="ltr" /></Field>
          <Btn
            className="w-full"
            onClick={async () => {
              const err = await changePassword(oldP, newP);
              if (err) setMsg(err);
              else { setMsg("رمز تغییر کرد ✓"); setShowPass(false); setOldP(""); setNewP(""); }
            }}
          >
            ذخیره رمز جدید
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

/* لیست دستاوردها (دسترسی از store) */
const ACHIEVEMENT_LIST = [
  { id: "rank1_done", name: "گام اول", desc: "به عنوان متقاضی، تیکت درخواست ارتقا بده", emoji: "🚀" },
  { id: "first_ticket", name: "اولین تیکت", desc: "اولین تیکت‌ات رو ثبت کن", emoji: "🎫" },
  { id: "official_member", name: "Official Member", desc: "به رنک Soldier ارتقا بگیر", emoji: "🛡️" },
  { id: "chat10", name: "پرحرف گنگ", desc: "۱۰ پیام توی چت بفرست", emoji: "💬" },
  { id: "xp500", name: "شکارچی XP", desc: "۵۰۰ XP کل جمع کن", emoji: "⚡" },
  { id: "days30", name: "کهنه‌کار", desc: "۳۰ روز توی گنگ بمون", emoji: "📅" },
  { id: "tickets5", name: "پاسخ‌گو", desc: "به ۵ تیکت پاسخ بده", emoji: "🤝" },
];
