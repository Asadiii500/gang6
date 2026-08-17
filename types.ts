/* ─────────────── تایپ‌ها و ثابت‌های گنگ ─────────────── */

export type PageId =
  | "dashboard" | "members" | "community" | "chat" | "tickets" | "arsenal"
  | "leaderboard" | "ranks" | "profile" | "punishments" | "admin"
  | "missions" | "treasury" | "joins" | "updates";

export type RankId = string;

export interface RankMeta {
  id: string;
  label: string;
  emoji: string;
  level: number;
  color: string;
  bg: string;
  border: string;
  desc: string;
  image?: string | null;
  xpReq: number;
  manage: boolean;
}

export const RANK_PALETTE: { color: string; bg: string; border: string }[] = [
  { color: "#f43f5e", bg: "bg-rose-400/10", border: "border-rose-400/30" },
  { color: "#f97316", bg: "bg-orange-400/10", border: "border-orange-400/30" },
  { color: "#fbbf24", bg: "bg-amber-400/10", border: "border-amber-400/30" },
  { color: "#34d399", bg: "bg-emerald-400/10", border: "border-emerald-400/30" },
  { color: "#38bdf8", bg: "bg-sky-400/10", border: "border-sky-400/30" },
  { color: "#a78bfa", bg: "bg-violet-400/10", border: "border-violet-400/30" },
  { color: "#f472b6", bg: "bg-pink-400/10", border: "border-pink-400/30" },
  { color: "#22d3ee", bg: "bg-cyan-400/10", border: "border-cyan-400/30" },
  { color: "#94a3b8", bg: "bg-slate-400/10", border: "border-slate-400/30" },
  { color: "#a3e635", bg: "bg-lime-400/10", border: "border-lime-400/30" },
];

export const DEFAULT_RANKS: RankMeta[] = [
  { id: "don", label: "Don", emoji: "👑", level: 12, color: "#fbbf24", bg: "bg-[#fbbf24]/15", border: "border-[#fbbf24]/40", desc: "رئیس اعظم گنگ — طلایی. رسیدن به این رنک شرط ندارد.", xpReq: 0, manage: true },
  { id: "deputyboss", label: "Deputy Boss", emoji: "🥈", level: 11, color: "#cbd5e1", bg: "bg-[#cbd5e1]/15", border: "border-[#cbd5e1]/40", desc: "جانشین و معاون مستقیم رئیس — نقرهای.", xpReq: 2000, manage: true },
  { id: "consigliere", label: "Consigliere", emoji: "🦉", level: 10, color: "#22d3ee", bg: "bg-[#22d3ee]/15", border: "border-[#22d3ee]/40", desc: "مشاور ارشد رئیس.", xpReq: 1600, manage: true },
  { id: "underboss", label: "Underboss", emoji: "🐺", level: 9, color: "#fb923c", bg: "bg-[#fb923c]/15", border: "border-[#fb923c]/40", desc: "معاون رئیس — نارنجی.", xpReq: 1300, manage: true },
  { id: "commander", label: "Commander", emoji: "🦅", level: 8, color: "#475569", bg: "bg-[#475569]/15", border: "border-[#475569]/40", desc: "فرمانده — مشکی.", xpReq: 1000, manage: false },
  { id: "captain", label: "Captain", emoji: "🎖️", level: 7, color: "#f8fafc", bg: "bg-[#f8fafc]/15", border: "border-[#f8fafc]/40", desc: "کاپیتان — سفید.", xpReq: 800, manage: false },
  { id: "lieutenant", label: "Lieutenant", emoji: "⭐", level: 6, color: "#ef4444", bg: "bg-[#ef4444]/15", border: "border-[#ef4444]/40", desc: "ستوان — قرمز.", xpReq: 600, manage: false },
  { id: "sergeant", label: "Sergeant", emoji: "🛡️", level: 5, color: "#3b82f6", bg: "bg-[#3b82f6]/15", border: "border-[#3b82f6]/40", desc: "گروهبان — آبی.", xpReq: 450, manage: false },
  { id: "veteran", label: "Veteran", emoji: "⚔️", level: 4, color: "#f97316", bg: "bg-[#f97316]/15", border: "border-[#f97316]/40", desc: "عضو باتجربه — نارنجی.", xpReq: 300, manage: false },
  { id: "enforcer", label: "Enforcer", emoji: "🔧", level: 3, color: "#eab308", bg: "bg-[#eab308]/15", border: "border-[#eab308]/40", desc: "مأمور اجرایی — زرد.", xpReq: 200, manage: false },
  { id: "soldier", label: "Soldier", emoji: "🔫", level: 2, color: "#22c55e", bg: "bg-[#22c55e]/15", border: "border-[#22c55e]/40", desc: "سرباز — سبز.", xpReq: 100, manage: false },
  { id: "recruit", label: "Recruit", emoji: "🌱", level: 1, color: "#b45309", bg: "bg-[#b45309]/15", border: "border-[#b45309]/40", desc: "تازهوارد — قهوهای. تا ارتقا دسترسی محدود داری.", xpReq: 0, manage: false },
];

export const RANKS = DEFAULT_RANKS;

export function buildRegistry(ranks: RankMeta[]): RankMeta[] {
  return [...ranks].sort((a, b) => b.level - a.level);
}

export const levelOf = (rank: RankId | undefined, registry: RankMeta[] = RANKS) =>
  registry.find((r) => r.id === rank)?.level ?? 0;

export const rankMeta = (rank: RankId | undefined, registry: RankMeta[] = RANKS): RankMeta =>
  registry.find((r) => r.id === rank) ?? registry[registry.length - 1];

export const rankAbove = (rank: RankId | undefined, registry: RankMeta[] = RANKS) => {
  const r = rankMeta(rank, registry);
  return registry.find((x) => x.level === r.level + 1);
};

export const rankBelow = (rank: RankId | undefined, registry: RankMeta[] = RANKS) => {
  const r = rankMeta(rank, registry);
  return registry.find((x) => x.level === r.level - 1);
};

export const canViewGang = (rank: RankId | undefined, registry: RankMeta[] = RANKS) => {
  const me = rankMeta(rank, registry);
  if (me.manage) return true;
  const memberLvl = levelOf("soldier", registry) || 2;
  return me.level >= memberLvl;
};

export const canManageSite = (manage: boolean) => manage;
export const canManageItems = (manage: boolean) => manage;
export const canViewAllTickets = (manage: boolean) => manage;
export const canAcceptTickets = (manage: boolean) => manage;
export const canModerate = (manage: boolean) => manage;
export const canViewPunishments = (manage: boolean) => manage;

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  emoji: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "rank1_done", name: "گام اول", desc: "به عنوان متقاضی، تیکت درخواست ارتقا بده — XP رنک ۱ پر می‌شود", emoji: "🚀" },
  { id: "first_ticket", name: "اولین تیکت", desc: "اولین تیکت‌ات رو ثبت کن", emoji: "🎫" },
  { id: "official_member", name: "Official Member", desc: "به رنک Soldier ارتقا بگیر", emoji: "🛡️" },
  { id: "chat10", name: "پرحرف گنگ", desc: "۱۰ پیام توی چت بفرست", emoji: "💬" },
  { id: "xp500", name: "شکارچی XP", desc: "۵۰۰ XP کل جمع کن", emoji: "⚡" },
  { id: "days30", name: "کهنه‌کار", desc: "۳۰ روز توی گنگ بمون", emoji: "📅" },
  { id: "tickets5", name: "پاسخ‌گو", desc: "به ۵ تیکت پاسخ بده", emoji: "🤝" },
];

export type TicketType = "join" | "complaint" | "suggestion" | "bug" | "promo";
export type TicketStatus = "open" | "in_progress" | "closed";

export const TICKET_TYPES: { id: TicketType; label: string; emoji: string }[] = [
  { id: "join", label: "درخواست پیوستن", emoji: "🛂" },
  { id: "complaint", label: "شکایت", emoji: "⚠️" },
  { id: "suggestion", label: "پیشنهاد", emoji: "💡" },
  { id: "bug", label: "مشکل فنی", emoji: "🐛" },
  { id: "promo", label: "درخواست ارتقا", emoji: "📈" },
];

export const getTicketType = (t: TicketType) => TICKET_TYPES.find((x) => x.id === t) ?? TICKET_TYPES[0];

export const TICKET_STATUS: { id: TicketStatus; label: string; cls: string }[] = [
  { id: "open", label: "باز", cls: "border-sky-400/30 bg-sky-400/10 text-sky-300" },
  { id: "in_progress", label: "در حال بررسی", cls: "border-amber-400/30 bg-amber-400/10 text-amber-300" },
  { id: "closed", label: "بسته‌شده", cls: "border-slate-400/30 bg-slate-400/10 text-slate-300" },
];

export const getTicketStatus = (s: TicketStatus) => TICKET_STATUS.find((x) => x.id === s) ?? TICKET_STATUS[0];

export type PunishmentType = "warn" | "mute" | "ban";

export const PUNISHMENT_TYPES: { id: PunishmentType; label: string; emoji: string; cls: string }[] = [
  { id: "warn", label: "اخطار", emoji: "⚠️", cls: "border-amber-400/30 bg-amber-400/[0.08]" },
  { id: "mute", label: "سکوت (میوت)", emoji: "🔇", cls: "border-sky-400/30 bg-sky-400/[0.08]" },
  { id: "ban", label: "بن", emoji: "🚫", cls: "border-rose-400/30 bg-rose-400/[0.08]" },
];

export const getPunishmentType = (t: PunishmentType) => PUNISHMENT_TYPES.find((x) => x.id === t) ?? PUNISHMENT_TYPES[0];

export type ItemCategory = "weapon" | "vehicle" | "tool" | "clothing" | "property" | "other";

export const ITEM_CATEGORIES: { id: ItemCategory | "all"; label: string; emoji: string }[] = [
  { id: "all", label: "همه", emoji: "🗂️" },
  { id: "weapon", label: "سلاح", emoji: "🔫" },
  { id: "vehicle", label: "خودرو", emoji: "🏎️" },
  { id: "tool", label: "ابزار", emoji: "🧰" },
  { id: "clothing", label: "لباس", emoji: "🥋" },
  { id: "property", label: "املاک", emoji: "🏠" },
  { id: "other", label: "سایر", emoji: "📦" },
];

export const getCategory = (c: ItemCategory) =>
  ITEM_CATEGORIES.find((x) => x.id === c) ?? ITEM_CATEGORIES[ITEM_CATEGORIES.length - 1];

export const ITEM_EMOJIS = ["🔫", "🏎️", "🧰", "🥋", "🏠", "💰", "💣", "🛩️", "🎯", "📦", "🛰️", "⚡"];

export const ACTIVITY_META: Record<string, string> = {
  ticket: "🎫",
  message: "💬",
  xp: "⚡",
  join: "🛂",
  rank: "📈",
  item: "📦",
  event: "📅",
  punish: "⚖️",
  announce: "📢",
  achievement: "🏆",
};

export const DEMO_USERS: { username: string; password: string; role: string; emoji: string }[] = [
  { username: "leader", password: "1234", role: "Don", emoji: "👑" },
  { username: "deputy", password: "1234", role: "Deputy Boss", emoji: "🥈" },
  { username: "staff", password: "1234", role: "Underboss", emoji: "🐺" },
  { username: "member", password: "1234", role: "Soldier", emoji: "🔫" },
];

/* ─────────────── موجودیت‌ها ─────────────── */

export interface User {
  id: string;
  username: string;
  password: string;
  gamertag: string;
  age: number;
  phone: string;
  steamHex: string;
  rank: RankId;
  xp: number;
  totalXp: number;
  bio: string;
  verified: boolean;
  avatar?: string | null;
  lastSeen?: number;
  achievements: string[];
  joinedAt: number;
  createdAt: number;
}

export interface XpLog {
  id: string;
  userId: string;
  delta: number;
  note: string;
  byId: string | null;
  at: number;
}

export interface Ticket {
  id: string;
  userId: string;
  type: TicketType;
  title: string;
  body: string;
  status: TicketStatus;
  createdAt: number;
  replies: { text: string; byId: string; at: number }[];
}

export interface ChatMessage {
  id: string;
  userId: string;
  text: string;
  at: number;
  /** تگ‌هایی که با @ ثبت شده‌اند — عضو یا رنک */
  mentions?: { kind: "user" | "rank"; id: string; label: string }[];
}

export interface ArsenalItem {
  id: string;
  name: string;
  category: ItemCategory;
  emoji: string;
  minRank: RankId;
  quantity: number;
  description: string;
  addedBy: string;
  createdAt: number;
}

export interface GangEvent {
  id: string;
  title: string;
  desc: string;
  date: number;
  emoji: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  authorId: string;
  createdAt: number;
}

export interface Punishment {
  id: string;
  userId: string;
  type: PunishmentType;
  reason: string;
  durationHours: number;
  issuedBy: string;
  createdAt: number;
  expiresAt: number | null;
  active: boolean;
}

export interface ActivityLog {
  id: string;
  emoji: string;
  text: string;
  at: number;
}

export interface Notification {
  id: string;
  emoji: string;
  text: string;
  at: number;
  read: boolean;
  forId: string | null;
}

export interface Quest {
  id: string;
  name: string;
  xp: number;
}

export interface RankLogEntry {
  id: string;
  userId: string;
  from: string;
  to: string;
  byId: string;
  at: number;
}

export interface Mission {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  xpReward: number;
  date: number;
  status: "upcoming" | "completed";
  participants: string[];
  byId: string;
  createdAt: number;
}

export interface TreasuryEntry {
  id: string;
  title: string;
  amount: number; // مثبت = واریز، منفی = برداشت
  byId: string;
  at: number;
  /** شماره پیگیری/رسید واریز — بدون آن واریز ثبت نمی‌شود */
  ref?: string;
  /** واریزها باید توسط مدیریت تایید شوند — برداشت‌ها مستقیم ثبت می‌شوند */
  status?: "pending" | "confirmed" | "rejected";
}

/** کارت بانکی گنگ برای واریز — پول فقط با رسید معتبر و تایید مدیریت به خزانه می‌رود */
export const GANG_BANK_CARD = "6037-9911-2222-3333";
export const GANG_BANK_NAME = "آسا نوین";

/** فقط تراکنش‌های تاییدشده در موجودی حساب می‌شوند */
export const isConfirmed = (e: TreasuryEntry) => !e.status || e.status === "confirmed";

export interface JoinRequest {
  id: string;
  userId: string;
  age: number;
  history: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
}

export interface GangState {
  settings: {
    gangName: string;
    gangTag: string;
    achXp: number;
    discordLink: string;
    discordWebhook: string;
    webhookEnabled: boolean;
    favicon: string;
    /** تم سایت — شب (مشکی/سبز) یا روز (سفید/آبی) */
    theme: "green" | "light";
    texts: { heroLine: string; heroDesc: string };
  };
  ranks: RankMeta[];
  users: User[];
  xpLogs: XpLog[];
  notifications: Notification[];
  quests: Quest[];
  rankLogs: RankLogEntry[];
  missions: Mission[];
  treasury: TreasuryEntry[];
  joinRequests: JoinRequest[];
  tickets: Ticket[];
  messages: ChatMessage[];
  items: ArsenalItem[];
  events: GangEvent[];
  announcements: Announcement[];
  punishments: Punishment[];
  activity: ActivityLog[];
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const DAY = 24 * 60 * 60 * 1000;
