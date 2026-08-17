import { useRef, useState } from "react";
import {
  ArrowDown, Award, Check, CheckCircle2, ChevronLeft, Copy, Download, Gavel, Plus, RefreshCw,
  Save, ScrollText, Settings, Sword, Trash2, Upload, UserCheck, Wallet, X, XCircle,
} from "lucide-react";
import { cn } from "../utils/cn";
import { useData } from "../context/store";
import {
  GANG_BANK_CARD, GANG_BANK_NAME, PUNISHMENT_TYPES, buildRegistry, getPunishmentType,
  isConfirmed, levelOf, rankMeta, rankAbove, type PunishmentType,
} from "../data/types";
import { Avatar, Btn, Card, EmptyState, Field, Input, Modal, PageTitle, RankPill, Select, StatCard, TextArea } from "../components/ui";
import { Reveal } from "../components/effects";

const fmtFa = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

/* ═══════════════ پانیشمنت‌ها ═══════════════ */
export function Punishments() {
  const { state, registry, currentUser, addPunishment, liftPunishment, userName, fmtDate } = useData();
  const [show, setShow] = useState(false);
  const [pUser, setPUser] = useState("");
  const [pType, setPType] = useState<PunishmentType>("warn");
  const [pReason, setPReason] = useState("");
  const [pHours, setPHours] = useState("0");
  const meR = rankMeta(currentUser!.rank, registry);

  const targets = state.users.filter((u) => levelOf(u.rank, registry) < meR.level);
  const list = state.punishments.map((p) => ({ ...p, user: state.users.find((u) => u.id === p.userId) }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Gavel className="h-5 w-5 text-rose-300" />}
        title="پانیشمنت‌ها"
        desc="اخطار، میوت و بن اعضا"
        action={<Btn variant="danger" onClick={() => { setShow(true); setPUser(""); setPReason(""); }}><Plus className="h-4 w-4" /> ثبت پانیشمنت</Btn>}
      />

      <div className="space-y-3">
        {list.length === 0 && <EmptyState emoji="⚖️" title="پانیشمنتی ثبت نشده" desc="گنگ آرومه 🙂" />}
        {list.map((p) => {
          const pt = getPunishmentType(p.type);
          return (
            <Card key={p.id} className={cn("p-5", pt.cls, !p.active && "opacity-50")}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="text-2xl">{pt.emoji}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-black text-white">{p.user?.gamertag ?? "کاربر"}</p>
                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[9px] font-bold">{pt.label}</span>
                      {!p.active && <span className="text-[9px] font-bold text-slate-500">لغو شده</span>}
                    </div>
                    <p className="mt-1 text-[12px] leading-6 text-slate-400">{p.reason}</p>
                    <p className="mt-1 text-[9px] text-slate-500">
                      توسط {userName(p.issuedBy)} · {fmtDate(p.createdAt)}
                      {p.expiresAt ? ` · انقضا: ${fmtDate(p.expiresAt)}` : ""}
                    </p>
                  </div>
                </div>
                {p.active && <Btn variant="outline" className="text-xs" onClick={() => liftPunishment(p.id)}>لغو پانیشمنت</Btn>}
              </div>
            </Card>
          );
        })}
      </div>

      {/* مودال ثبت */}
      <Modal open={show} onClose={() => setShow(false)} title="ثبت پانیشمنت ⚖️" wide>
        <div className="space-y-3">
          <Field label="عضو">
            <select value={pUser} onChange={(e) => setPUser(e.target.value)} className="w-full rounded-xl border border-white/10 bg-field px-4 py-2.5 text-sm text-white">
              <option value="">انتخاب عضو...</option>
              {targets.map((u) => (
                <option key={u.id} value={u.id}>{u.gamertag} — {rankMeta(u.rank, registry).label}</option>
              ))}
            </select>
          </Field>
          <Field label="نوع">
            <div className="grid grid-cols-3 gap-2">
              {PUNISHMENT_TYPES.map((tp) => (
                <button
                  key={tp.id}
                  onClick={() => setPType(tp.id)}
                  className={cn("rounded-xl border px-3 py-2.5 text-xs font-bold transition-all", pType === tp.id ? cn("border-white/40", tp.cls) : "border-white/10 text-slate-400 hover:border-white/25")}
                >
                  {tp.emoji} {tp.label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="دلیل"><Input value={pReason} onChange={(e) => setPReason(e.target.value)} placeholder="مثلاً: اسپم در چت" /></Field>
          {pType !== "warn" && (
            <Field label="مدت (ساعت — ۰ یعنی دائمی)"><Input type="number" value={pHours} onChange={(e) => setPHours(e.target.value)} dir="ltr" /></Field>
          )}
          <Btn
            variant="danger"
            className="w-full"
            onClick={() => {
              if (pUser && pReason.trim()) {
                addPunishment({ userId: pUser, type: pType, reason: pReason, durationHours: Number(pHours) || 0 });
                setShow(false);
              }
            }}
          >
            ثبت پانیشمنت
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ═══════════════ پنل مدیریت ═══════════════ */
type AdminTab = "users" | "ranks" | "settings" | "quests" | "backup";

export function AdminPanel() {
  const { state, registry, currentUser, fmtDate,
    grantXp, setUserRank, promoteFromQueue, addRank, updateRank, deleteRank, moveRank, resetRanks,
    updateSettings, addQuest, deleteQuest, importState } = useData();
  const [tab, setTab] = useState<AdminTab>("users");
  const meR = rankMeta(currentUser!.rank, registry);

  /* کاربران */
  const [xpUser, setXpUser] = useState<string | null>(null);
  const [xpAmt, setXpAmt] = useState("");
  const [xpNote, setXpNote] = useState("");

  /* رنک‌ها */
  const [rankEdit, setRankEdit] = useState<string | null>(null);
  const [rLabel, setRLabel] = useState("");
  const [rEmoji, setREmoji] = useState("");
  const [rColor, setRColor] = useState("");
  const [rDesc, setRDesc] = useState("");
  const [rXp, setRXp] = useState("");
  const [rManage, setRManage] = useState(false);
  const [showNewRank, setShowNewRank] = useState(false);

  /* تنظیمات */
  const [sName, setSName] = useState(state.settings.gangName);
  const [sTag, setSTag] = useState(state.settings.gangTag);
  const [sAch, setSAch] = useState(String(state.settings.achXp));
  const [sFav, setSFav] = useState(state.settings.favicon);
  const [sTheme, setSTheme] = useState(state.settings.theme);
  const [sHero, setSHero] = useState(state.settings.texts.heroLine);
  const [sDesc, setSDesc] = useState(state.settings.texts.heroDesc);

  /* کوئست */
  const [qName, setQName] = useState("");
  const [qXp, setQXp] = useState("");

  const rankedUsers = [...state.users].sort((a, b) => levelOf(b.rank, registry) - levelOf(a.rank, registry));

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Settings className="h-5 w-5 text-emerald-300" />}
        title="پنل مدیریت"
        desc={`مدیریت کامل گنگ ${state.settings.gangName}`}
      />

      {/* تب‌ها */}
      <div className="mb-6 flex flex-wrap gap-2">
        {([
          { id: "users", label: "👥 کاربران و رنک‌ها" },
          { id: "ranks", label: "🛡️ رنک‌ها" },
          { id: "settings", label: "⚙️ تنظیمات گنگ" },
          { id: "quests", label: "🎯 کوئست‌ها" },
          { id: "backup", label: "💾 بکاپ" },
        ] as { id: AdminTab; label: string }[]).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "rounded-xl border px-4 py-2.5 text-xs font-black transition-all",
              tab === t.id ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ─── کاربران ─── */}
      {tab === "users" && (
        <div className="space-y-3">
          {rankedUsers.map((u) => {
            const ur = rankMeta(u.rank, registry);
            const next = rankAbove(u.rank, registry);
            const ready = next && next.xpReq > 0 && u.xp >= next.xpReq;
            return (
              <Card key={u.id} className="flex flex-wrap items-center gap-3 p-4">
                <Avatar name={u.gamertag} size="sm" src={u.avatar} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-white">{u.gamertag}</p>
                  <p className="text-[10px] text-slate-500">⚡ {fmtFa(u.xp)} XP · 🏆 {fmtFa(u.totalXp)} کل</p>
                </div>
                <RankPill rank={u.rank} registry={registry} small />
                {ur.level < meR.level && (
                  <div className="flex items-center gap-1.5">
                    <Btn variant="outline" className="px-2.5 py-1.5 text-[10px]" onClick={() => { setXpUser(u.id); setXpAmt(""); setXpNote(""); }}>⚡ XP</Btn>
                    {ready && <Btn variant="neon" className="px-2.5 py-1.5 text-[10px]" onClick={() => promoteFromQueue(u.id)}>📈 ارتقا</Btn>}
                    <select
                      value={u.rank}
                      onChange={(e) => setUserRank(u.id, e.target.value)}
                      className="rounded-lg border border-white/10 bg-field px-2 py-1.5 text-[10px] text-white"
                    >
                      {registry.filter((r) => r.level < meR.level).map((r) => (
                        <option key={r.id} value={r.id}>{r.emoji} {r.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* ─── رنک‌ها ─── */}
      {tab === "ranks" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">ترتیب نمایش بر اساس جایگاه (Level) است.</p>
            <div className="flex gap-2">
              <Btn variant="outline" onClick={() => { setShowNewRank(true); setRLabel(""); setREmoji("🎖️"); setRDesc(""); setRXp("100"); setRManage(false); }}><Plus className="h-4 w-4" /> رنک جدید</Btn>
              <Btn variant="outline" onClick={resetRanks}><RefreshCw className="h-4 w-4" /> بازنشانی</Btn>
            </div>
          </div>
          {buildRegistry(state.ranks).map((r) => (
            <Card key={r.id} className={cn("flex flex-wrap items-center gap-3 p-4", r.manage && "border-emerald-400/20")}>
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-xl">{r.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-black" style={{ color: r.color }}>{r.label}</p>
                  <span className="rounded-full border border-white/15 bg-black/30 px-2 py-0.5 text-[9px] font-bold text-slate-300" dir="ltr">{r.level.toLocaleString("fa-IR")}</span>
                  {r.manage && <span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-black text-amber-300">مدیریت</span>}
                </div>
                <p className="text-[10px] text-slate-500">⚡ {fmtFa(r.xpReq)} XP لازم · {fmtFa(state.users.filter((u) => u.rank === r.id).length)} عضو</p>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => moveRank(r.id, "up")} className="rounded-lg p-1.5 text-slate-500 hover:bg-white/10 hover:text-white" title="بالا">↑</button>
                <button onClick={() => moveRank(r.id, "down")} className="rounded-lg p-1.5 text-slate-500 hover:bg-white/10 hover:text-white" title="پایین">↓</button>
                <Btn variant="outline" className="px-2.5 py-1.5 text-[10px]" onClick={() => openRankEdit(r.id)}>ویرایش</Btn>
                <Btn variant="danger" className="px-2.5 py-1.5 text-[10px]" onClick={() => deleteRank(r.id)}><Trash2 className="h-3 w-3" /></Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ─── تنظیمات ─── */}
      {tab === "settings" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="text-sm font-black text-white">🏷️ هویت گنگ</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="نام گنگ"><Input value={sName} onChange={(e) => setSName(e.target.value)} /></Field>
              <Field label="تگ گنگ"><Input value={sTag} onChange={(e) => setSTag(e.target.value)} dir="ltr" /></Field>
              <Field label="آیکون سایت (ایموجی)"><Input value={sFav} onChange={(e) => setSFav(e.target.value)} /></Field>
              <Field label="تم سایت">
                <select value={sTheme} onChange={(e) => setSTheme(e.target.value as "green" | "light")} className="w-full rounded-xl border border-white/10 bg-field px-4 py-2.5 text-sm text-white">
                  <option value="green">🌙 شب — مشکی سبز</option>
                  <option value="light">☀️ روز — سفید آبی</option>
                </select>
              </Field>
              <Field label="XP هر دستاورد"><Input type="number" value={sAch} onChange={(e) => setSAch(e.target.value)} dir="ltr" /></Field>
            </div>
            <h3 className="mt-6 text-sm font-black text-white">🏠 متن صفحه ورود</h3>
            <div className="mt-4 grid gap-3">
              <Field label="عنوان هیرو"><Input value={sHero} onChange={(e) => setSHero(e.target.value)} /></Field>
              <Field label="توضیح هیرو"><TextArea value={sDesc} onChange={(e) => setSDesc(e.target.value)} /></Field>
            </div>
            <Btn
              className="mt-5 w-full"
              onClick={() => {
                updateSettings({ gangName: sName, gangTag: sTag, favicon: sFav, theme: sTheme, achXp: Number(sAch) || 0, texts: { heroLine: sHero, heroDesc: sDesc } });
              }}
            >
              <Save className="h-4 w-4" />
              ذخیره تنظیمات
            </Btn>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-black text-white">📋 خلاصه وضعیت</h3>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <StatCard emoji="👥" value={fmtFa(state.users.length)} label="عضو" gradient="from-emerald-400 to-teal-600" />
              <StatCard emoji="🛡️" value={fmtFa(state.ranks.length)} label="رنک" gradient="from-sky-400 to-blue-600" />
              <StatCard emoji="🎫" value={fmtFa(state.tickets.length)} label="تیکت" gradient="from-violet-400 to-purple-600" />
              <StatCard emoji="📦" value={fmtFa(state.items.length)} label="آیتم انبار" gradient="from-amber-400 to-orange-600" />
            </div>
            <div className="mt-5 rounded-2xl border border-white/5 bg-white/[0.02] p-4">
              <p className="text-[11px] leading-6 text-slate-500">
                💡 نکته: در نسخه دمو، همه داده‌ها در مرورگر خودت (localStorage) ذخیره می‌شوند.
                در نسخه واقعی Next.js، دیتا در PostgreSQL و کد تایید با پیامک کاوه‌نگار ارسال می‌شود.
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* ─── کوئست‌ها ─── */}
      {tab === "quests" && (
        <div className="space-y-3">
          <Card className="flex flex-wrap items-center gap-3 p-4">
            <Input value={qName} onChange={(e) => setQName(e.target.value)} placeholder="نام کوئست" className="flex-1" />
            <Input value={qXp} onChange={(e) => setQXp(e.target.value)} placeholder="XP" dir="ltr" className="w-28" />
            <Btn onClick={() => { if (qName.trim()) { addQuest({ name: qName, xp: Number(qXp) || 0 }); setQName(""); setQXp(""); } }}>
              <Plus className="h-4 w-4" /> افزودن
            </Btn>
          </Card>
          {state.quests.length === 0 && <EmptyState emoji="🎯" title="کوئستی تعریف نشده" />}
          {state.quests.map((q) => (
            <Card key={q.id} className="flex items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="text-xl">🎯</span>
                <div>
                  <p className="text-sm font-black text-white">{q.name}</p>
                  <p className="text-[10px] text-slate-500">⚡ {fmtFa(q.xp)} XP</p>
                </div>
              </div>
              <Btn variant="danger" className="px-2.5 py-1.5" onClick={() => deleteQuest(q.id)}><Trash2 className="h-3.5 w-3.5" /></Btn>
            </Card>
          ))}
        </div>
      )}

      {/* ─── بکاپ ─── */}
      {tab === "backup" && (
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-black text-white">💾 خروجی بکاپ</h3>
            <p className="mt-2 text-[11px] leading-6 text-slate-500">
              کل دیتای گنگ (کاربران، رنک‌ها، تیکت‌ها، خزانه و...) به صورت JSON — می‌توانی دانلود کنی یا جای دیگری بازیابی کنی.
            </p>
            <a
              href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(state))}`}
              download={`${state.settings.gangName}-backup.json`}
            >
              <Btn className="mt-4"><Download className="h-4 w-4" /> دانلود بکاپ</Btn>
            </a>
          </Card>
          <Card className="p-5">
            <h3 className="text-sm font-black text-white">📥 بازیابی بکاپ</h3>
            <p className="mt-2 text-[11px] leading-6 text-slate-500">فایل JSON بکاپ را انتخاب کن — دیتای فعلی جایگزین می‌شود.</p>
            <input
              type="file"
              accept="application/json"
              className="mt-4 w-full text-xs text-slate-400 file:mr-3 file:rounded-xl file:border-0 file:bg-emerald-400/10 file:px-4 file:py-2 file:text-xs file:font-bold file:text-emerald-300 hover:file:bg-emerald-400/20"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const reader = new FileReader();
                reader.onload = () => importState(String(reader.result));
                reader.readAsText(f);
              }}
            />
          </Card>
        </div>
      )}

      {/* مودال XP */}
      <Modal open={!!xpUser} onClose={() => setXpUser(null)} title="اعطای XP">
        <div className="space-y-3">
          <Field label="مقدار XP (منفی = کم کردن)"><Input type="number" value={xpAmt} onChange={(e) => setXpAmt(e.target.value)} dir="ltr" /></Field>
          <Field label="توضیح"><Input value={xpNote} onChange={(e) => setXpNote(e.target.value)} /></Field>
          <Btn className="w-full" onClick={() => { if (xpUser && xpAmt && !isNaN(Number(xpAmt))) grantXp(xpUser, Number(xpAmt), xpNote); setXpUser(null); }}>
            ثبت
          </Btn>
        </div>
      </Modal>

      {/* مودال ویرایش/ساخت رنک */}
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

/* ═══════════════ عملیات‌ها ═══════════════ */
export function Missions() {
  const { state, currentUser, registry, addMission, joinMission, leaveMission, completeMission, userName, fmtDate } = useData();
  const meR = rankMeta(currentUser!.rank, registry);
  const [show, setShow] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mDesc, setMDesc] = useState("");
  const [mEmoji, setMEmoji] = useState("🎯");
  const [mXp, setMXp] = useState("100");

  const upcoming = state.missions.filter((m) => m.status === "upcoming");
  const done = state.missions.filter((m) => m.status === "completed");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Sword className="h-5 w-5 text-emerald-300" />}
        title="عملیات‌های گنگ"
        desc="ماموریت‌های گروهی با جایزه XP"
        action={meR.manage && <Btn onClick={() => { setShow(true); setMTitle(""); setMDesc(""); }}><Plus className="h-4 w-4" /> عملیات جدید</Btn>}
      />

      <h2 className="mb-3 text-sm font-black text-white">🟢 عملیات‌های فعال ({fmtFa(upcoming.length)})</h2>
      <div className="space-y-3">
        {upcoming.length === 0 && <EmptyState emoji="🎯" title="عملیات فعالی نیست" />}
        {upcoming.map((m, i) => {
          const joined = m.participants.includes(currentUser!.id);
          return (
            <Reveal key={m.id} delay={Math.min(i * 70, 280)}>
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <span className="text-4xl">{m.emoji}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-white">{m.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-6 text-slate-400">{m.desc}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px]">
                    <span className="font-bold text-emerald-300">⚡ {fmtFa(m.xpReward)} XP جایزه</span>
                    <span className="text-slate-500">📅 {fmtDate(m.date)}</span>
                    <span className="text-slate-500">👥 {fmtFa(m.participants.length)} نفر شرکت‌کننده</span>
                    <span className="text-slate-600">— {userName(m.byId)}</span>
                  </div>
                </div>
                <div className="shrink-0">
                  {meR.manage ? (
                    <Btn variant="neon" className="px-3 py-2 text-[11px]" onClick={() => completeMission(m.id)}>🏁 پایان عملیات</Btn>
                  ) : joined ? (
                    <Btn variant="outline" className="px-3 py-2 text-[11px]" onClick={() => leaveMission(m.id)}>انصراف</Btn>
                  ) : (
                    <Btn className="px-3 py-2 text-[11px]" onClick={() => joinMission(m.id)}>شرکت می‌کنم</Btn>
                  )}
                </div>
              </div>
            </Card>
            </Reveal>
          );
        })}
      </div>

      {done.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 text-sm font-black text-white">🏁 پایان‌یافته ({fmtFa(done.length)})</h2>
          <div className="space-y-2">
            {done.map((m) => (
              <Card key={m.id} className="p-4 opacity-60">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{m.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-white">{m.title}</p>
                    <p className="text-[10px] text-slate-500">{fmtFa(m.participants.length)} نفر هر کدام {fmtFa(m.xpReward)} XP گرفتند</p>
                  </div>
                  <span className="text-xs">✅</span>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal open={show} onClose={() => setShow(false)} title="عملیات جدید 🎯" wide>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="عنوان"><Input value={mTitle} onChange={(e) => setMTitle(e.target.value)} /></Field>
            <Field label="ایموجی"><Input value={mEmoji} onChange={(e) => setMEmoji(e.target.value)} /></Field>
          </div>
          <Field label="توضیح"><TextArea value={mDesc} onChange={(e) => setMDesc(e.target.value)} /></Field>
          <Field label="جایزه XP"><Input type="number" value={mXp} onChange={(e) => setMXp(e.target.value)} dir="ltr" /></Field>
          <Btn className="w-full" onClick={() => { if (mTitle.trim()) { addMission({ title: mTitle, desc: mDesc, emoji: mEmoji, xpReward: Number(mXp) || 0, date: Date.now() + 2 * 86400000 }); setShow(false); } }}>
            ثبت عملیات
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ═══════════════ خزانه گنگ ═══════════════ */
export function Treasury() {
  const {
    state, currentUser, registry, addTreasuryEntry, setTreasuryStatus,
    deleteTreasuryEntry, userName, fmtDate,
  } = useData();
  const meR = rankMeta(currentUser!.rank, registry);
  const canWithdraw = meR.level >= 9;

  /* مودال واریز — دو مرحله: مبلغ → کارت + رسید */
  const [depOpen, setDepOpen] = useState(false);
  const [depStep, setDepStep] = useState(1);
  const [depAmt, setDepAmt] = useState("");
  const [depRef, setDepRef] = useState("");
  const [depErr, setDepErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  /* مودال برداشت — فقط رنک ۹ به بالا */
  const [wdOpen, setWdOpen] = useState(false);
  const [wdTitle, setWdTitle] = useState("");
  const [wdAmt, setWdAmt] = useState("");
  const [wdErr, setWdErr] = useState<string | null>(null);

  /* تبدیل ارقام فارسی/عربی به انگلیسی — وگرنه Number("۵۰۰۰۰") = NaN و در موبایل دکمه کار نمی‌کند */
  const toEn = (s: string) =>
    s
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[,\s]/g, "");
  const depNum = Number(toEn(depAmt)) || 0;
  const wdNum = Number(toEn(wdAmt)) || 0;

  const pending = state.treasury.filter((e) => e.status === "pending");
  const confirmed = state.treasury.filter(isConfirmed);
  const rejected = state.treasury.filter((e) => e.status === "rejected");
  const total = confirmed.reduce((s, t) => s + t.amount, 0);
  const pendingTotal = pending.reduce((s, t) => s + t.amount, 0);

  const copyCard = () => {
    try {
      navigator.clipboard?.writeText(GANG_BANK_CARD.replace(/-/g, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* ignore */ }
  };

  const openDeposit = () => {
    setDepOpen(true);
    setDepStep(1);
    setDepAmt("");
    setDepRef("");
    setDepErr(null);
  };
  const openWithdraw = () => {
    setWdOpen(true);
    setWdTitle("");
    setWdAmt("");
    setWdErr(null);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<Wallet className="h-5 w-5 text-amber-300" />}
        title="خزانه گنگ"
        desc="واریز با رسید + تایید مدیریت — برداشت فقط مدیریت"
        action={
          <div className="flex flex-wrap gap-2">
            {canWithdraw && (
              <Btn variant="outline" onClick={openWithdraw}>
                <ArrowDown className="h-4 w-4" /> برداشت
              </Btn>
            )}
            <Btn onClick={openDeposit}>
              <Plus className="h-4 w-4" />
              واریز پول
            </Btn>
          </div>
        }
      />

      {notice && (
        <p className="mb-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-xs font-bold leading-6 text-emerald-300">
          {notice}
        </p>
      )}

      {/* ─── کارت موجودی ─── */}
      <Card className="anim-fade-up relative mb-6 overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-amber-400/10 blur-3xl" />
        <p className="text-4xl">💰</p>
        <p className="text-gold mt-3 text-3xl font-black">{fmtFa(total)}</p>
        <p className="mt-1 text-xs text-slate-500">موجودی تاییدشده خزانه (تومان)</p>
        {pendingTotal > 0 && (
          <p className="mt-2 rounded-full bg-amber-400/10 px-3 py-1 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
            ⏳ {fmtFa(pendingTotal)} تومان در انتظار تایید مدیریت
          </p>
        )}
        {!canWithdraw && <p className="mt-2 text-[10px] text-slate-600">برداشت فقط برای رنک ۹ به بالا</p>}
      </Card>

      {/* ─── واریزهای در انتظار تایید ─── */}
      {pending.length > 0 && (
        <>
          <h2 className="mb-2 text-sm font-black text-white">⏳ در انتظار تایید ({fmtFa(pending.length)})</h2>
          <div className="space-y-2">
            {pending.map((t) => (
              <Card key={t.id} className="border-amber-400/25 bg-amber-400/[0.04] p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xl">💸</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-black text-white">{userName(t.byId)}</p>
                      <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-black text-amber-300">در انتظار تایید</span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">
                      رسید/پیگیری: <span dir="ltr" className="font-mono font-bold text-amber-200/90">{t.ref}</span> · {fmtDate(t.at)}
                    </p>
                  </div>
                  <span className="text-sm font-black text-amber-300" dir="ltr">+{fmtFa(t.amount)}</span>
                  {meR.manage && (
                    <div className="flex shrink-0 gap-1.5">
                      <Btn className="px-2.5 py-1.5 text-[10px]" onClick={() => setTreasuryStatus(t.id, "confirmed")}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> تایید
                      </Btn>
                      <Btn variant="danger" className="px-2.5 py-1.5 text-[10px]" onClick={() => setTreasuryStatus(t.id, "rejected")}>
                        <XCircle className="h-3.5 w-3.5" /> رد
                      </Btn>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* ─── تراکنش‌های ثبت‌شده ─── */}
      <h2 className="mb-2 mt-6 text-sm font-black text-white">📒 تاریخچه خزانه</h2>
      <div className="space-y-2">
        {confirmed.length === 0 && rejected.length === 0 && <EmptyState emoji="💰" title="تراکنشی ثبت نشده" />}
        {confirmed.map((t, i) => (
          <Reveal key={t.id} delay={Math.min(i * 40, 200)}>
          <Card className="flex items-center gap-3 p-4">
            <span className="text-xl">{t.amount > 0 ? "⬆️" : "⬇️"}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black text-white">{t.title}</p>
              <p className="text-[10px] text-slate-500">{userName(t.byId)} · {fmtDate(t.at)}</p>
            </div>
            {t.amount > 0 && t.ref && (
              <span className="hidden text-[9px] text-slate-600 sm:inline" dir="ltr">📄 {t.ref}</span>
            )}
            <span className={cn("shrink-0 text-sm font-black", t.amount > 0 ? "text-emerald-300" : "text-rose-300")} dir="ltr">
              {t.amount > 0 ? "+" : ""}{fmtFa(t.amount)}
            </span>
            {meR.manage && (
              <button onClick={() => deleteTreasuryEntry(t.id)} className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-500/10 hover:text-rose-300">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </Card>
          </Reveal>
        ))}
        {rejected.map((t) => (
          <Card key={t.id} className="flex items-center gap-3 p-4 opacity-50">
            <span className="text-xl">🚫</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-black text-slate-400 line-through">{t.title}</p>
              <p className="text-[10px] text-slate-600">{userName(t.byId)} · واریز رد شد</p>
            </div>
            <span className="shrink-0 rounded-full bg-rose-400/10 px-2.5 py-1 text-[9px] font-black text-rose-300">رد شده</span>
          </Card>
        ))}
      </div>

      {/* ═══ مودال واریز (۲ مرحله) ═══ */}
      <Modal open={depOpen} onClose={() => setDepOpen(false)} title="واریز به خزانه 💸" wide>
        {depStep === 1 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3 text-[11px] leading-6 text-slate-400">
              💡 پول الکی به خزانه اضافه نمی‌شود — باید مبلغ را واقعاً به کارت گنگ واریز کنی و
              <b className="text-slate-200"> شماره پیگیری/رسید </b>
              را وارد کنی. بعد از <b className="text-amber-300">تایید مدیریت</b>، پول وارد موجودی می‌شود.
            </div>
            <Field label="مبلغ واریز (تومان)">
              <Input type="number" value={depAmt} onChange={(e) => setDepAmt(e.target.value)} placeholder="مثلاً: 50000" dir="ltr" />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              {[10000, 25000, 50000].map((a) => (
                <Btn key={a} variant="outline" onClick={() => setDepAmt(String(a))}>{fmtFa(a)}</Btn>
              ))}
            </div>
            <Btn
              className="w-full"
              disabled={depNum <= 0}
              onClick={() => { setDepErr(null); setDepStep(2); }}
            >
              ادامه — کارت بانکی و رسید
            </Btn>
          </div>
        ) : (
          <div className="space-y-4">
            {depErr && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs font-bold text-rose-300">{depErr}</p>}

            {/* کارت بانکی */}
            <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-l from-[#1a1206] via-[#0a1018] to-[#0a1018] p-5">
              <div className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full bg-amber-400/10 blur-2xl" />
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold text-slate-500">کارت بانکی گنگ</p>
                <span className="text-xl">💳</span>
              </div>
              <p className="mt-3 break-all font-mono text-base font-black leading-relaxed tracking-widest text-amber-300 sm:text-xl" dir="ltr">
                {GANG_BANK_CARD}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <p className="text-xs font-black text-white">{GANG_BANK_NAME}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-black text-emerald-300">
                    {fmtFa(depNum)} تومان
                  </span>
                  <button onClick={copyCard} className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] font-bold text-slate-300 transition-colors hover:border-amber-400/40 hover:text-white">
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "کپی شد!" : "کپی شماره کارت"}
                  </button>
                </div>
              </div>
            </div>

            <Field label="شماره پیگیری / کد رسید *">
              <Input value={depRef} onChange={(e) => setDepRef(e.target.value)} placeholder="مثلاً: 98123456" dir="ltr" />
            </Field>
            <p className="text-[10px] leading-5 text-slate-500">
              ⚠️ بدون رسید معتبر، واریز ثبت نمی‌شود. مدیریت بعد از بررسی رسید، مبلغ را به خزانه اضافه می‌کند.
            </p>

            <div className="flex gap-2">
              <Btn variant="outline" className="flex-1" onClick={() => setDepStep(1)}>بازگشت</Btn>
              <Btn
                className="flex-1"
                onClick={() => {
                  const e = addTreasuryEntry({ title: "", amount: depNum, ref: depRef });
                  if (e) { setDepErr(e); return; }
                  setDepOpen(false);
                  setNotice("✅ درخواست واریز ثبت شد — بعد از بررسی رسید و تایید مدیریت، مبلغ به موجودی خزانه اضافه می‌شود.");
                }}
              >
                ثبت واریز
              </Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* ═══ مودال برداشت (فقط مدیریت) ═══ */}
      <Modal open={wdOpen} onClose={() => setWdOpen(false)} title="برداشت از خزانه 🏧" wide>
        <div className="space-y-3">
          {wdErr && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs font-bold text-rose-300">{wdErr}</p>}
          <div className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.05] px-4 py-3 text-[11px] leading-6 text-slate-400">
            🔴 برداشت مستقیم و فوری از موجودی — فقط رنک ۹ به بالا. حتماً دلیل بنویس.
          </div>
          <Field label="دلیل برداشت (الزامی)"><Input value={wdTitle} onChange={(e) => setWdTitle(e.target.value)} placeholder="مثلاً: خرید مهمات هفتگی" /></Field>
          <Field label="مبلغ برداشت (تومان)"><Input type="number" value={wdAmt} onChange={(e) => setWdAmt(e.target.value)} placeholder="15000" dir="ltr" /></Field>
          <Btn
            variant="danger"
            className="w-full"
            onClick={() => {
              const e = addTreasuryEntry({ title: wdTitle, amount: -Math.abs(wdNum) });
              if (e) { setWdErr(e); return; }
              setWdOpen(false);
              setNotice("برداشت انجام شد — مبلغ از موجودی خزانه کم شد.");
            }}
          >
            تایید برداشت
          </Btn>
        </div>
      </Modal>
    </div>
  );
}



/* ═══════════════ درخواست‌های عضویت ═══════════════ */
export function Joins() {
  const { state, registry, currentUser, setJoinStatus, submitJoinRequest, userName, fmtDate } = useData();
  const meR = rankMeta(currentUser!.rank, registry);
  const [show, setShow] = useState(false);
  const [jAge, setJAge] = useState("");
  const [jHistory, setJHistory] = useState("");
  const [jReason, setJReason] = useState("");

  const myPending = state.joinRequests.some((j) => j.userId === currentUser!.id && j.status === "pending");
  const myReq = state.joinRequests.find((j) => j.userId === currentUser!.id);
  const list = state.joinRequests.map((j) => ({ ...j, user: state.users.find((u) => u.id === j.userId) }));
  const pending = list.filter((j) => j.status === "pending");
  const processed = list.filter((j) => j.status !== "pending");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageTitle
        icon={<UserCheck className="h-5 w-5 text-emerald-300" />}
        title="درخواست‌های عضویت"
        desc={meR.manage ? "بررسی درخواست‌های اعضای تازه‌وارد" : "درخواست عضویت رسمی تو"}
        action={!meR.manage && levelOf(currentUser!.rank, registry) === 1 && !myPending && (
          <Btn onClick={() => { setShow(true); setJAge(""); setJHistory(""); setJReason(""); }}><Plus className="h-4 w-4" /> درخواست عضویت</Btn>
        )}
      />

      {/* وضعیت درخواست من */}
      {myReq && (
        <Card className={cn("anim-fade-up mb-6 p-5", myReq.status === "approved" ? "border-emerald-400/30" : myReq.status === "rejected" ? "border-rose-400/30" : "border-amber-400/30")}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{myReq.status === "approved" ? "✅" : myReq.status === "rejected" ? "❌" : "⏳"}</span>
            <div>
              <p className="text-sm font-black text-white">
                {myReq.status === "approved" ? "درخواستت تایید شد — به خانواده رسمی خوش اومدی!" :
                 myReq.status === "rejected" ? "درخواستت رد شد — با مدیریت صحبت کن" :
                 "درخواستت در انتظار بررسی مدیریت است"}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">{fmtDate(myReq.createdAt)}</p>
            </div>
          </div>
        </Card>
      )}

      {meR.manage && (
        <>
          <h2 className="mb-3 text-sm font-black text-white">⏳ در انتظار بررسی ({fmtFa(pending.length)})</h2>
          <div className="space-y-3">
            {pending.length === 0 && <EmptyState emoji="🛂" title="درخواست در انتظاری نیست" />}
            {pending.map((j) => (
              <Card key={j.id} className="anim-fade-up p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="text-3xl">🛂</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-white">{j.user?.gamertag ?? userName(j.userId)} · {fmtFa(j.age)} سال</p>
                    <p className="mt-2 text-[12px] leading-6 text-slate-400"><b>سابقه:</b> {j.history}</p>
                    <p className="mt-1 text-[12px] leading-6 text-slate-400"><b>انگیزه:</b> {j.reason}</p>
                    <p className="mt-1 text-[9px] text-slate-500">{fmtDate(j.createdAt)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Btn onClick={() => setJoinStatus(j.id, "approved")}>✅ تایید</Btn>
                    <Btn variant="danger" onClick={() => setJoinStatus(j.id, "rejected")}>❌ رد</Btn>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <h2 className="mb-3 mt-8 text-sm font-black text-white">📋 پردازش‌شده ({fmtFa(processed.length)})</h2>
          <div className="space-y-2">
            {processed.map((j) => (
              <Card key={j.id} className="flex items-center gap-3 p-4 opacity-70">
                <span>{j.status === "approved" ? "✅" : "❌"}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-black text-white">{j.user?.gamertag ?? userName(j.userId)}</p>
                  <p className="text-[9px] text-slate-500">{j.reason}</p>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal open={show} onClose={() => setShow(false)} title="درخواست عضویت رسمی 🛂" wide>
        <div className="space-y-3">
          <Field label="سن"><Input type="number" value={jAge} onChange={(e) => setJAge(e.target.value)} dir="ltr" /></Field>
          <Field label="سابقه گیم (FiveM و...)"><TextArea value={jHistory} onChange={(e) => setJHistory(e.target.value)} placeholder="مثلاً: ۲ سال تجربه FiveM..." /></Field>
          <Field label="چرا می‌خوای عضو بشی؟"><TextArea value={jReason} onChange={(e) => setJReason(e.target.value)} placeholder="انگیزه‌ات رو بگو..." /></Field>
          <Btn className="w-full" onClick={() => { if (jReason.trim()) { submitJoinRequest({ age: Number(jAge) || 18, history: jHistory, reason: jReason }); setShow(false); } }}>
            ارسال درخواست
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ═══════════════ استف آپدیت ═══════════════ */
export function Updates() {
  const { state, userName, fmtDate } = useData();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <PageTitle icon={<ScrollText className="h-5 w-5 text-emerald-300" />} title="استف آپدیت" desc="آخرین اتفاق‌های خانواده و گنگ" />

      {/* تایم‌لاین */}
      <div className="relative space-y-4 before:absolute before:right-[19px] before:top-2 before:bottom-2 before:w-px before:bg-white/10">
        {[...state.activity].slice(0, 20).map((a, i) => (
          <Reveal key={a.id} delay={Math.min(i * 45, 220)} from="left">
          <div className="relative flex items-start gap-4">
            <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-white/10 bg-panel text-lg">
              {a.emoji}
            </span>
            <Card className="flex-1 p-4">
              <p className="text-[13px] leading-7 text-slate-300">{a.text}</p>
              <p className="mt-1 text-[9px] text-slate-500">{fmtDate(a.at)}</p>
            </Card>
          </div>
          </Reveal>
        ))}
        {state.activity.length === 0 && <EmptyState emoji="📰" title="هنوز خبری نیست" />}
      </div>

      {/* اعلان‌های اخیر */}
      <h2 className="mb-3 mt-10 text-sm font-black text-white">📢 اعلان‌های اخیر</h2>
      <div className="space-y-2">
        {state.announcements.slice(0, 5).map((a) => (
          <Card key={a.id} className="p-4">
            <p className="text-xs font-black text-white">{a.title}</p>
            <p className="mt-1 text-[11px] leading-6 text-slate-400">{a.body}</p>
            <p className="mt-1.5 text-[9px] text-slate-500">{userName(a.authorId)} · {fmtDate(a.createdAt)}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
