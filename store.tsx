import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import { seed } from "../data/seed";
import {
  ACHIEVEMENTS, DAY, DEFAULT_RANKS, RANK_PALETTE, buildRegistry, levelOf, rankAbove, rankBelow, rankMeta, uid,
  type ArsenalItem, type GangState, type PunishmentType, type RankId, type RankMeta,
  type TicketStatus, type TicketType, type User, type XpLog,
} from "../data/types";
import { SESSION_TTL, fnv1a, isHashed, randomToken, sha256Hex } from "../utils/crypto";

const now = Date.now();
const SAVE_KEY = "yanker-state";
const SESSION_KEY = "yanker-session";

export interface StoreApi {
  state: GangState;
  currentUser: User | null;
  ready: boolean;
  registry: RankMeta[];
  /** ورود — رمز هش می‌شود؛ خطا را برمی‌گرداند، null یعنی موفق */
  login: (username: string, password: string) => Promise<string | null>;
  register: (d: { username: string; password: string; gamertag: string; age: number; phone: string; steamHex: string; otpVerified?: boolean }) => Promise<string | null>;
  resetPasswordByPhone: (username: string, phone: string, newPassword: string) => Promise<string | null>;
  logout: () => void;
  userName: (id: string) => string;
  userOf: (id: string) => User | undefined;
  fmtDate: (ts: number) => string;
  fmtTime: (ts: number) => string;
  cleanText: (s: string) => string;
  sendMessage: (text: string, mentions?: { kind: "user" | "rank"; id: string; label: string }[]) => void;
  addTicket: (t: { type: TicketType; title: string; body: string }) => void;
  setTicketStatus: (id: string, status: TicketStatus, reply?: string) => void;
  addItem: (i: Omit<ArsenalItem, "id" | "addedBy" | "createdAt">) => void;
  updateItemQty: (id: string, delta: number) => void;
  addAnnouncement: (a: { title: string; body: string; pinned: boolean }) => void;
  deleteAnnouncement: (id: string) => void;
  togglePin: (id: string) => void;
  addEvent: (e: { title: string; desc: string; date: number; emoji: string }) => void;
  addPunishment: (p: { userId: string; type: PunishmentType; reason: string; durationHours: number }) => void;
  liftPunishment: (id: string) => void;
  updateBio: (bio: string) => void;
  updateAvatar: (dataUrl: string | null) => void;
  changePassword: (oldP: string, newP: string) => Promise<string | null>;
  markAllRead: () => void;
  addQuest: (q: { name: string; xp: number }) => void;
  deleteQuest: (id: string) => void;
  addMission: (d: { title: string; desc: string; emoji: string; xpReward: number; date: number }) => void;
  joinMission: (id: string) => void;
  leaveMission: (id: string) => void;
  completeMission: (id: string) => void;
  addTreasuryEntry: (d: { title: string; amount: number; ref?: string }) => string | null;
  setTreasuryStatus: (id: string, status: "confirmed" | "rejected") => void;
  deleteTreasuryEntry: (id: string) => void;
  submitJoinRequest: (d: { age: number; history: string; reason: string }) => void;
  setJoinStatus: (id: string, status: "approved" | "rejected") => void;
  importState: (json: string) => string | null;
  grantXp: (userId: string, n: number, note: string) => void;
  promoteFromQueue: (userId: string) => void;
  setUserRank: (userId: string, rank: RankId) => void;
  addRank: (d: { label: string; emoji: string; color?: string; desc?: string; xpReq: number; manage: boolean }) => void;
  updateRank: (id: string, patch: { label?: string; emoji?: string; color?: string; desc?: string; xpReq?: number; manage?: boolean }) => void;
  deleteRank: (id: string) => void;
  moveRank: (id: string, dir: "up" | "down") => void;
  resetRanks: () => void;
  updateSettings: (s: Partial<GangState["settings"]>) => void;
}

const Ctx = createContext<StoreApi | null>(null);

const seedCache: { current: GangState | null } = { current: null };
const getSeed = () => (seedCache.current ??= seed());

function repairState(d: Partial<GangState>): GangState {
  const base = getSeed();
  const hasNewRanks = Array.isArray(d.ranks) && d.ranks.some((r) => r.id === "don");
  const rankAlias: Record<string, string> = {
    leader: "don", coleader: "deputyboss", silver: "consigliere", commander: "underboss",
    headadmin: "commander", admin: "captain", outlaw: "lieutenant", elite: "sergeant",
    veteran: "veteran", soldier: "enforcer", member: "soldier", trial: "recruit",
    rookie: "recruit", novice: "recruit", applicant: "recruit",
  };
  let ranks = d.ranks ?? [];
  let users = d.users ?? [];
  let items = d.items ?? [];
  if (!hasNewRanks) {
    ranks = DEFAULT_RANKS.map((r) => ({ ...r }));
    const valid = new Set(ranks.map((r) => r.id));
    users = (d.users ?? []).map((u) => {
      if (valid.has(u.rank)) return u;
      const alias = rankAlias[u.rank];
      return { ...u, rank: alias && valid.has(alias) ? alias : "recruit" };
    });
    items = (d.items ?? []).map((i) => {
      if (valid.has(i.minRank)) return i;
      const alias = rankAlias[i.minRank];
      return { ...i, minRank: alias && valid.has(alias) ? alias : "recruit" };
    });
  }
  return {
    ...base, ...d, ranks, users, items,
    settings: { ...base.settings, ...(d.settings ?? {}), texts: { ...base.settings.texts, ...(d.settings?.texts ?? {}) } },
    missions: d.missions ?? [], treasury: d.treasury ?? [], joinRequests: d.joinRequests ?? [],
    notifications: d.notifications ?? [], quests: d.quests ?? [], rankLogs: d.rankLogs ?? [], xpLogs: d.xpLogs ?? [],
  };
}

/* 🔐 نشست امن — توکن + انقضا؛ نشست منقضی‌شده خودکار پاک می‌شود */
interface SessionData { id: string; tok: string; exp: number }

function readSession(): SessionData | null {
  try {
    const rawS = localStorage.getItem(SESSION_KEY);
    if (!rawS) return null;
    const s = JSON.parse(rawS) as SessionData;
    if (!s || typeof s.id !== "string" || typeof s.tok !== "string" || typeof s.exp !== "number") {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    if (s.exp < Date.now()) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

function writeSession(id: string) {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ id, tok: randomToken(16), exp: Date.now() + SESSION_TTL } satisfies SessionData)
    );
  } catch { /* ignore */ }
}

/* 🔒 قفل امنیتی ورود — بعد از ۵ تلاش ناموفق، ۱۰ دقیقه قفل */
const GUARD_KEY = "yanker-login-guard";

function registerFailedLogin() {
  try {
    const g = JSON.parse(localStorage.getItem(GUARD_KEY) || "null") as { fails: number; lockUntil: number } | null;
    const fails = (g?.fails ?? 0) + 1;
    const lockUntil = fails >= 5 ? Date.now() + 10 * 60 * 1000 : 0;
    localStorage.setItem(GUARD_KEY, JSON.stringify({ fails, lockUntil }));
  } catch { /* ignore */ }
}

function clearFailedLogins() {
  try { localStorage.removeItem(GUARD_KEY); } catch { /* ignore */ }
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState<GangState | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(() => readSession()?.id ?? null);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  const state: GangState = raw ?? getSeed();

  /* 📦 بارگذاری امن دیتا — با چک‌سام یکپارچگی */
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    (async () => {
      try {
        const saved = localStorage.getItem(SAVE_KEY);
        if (saved) {
          const wrapped = JSON.parse(saved) as { d?: Partial<GangState>; s?: string };
          if (wrapped && wrapped.d && wrapped.s === fnv1a(JSON.stringify(wrapped.d))) {
            setRaw(repairState(wrapped.d));
          } else {
            /* داده دستکاری یا خراب شده — نادیده گرفته می‌شود */
            console.warn("[security] checksum mismatch — stored state ignored");
          }
        }
      } catch { /* ignore */ }

      /* 🔐 مهاجرت رمزها: هر رمز متن‌ساده (دیتای قدیمی/seed) به SHA-256 تبدیل می‌شود */
      try {
        const base = raw ?? getSeed();
        let changed = false;
        const users = await Promise.all(
          base.users.map(async (u) => {
            if (!isHashed(u.password)) {
              changed = true;
              return { ...u, password: "h$" + (await sha256Hex(u.password)) };
            }
            return u;
          })
        );
        if (changed) setRaw({ ...base, users });
      } catch { /* ignore */ }

      setReady(true);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* 💾 ذخیره امن با چک‌سام — دستکاری دیتا در localStorage قابل تشخیص است */
  useEffect(() => {
    if (!loaded.current || !raw) return;
    try {
      const json = JSON.stringify(raw);
      localStorage.setItem(SAVE_KEY, JSON.stringify({ d: raw, s: fnv1a(json) }));
    } catch { /* ignore */ }
  }, [raw]);

  const currentUser = state.users.find((u) => u.id === sessionId) ?? null;
  const registry = useMemo(() => buildRegistry(state.ranks), [state.ranks]);

  const setState = useCallback((fn: (s: GangState) => GangState) => {
    setRaw((s) => fn(s ?? getSeed()));
  }, []);

  /* ─────────────── هلپرها ─────────────── */

  /* 🛡️ پاک‌سازی ورودی — تگ‌ها، کاراکترهای کنترلی و کاراکترهای نامرئی حذف می‌شوند */
  const cleanText = useCallback(
    (s: string) =>
      s
        .replace(/<[^>]*>/g, "")
        .replace(/[<>]/g, "")
        .replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028\u2029\uFEFF]/g, "")
        .replace(/javascript\s*:/gi, "")
        .trim(),
    []
  );

  const fmtDate = useCallback((ts: number) => new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(ts), []);
  const fmtTime = useCallback((ts: number) => new Intl.DateTimeFormat("fa-IR", { timeStyle: "short" }).format(ts), []);

  const pushActivity = (s: GangState, emoji: string, text: string): GangState => ({
    ...s, activity: [{ id: uid(), emoji, text, at: Date.now() }, ...s.activity].slice(0, 200),
  });

  const notify = (s: GangState, emoji: string, text: string, forIds: string[] | null): GangState => {
    const n = { id: uid(), emoji, text, at: Date.now(), read: false, forId: null as string | null };
    const items = forIds === null ? [n] : forIds.map((id) => ({ ...n, id: uid(), forId: id }));
    return { ...s, notifications: [...items, ...s.notifications].slice(0, 300) };
  };

  const addLog = (s: GangState, log: XpLog): GangState => ({ ...s, xpLogs: [log, ...s.xpLogs].slice(0, 300) });

  const addRankLog = (s: GangState, userId: string, from: string, to: string, byId: string): GangState => ({
    ...s, rankLogs: [{ id: uid(), userId, from, to, byId, at: Date.now() }, ...s.rankLogs].slice(0, 300),
  });

  const grantAchievement = (s: GangState, userId: string, achId: string): GangState => {
    const u = s.users.find((x) => x.id === userId);
    if (!u || u.achievements.includes(achId)) return s;
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach) return s;
    const bonus = s.settings.achXp;
    let ns: GangState = {
      ...s,
      users: s.users.map((x) => x.id === userId ? { ...x, achievements: [...x.achievements, achId], xp: x.xp + bonus, totalXp: x.totalXp + bonus } : x),
    };
    ns = addLog(ns, { id: uid(), userId, delta: bonus, note: `دستاورد «${ach.name}»`, byId: null, at: Date.now() });
    ns = pushActivity(ns, "🏆", `${u.gamertag} دستاورد «${ach.name}» را گرفت +${bonus.toLocaleString("fa-IR")} XP`);
    ns = notify(ns, "🏆", `دستاورد «${ach.name}» برای تو باز شد! +${bonus.toLocaleString("fa-IR")} XP`, [userId]);
    return ns;
  };

  const myMeta = (s: GangState, meId: string): RankMeta | undefined => {
    const meU = s.users.find((x) => x.id === meId);
    if (!meU) return undefined;
    return rankMeta(meU.rank, buildRegistry(s.ranks));
  };

  const normPhone = (p: string) => {
    let s = p.split("").map((c) => {
      const i = "۰۱۲۳۴۵۶۷۸۹".indexOf(c);
      if (i >= 0) return String(i);
      const j = "٠١٢٣٤٥٦٧٨٩".indexOf(c);
      if (j >= 0) return String(j);
      return c;
    }).join("").replace(/[^0-9]/g, "");
    if (s.startsWith("98") && s.length === 12) s = "0" + s.slice(2);
    return s;
  };

  /* ─────────────── ورود / ثبت‌نام ─────────────── */

  const login = useCallback(async (username: string, password: string): Promise<string | null> => {
    /* 🔒 قفل امنیتی — بعد از ۵ تلاش ناموفق، ۱۰ دقیقه قفل */
    try {
      const g = JSON.parse(localStorage.getItem(GUARD_KEY) || "null") as { fails: number; lockUntil: number } | null;
      if (g && g.lockUntil > Date.now()) {
        const mins = Math.ceil((g.lockUntil - Date.now()) / 60000);
        return `به دلیل تلاش‌های ناموفق زیاد، ورود تا ${mins.toLocaleString("fa-IR")} دقیقه دیگر قفل است.`;
      }
    } catch { /* ignore */ }

    const u = state.users.find((x) => x.username === username.trim());
    if (!u) {
      registerFailedLogin();
      return "نام کاربری یا رمز اشتباه است";
    }
    const hash = "h$" + (await sha256Hex(password));
    const ok = u.password === hash || (!isHashed(u.password) && u.password === password);
    if (!ok) {
      registerFailedLogin();
      return "نام کاربری یا رمز اشتباه است";
    }
    /* مهاجرت خودکار رمز قدیمی به هش */
    if (!isHashed(u.password)) {
      setState((s) => ({ ...s, users: s.users.map((x) => (x.id === u.id ? { ...x, password: hash } : x)) }));
    }
    clearFailedLogins();
    setSessionId(u.id);
    writeSession(u.id);
    return null;
  }, [state.users, setState]);

  const logout = useCallback(() => {
    setSessionId(null);
    try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  }, []);

  const register = useCallback(async (d: { username: string; password: string; gamertag: string; age: number; phone: string; steamHex: string; otpVerified?: boolean }): Promise<string | null> => {
    const uname = cleanText(d.username).toLowerCase().trim();
    const pass = d.password.trim();
    const gt = cleanText(d.gamertag).slice(0, 24);
    const phone = normPhone(d.phone);
    const hex = cleanText(d.steamHex).trim();
    if (!uname || uname.length < 3) return "نام کاربری حداقل ۳ حرف باشد.";
    if (!pass || pass.length < 4) return "رمز عبور حداقل ۴ حرف باشد.";
    if (!gt) return "نام گیم‌تگ (Gamertag) الزامی است.";
    if (!d.age || d.age < 8 || d.age > 99) return "سن باید بین ۸ تا ۹۹ باشد.";
    if (!/^09\d{9}$/.test(phone)) return "شماره موبایل معتبر وارد کنید — ۱۱ رقم و با ۰۹ شروع شود (مثل ۰۹۱۲۱۲۳۴۵۶۷).";
    if (hex.length < 8) return "استیم هگز معتبر وارد کنید.";
    /* 🔐 رمز با SHA-256 هش می‌شود — متن‌ساده ذخیره نمی‌شود */
    const passHash = "h$" + (await sha256Hex(pass));
    let err: string | null = null;
    setState((s) => {
      if (s.users.some((u) => u.username === uname)) { err = "این نام کاربری قبلاً گرفته شده."; return s; }
      if (s.users.some((u) => normPhone(u.phone) === phone)) { err = "این شماره قبلاً ثبت‌نام کرده — هر شماره فقط یک‌بار."; return s; }
      if (s.users.some((u) => u.steamHex.toLowerCase() === hex.toLowerCase())) { err = "این استیم هگز قبلاً ثبت شده — هر هگز فقط یک‌بار."; return s; }
      const newUser: User = {
        id: uid(), username: uname, password: passHash, gamertag: gt, age: Math.trunc(d.age),
        phone, steamHex: hex, rank: "recruit", xp: 0, totalXp: 0, bio: "تازه‌وارد گنگ 🌱",
        verified: !!d.otpVerified, achievements: [], joinedAt: Date.now(), createdAt: Date.now(),
      };
      let ns: GangState = { ...s, users: [...s.users, newUser] };
      ns = pushActivity(ns, "🛂", `${gt} به گنگ پیوست`);
      ns = notify(ns, "🛂", `${gt} ثبت‌نام کرد — درخواست عضویت بده تا بررسی شود`, [newUser.id]);
      setSessionId(newUser.id);
      writeSession(newUser.id);
      return ns;
    });
    return err;
  }, [cleanText, setState]);

  const resetPasswordByPhone = useCallback(async (username: string, phone: string, newPassword: string): Promise<string | null> => {
    const uname = cleanText(username).toLowerCase().trim();
    const ph = normPhone(phone);
    const np = newPassword.trim();
    if (!uname) return "نام کاربری را وارد کنید.";
    if (!/^09\d{9}$/.test(ph)) return "شماره موبایل معتبر وارد کنید — ۱۱ رقم و با ۰۹ شروع شود.";
    if (!np || np.length < 4) return "رمز جدید حداقل ۴ حرف باشد.";
    /* 🔐 رمز جدید هش می‌شود */
    const passHash = "h$" + (await sha256Hex(np));
    let err: string | null = null;
    setState((s) => {
      const u = s.users.find((x) => x.username === uname && normPhone(x.phone) === ph);
      if (!u) { err = "کاربری با این نام و شماره پیدا نشد."; return s; }
      return { ...s, users: s.users.map((x) => x.id === u.id ? { ...x, password: passHash } : x) };
    });
    return err;
  }, [cleanText, setState]);

  /* ─────────────── هویت کاربران ─────────────── */

  const userName = useCallback((id: string) => {
    const u = getSeed().users.find((x) => x.id === id);
    return u?.gamertag ?? "کاربر ناشناس";
  }, []);

  const userOf = useCallback((id: string) => state.users.find((u) => u.id === id), [state.users]);

  /* ─────────────── چت ─────────────── */

  const sendMessage = useCallback((text: string, mentions?: { kind: "user" | "rank"; id: string; label: string }[]) => {
    if (!currentUser) return;
    setState((s) => {
      const me = s.users.find((u) => u.id === currentUser.id);
      if (!me) return s;
      /* بن یا میوت فعال؟ */
      const pun = s.punishments.find((p) => p.userId === me.id && p.active && p.type !== "warn" && (p.expiresAt === null || p.expiresAt > Date.now()));
      if (pun) return s;
      const clean = cleanText(text).slice(0, 500);
      if (!clean) return s;
      let ns: GangState = {
        ...s,
        messages: [...s.messages, { id: uid(), userId: me.id, text: clean, at: Date.now(), mentions: mentions && mentions.length > 0 ? mentions : undefined }].slice(-200),
      };
      const count = ns.messages.filter((m) => m.userId === me.id).length;
      if (count >= 10) ns = grantAchievement(ns, me.id, "chat10");

      /* 🔔 اعلان به تگ‌شده‌ها — تگ عضو یا تگ رنک (همه اعضای آن رنک) */
      if (mentions && mentions.length > 0) {
        const targets = new Set<string>();
        mentions.forEach((m) => {
          if (m.kind === "user") {
            if (m.id !== me.id) targets.add(m.id);
          } else {
            s.users.forEach((u) => {
              if (u.rank === m.id && u.id !== me.id) targets.add(u.id);
            });
          }
        });
        if (targets.size > 0) {
          const preview = clean.length > 60 ? clean.slice(0, 60) + "…" : clean;
          ns = notify(ns, "💬", `${me.gamertag} در چت گنگ تگت کرد — «${preview}»`, [...targets]);
        }
      }
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  /* ─────────────── تیکت‌ها ─────────────── */

  const addTicket = useCallback((t: { type: TicketType; title: string; body: string }) => {
    if (!currentUser) return;
    setState((s) => {
      const me = s.users.find((u) => u.id === currentUser.id);
      if (!me) return s;
      const title = cleanText(t.title).slice(0, 80) || "بدون عنوان";
      const body = cleanText(t.body).slice(0, 1000);
      const tk = { id: uid(), userId: me.id, type: t.type, title, body, status: "open" as TicketStatus, createdAt: Date.now(), replies: [] };
      let ns: GangState = { ...s, tickets: [tk, ...s.tickets] };
      ns = pushActivity(ns, "🎫", `${me.gamertag} تیکت «${title}» ثبت کرد`);
      const mgrIds = ns.users.filter((x) => rankMeta(x.rank, buildRegistry(ns.ranks))?.manage).map((x) => x.id);
      ns = notify(ns, "🎫", `تیکت جدید از ${me.gamertag}: «${title}»`, mgrIds);
      ns = grantAchievement(ns, me.id, "first_ticket");
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const setTicketStatus = useCallback((id: string, status: TicketStatus, reply?: string) => {
    if (!currentUser) return;
    setState((s) => {
      const t = s.tickets.find((x) => x.id === id);
      if (!t) return s;
      let ns: GangState = {
        ...s,
        tickets: s.tickets.map((x) => x.id === id
          ? {
              ...x, status,
              replies: reply && reply.trim() ? [...x.replies, { text: cleanText(reply).slice(0, 500), byId: currentUser.id, at: Date.now() }] : x.replies,
            }
          : x),
      };
      ns = notify(ns, "🎫", `تیکت «${t.title}» → ${status === "closed" ? "بسته شد" : status === "in_progress" ? "در حال بررسی است" : "باز شد"}`, [t.userId]);
      const replied = ns.tickets.filter((x) => x.replies.some((r) => r.byId === currentUser.id)).length;
      if (replied >= 5) ns = grantAchievement(ns, currentUser.id, "tickets5");
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  /* ─────────────── انبار گنگ ─────────────── */

  const addItem = useCallback((i: Omit<ArsenalItem, "id" | "addedBy" | "createdAt">) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const item: ArsenalItem = { ...i, id: uid(), addedBy: currentUser.id, createdAt: Date.now() };
      let ns: GangState = { ...s, items: [item, ...s.items] };
      ns = pushActivity(ns, "📦", `${currentUser.gamertag} آیتم «${item.name}» را به انبار اضافه کرد`);
      return ns;
    });
  }, [currentUser, setState]);

  const updateItemQty = useCallback((id: string, delta: number) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, items: s.items.map((i) => i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i) };
    });
  }, [currentUser, setState]);

  /* ─────────────── اعلان‌ها و رویدادها ─────────────── */

  const addAnnouncement = useCallback((a: { title: string; body: string; pinned: boolean }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const ann = { id: uid(), title: cleanText(a.title).slice(0, 80) || "بدون عنوان", body: cleanText(a.body).slice(0, 500), pinned: !!a.pinned, authorId: currentUser.id, createdAt: Date.now() };
      let ns: GangState = { ...s, announcements: [ann, ...s.announcements] };
      ns = pushActivity(ns, "📢", `${currentUser.gamertag} اعلان «${ann.title}» را منتشر کرد`);
      ns = notify(ns, "📢", `اعلان جدید: «${ann.title}»`, null);
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const deleteAnnouncement = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, announcements: s.announcements.filter((a) => a.id !== id) };
    });
  }, [currentUser, setState]);

  const togglePin = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, announcements: s.announcements.map((a) => a.id === id ? { ...a, pinned: !a.pinned } : a) };
    });
  }, [currentUser, setState]);

  const addEvent = useCallback((e: { title: string; desc: string; date: number; emoji: string }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const ev = { id: uid(), title: cleanText(e.title).slice(0, 60), desc: cleanText(e.desc).slice(0, 200), date: e.date, emoji: cleanText(e.emoji) || "📅" };
      let ns: GangState = { ...s, events: [...s.events, ev].sort((a, b) => a.date - b.date) };
      ns = pushActivity(ns, "📅", `رویداد «${ev.title}» به تقویم گنگ اضافه شد`);
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  /* ─────────────── پانیشمنت ─────────────── */

  const addPunishment = useCallback((p: { userId: string; type: PunishmentType; reason: string; durationHours: number }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const target = s.users.find((u) => u.id === p.userId);
      if (!target) return s;
      const tR = rankMeta(target.rank, buildRegistry(s.ranks));
      if (tR.level >= meR.level) return s;
      const hours = Math.max(0, Math.trunc(p.durationHours));
      const pun = {
        id: uid(), userId: p.userId, type: p.type, reason: cleanText(p.reason).slice(0, 200) || "بدون دلیل",
        durationHours: hours, issuedBy: currentUser.id, createdAt: Date.now(),
        expiresAt: hours > 0 ? Date.now() + hours * 3600000 : null, active: true,
      };
      let ns: GangState = { ...s, punishments: [pun, ...s.punishments] };
      ns = pushActivity(ns, "⚖️", `${currentUser.gamertag} برای ${target.gamertag} پانیشمنت ثبت کرد: ${p.type}`);
      ns = notify(ns, "⚖️", `برای تو پانیشمنت ثبت شد (${p.type}) — ${pun.reason}`, [p.userId]);
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const liftPunishment = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, punishments: s.punishments.map((p) => p.id === id ? { ...p, active: false } : p) };
    });
  }, [currentUser, setState]);

  /* ─────────────── پروفایل ─────────────── */

  const updateBio = useCallback((bio: string) => {
    if (!currentUser) return;
    setState((s) => ({
      ...s, users: s.users.map((u) => u.id === currentUser.id ? { ...u, bio: cleanText(bio).slice(0, 120) } : u),
    }));
  }, [currentUser, cleanText, setState]);

  const updateAvatar = useCallback((dataUrl: string | null) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, users: s.users.map((u) => u.id === currentUser.id ? { ...u, avatar: dataUrl } : u) };
    });
  }, [currentUser, setState]);

  const changePassword = useCallback(async (oldP: string, newP: string): Promise<string | null> => {
    if (!currentUser) return "اول وارد شو";
    const oldHash = "h$" + (await sha256Hex(oldP));
    const ok = currentUser.password === oldHash || (!isHashed(currentUser.password) && currentUser.password === oldP);
    if (!ok) return "رمز فعلی اشتباه است.";
    if (!newP.trim() || newP.trim().length < 4) return "رمز جدید حداقل ۴ حرف باشد.";
    /* 🔐 رمز جدید هش می‌شود */
    const newHash = "h$" + (await sha256Hex(newP.trim()));
    setState((s) => ({ ...s, users: s.users.map((u) => u.id === currentUser.id ? { ...u, password: newHash } : u) }));
    return null;
  }, [currentUser, setState]);

  const markAllRead = useCallback(() => {
    if (!currentUser) return;
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => (n.forId === null || n.forId === currentUser.id) ? { ...n, read: true } : n),
    }));
  }, [currentUser, setState]);

  /* ─────────────── کوئست‌ها ─────────────── */

  const addQuest = useCallback((q: { name: string; xp: number }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, quests: [...s.quests, { id: uid(), name: cleanText(q.name).slice(0, 60), xp: Math.max(0, Math.trunc(q.xp)) }] };
    });
  }, [currentUser, cleanText, setState]);

  const deleteQuest = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, quests: s.quests.filter((q) => q.id !== id) };
    });
  }, [currentUser, setState]);

  /* ─────────────── 🎯 عملیات‌های گنگ ─────────────── */

  const addMission = useCallback((d: { title: string; desc: string; emoji: string; xpReward: number; date: number }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const m = {
        id: uid(), title: cleanText(d.title).slice(0, 60), desc: cleanText(d.desc).slice(0, 200),
        emoji: cleanText(d.emoji) || "🎯", xpReward: Math.max(0, Math.trunc(d.xpReward)), date: d.date,
        status: "upcoming" as const, participants: [], byId: currentUser.id, createdAt: Date.now(),
      };
      let ns: GangState = { ...s, missions: [m, ...s.missions] };
      ns = pushActivity(ns, "🎯", `عملیات «${m.title}» تعریف شد — جایزه ${m.xpReward.toLocaleString("fa-IR")} XP`);
      ns = notify(ns, "🎯", `عملیات جدید: «${m.title}» — جایزه ${m.xpReward.toLocaleString("fa-IR")} XP`, null);
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const joinMission = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const m = s.missions.find((x) => x.id === id);
      if (!m || m.status !== "upcoming" || m.participants.includes(currentUser.id)) return s;
      return { ...s, missions: s.missions.map((x) => x.id === id ? { ...x, participants: [...x.participants, currentUser.id] } : x) };
    });
  }, [currentUser, setState]);

  const leaveMission = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => ({
      ...s, missions: s.missions.map((x) => x.id === id ? { ...x, participants: x.participants.filter((p) => p !== currentUser.id) } : x),
    }));
  }, [currentUser, setState]);

  const completeMission = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const m = s.missions.find((x) => x.id === id);
      if (!m || m.status !== "upcoming") return s;
      let ns: GangState = { ...s, missions: s.missions.map((x) => x.id === id ? { ...x, status: "completed" as const } : x) };
      ns = pushActivity(ns, "🏁", `عملیات «${m.title}» تمام شد — ${m.participants.length.toLocaleString("fa-IR")} نفر هر کدام ${m.xpReward.toLocaleString("fa-IR")} XP گرفتند`);
      ns = notify(ns, "🏁", `عملیات «${m.title}» تمام شد! +${m.xpReward.toLocaleString("fa-IR")} XP گرفتی`, m.participants);
      return ns;
    });
  }, [currentUser, setState]);

  /* ─────────────── 💰 خزانه گنگ ─────────────── */

  const addTreasuryEntry = useCallback((d: { title: string; amount: number; ref?: string }): string | null => {
    if (!currentUser) return "اول وارد شو";
    const amt = Math.trunc(d.amount);
    if (!amt) return "مبلغ نامعتبر است.";
    const title = cleanText(d.title);
    const ref = (d.ref ?? "").trim();
    /* 💸 واریز بدون رسید/شماره پیگیری ثبت نمی‌شود — پول الکی اضافه نمی‌شود */
    if (amt > 0 && ref.length < 4) return "برای واریز، شماره پیگیری/رسید را وارد کن — بدون رسید پولی به خزانه اضافه نمی‌شود.";
    if (amt < 0 && !title) return "برای برداشت حتماً دلیل بنویس تا معلوم شود چرا برداشت شده.";
    let err: string | null = null;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR) return s;
      const lvl = meR.level;
      if (amt < 0 && lvl < 9) { err = "برداشت فقط برای رنک ۹ به بالا مجاز است."; return s; }
      const e = {
        id: uid(),
        title: title || (amt > 0 ? "واریز به خزانه" : "برداشت از خزانه"),
        amount: amt,
        byId: currentUser.id,
        at: Date.now(),
        ref: amt > 0 ? ref : undefined,
        /* واریز: در انتظار تایید مدیریت — برداشت (فقط ادمین): مستقیم ثبت می‌شود */
        status: amt > 0 ? ("pending" as const) : ("confirmed" as const),
      };
      let ns: GangState = { ...s, treasury: [e, ...s.treasury].slice(0, 200) };
      if (amt > 0) {
        ns = pushActivity(ns, "💸", `${currentUser.gamertag} درخواست واریز ${amt.toLocaleString("fa-IR")} ثبت کرد — در انتظار تایید مدیریت`);
        const mgrIds = ns.users
          .filter((x) => rankMeta(x.rank, buildRegistry(ns.ranks))?.manage)
          .map((x) => x.id)
          .filter((id) => id !== currentUser.id);
        ns = notify(ns, "💸", `${currentUser.gamertag} ${amt.toLocaleString("fa-IR")} واریز کرده (رسید: ${ref}) — بررسی و تایید کن`, mgrIds);
      } else {
        ns = pushActivity(ns, "💰", `${currentUser.gamertag} از خزانه برداشت کرد — ${e.title}`);
      }
      return ns;
    });
    return err;
  }, [currentUser, cleanText, setState]);

  /* ✅ تایید/رد واریز توسط مدیریت — فقط بعد از تایید، پول وارد موجودی می‌شود */
  const setTreasuryStatus = useCallback((id: string, status: "confirmed" | "rejected") => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const e = s.treasury.find((x) => x.id === id);
      if (!e || e.status === "confirmed" || e.status === "rejected") return s;
      let ns: GangState = { ...s, treasury: s.treasury.map((x) => (x.id === id ? { ...x, status } : x)) };
      const owner = s.users.find((u) => u.id === e.byId);
      if (status === "confirmed") {
        ns = pushActivity(ns, "✅", `${currentUser.gamertag} واریز ${owner?.gamertag ?? "—"} (${e.amount.toLocaleString("fa-IR")}) را تایید کرد`);
        ns = notify(ns, "✅", `واریز ${e.amount.toLocaleString("fa-IR")} تومان به خزانه تایید شد`, [e.byId]);
      } else {
        ns = pushActivity(ns, "❌", `${currentUser.gamertag} واریز ${owner?.gamertag ?? "—"} را رد کرد`);
        ns = notify(ns, "❌", "واریزت به خزانه رد شد — با مدیریت صحبت کن", [e.byId]);
      }
      return ns;
    });
  }, [currentUser, setState]);

  const deleteTreasuryEntry = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      return { ...s, treasury: s.treasury.filter((e) => e.id !== id) };
    });
  }, [currentUser, setState]);

  /* ─────────────── 🛂 درخواست‌های عضویت ─────────────── */

  const submitJoinRequest = useCallback((d: { age: number; history: string; reason: string }) => {
    if (!currentUser) return;
    setState((s) => {
      const meU = s.users.find((x) => x.id === currentUser.id);
      if (!meU || rankMeta(meU.rank, buildRegistry(s.ranks)).level !== 1) return s;
      if (s.joinRequests.some((j) => j.userId === currentUser.id && j.status === "pending")) return s;
      const req = {
        id: uid(), userId: currentUser.id, age: Math.max(8, Math.min(99, Math.trunc(d.age))),
        history: cleanText(d.history) || "—", reason: cleanText(d.reason) || "—",
        status: "pending" as const, createdAt: Date.now(),
      };
      let ns: GangState = { ...s, joinRequests: [req, ...s.joinRequests] };
      ns = pushActivity(ns, "🛂", `${meU.gamertag} درخواست عضویت رسمی داد`);
      const mgrIds = ns.users.filter((x) => rankMeta(x.rank, buildRegistry(ns.ranks))?.manage).map((x) => x.id).filter((id) => id !== currentUser.id);
      ns = notify(ns, "🛂", `${meU.gamertag} درخواست عضویت داد — بررسی کن`, mgrIds);
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const setJoinStatus = useCallback((id: string, status: "approved" | "rejected") => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const req = s.joinRequests.find((x) => x.id === id);
      if (!req || req.status !== "pending") return s;
      let ns: GangState = { ...s, joinRequests: s.joinRequests.map((x) => (x.id === id ? { ...x, status } : x)) };
      const target = s.users.find((u) => u.id === req.userId);
      if (status === "approved" && target) {
        const reg = buildRegistry(ns.ranks);
        const next = rankAbove(target.rank, reg);
        if (next) {
          ns = { ...ns, users: ns.users.map((u) => (u.id === target.id ? { ...u, rank: next.id, verified: true } : u)) };
          ns = addRankLog(ns, target.id, target.rank, next.id, currentUser.id);
          ns = pushActivity(ns, "✅", `${currentUser.gamertag} درخواست ${target.gamertag} را تایید کرد و رنکش به «${next.label}» رفت`);
          ns = notify(ns, "✅", `درخواست عضویتت تایید شد! رنک تو: «${next.label}»`, [target.id]);
        }
      } else {
        ns = pushActivity(ns, "❌", `${currentUser.gamertag} درخواست ${target?.gamertag ?? "یکی از متقاضیان"} را رد کرد`);
        if (target) ns = notify(ns, "❌", "درخواست عضویتت رد شد — با مدیریت صحبت کن", [target.id]);
      }
      return ns;
    });
  }, [currentUser, setState]);

  /* 💾 بازیابی بکاپ */
  const importState = useCallback((json: string): string | null => {
    try {
      const d = JSON.parse(json) as Partial<GangState>;
      if (!d || !Array.isArray(d.users) || !Array.isArray(d.ranks)) return "فایل بکاپ نامعتبر است.";
      const merged: GangState = {
        ...(d as GangState),
        settings: {
          achXp: 10, gangName: "یانکر", gangTag: "YNK", discordLink: "", discordWebhook: "",
          webhookEnabled: false, favicon: "🏴", theme: "green",
          ...(d.settings ?? {}),
          texts: { heroLine: "قدرت گنگ رو", heroDesc: "", ...(d.settings?.texts ?? {}) },
        },
        notifications: d.notifications ?? [], quests: d.quests ?? [], rankLogs: d.rankLogs ?? [],
        missions: d.missions ?? [], treasury: d.treasury ?? [], joinRequests: d.joinRequests ?? [],
      };
      setRaw(merged);
      return null;
    } catch {
      return "خواندن فایل بکاپ ناموفق بود.";
    }
  }, []);

  /* ═══════════════ سیستم XP و رنک پویا ═══════════════ */

  const grantXp = useCallback((userId: string, n: number, note: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const reg = buildRegistry(s.ranks);
      const target = s.users.find((u) => u.id === userId);
      if (!target) return s;
      const tR = rankMeta(target.rank, reg);
      if (tR.level >= meR.level) return s;
      const delta = Math.trunc(n);
      if (!delta) return s;
      const nx = Math.max(0, target.xp + delta);
      const nt = Math.max(0, target.totalXp + delta);
      const cleanNote = cleanText(note) || "بدون توضیح";
      let ns: GangState = { ...s, users: s.users.map((u) => (u.id === userId ? { ...u, xp: nx, totalXp: nt } : u)) };
      ns = addLog(ns, { id: uid(), userId, delta, note: cleanNote, byId: currentUser.id, at: Date.now() });
      ns = pushActivity(ns, "⚡", delta > 0
        ? `${currentUser.gamertag} به ${target.gamertag} ${delta.toLocaleString("fa-IR")} XP داد — ${cleanNote}`
        : `${currentUser.gamertag} از ${target.gamertag} ${(-delta).toLocaleString("fa-IR")} XP کم کرد — ${cleanNote}`);
      if (nt >= 500) ns = grantAchievement(ns, userId, "xp500");
      ns = notify(ns, delta > 0 ? "⚡" : "⚠️", delta > 0
        ? `${delta.toLocaleString("fa-IR")} XP گرفتی — ${cleanNote}`
        : `${(-delta).toLocaleString("fa-IR")} XP از تو کم شد — ${cleanNote}`, [userId]);
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const promoteFromQueue = useCallback((userId: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const reg = buildRegistry(s.ranks);
      const target = s.users.find((u) => u.id === userId);
      if (!target) return s;
      const tR = rankMeta(target.rank, reg);
      if (tR.level >= meR.level) return s;
      const next = rankAbove(target.rank, reg);
      if (!next || next.xpReq <= 0) return s;
      if (target.xp < next.xpReq) return s;
      let ns: GangState = { ...s, users: s.users.map((u) => u.id === userId ? { ...u, rank: next.id, xp: u.xp - next.xpReq } : u) };
      ns = addLog(ns, { id: uid(), userId, delta: -next.xpReq, note: `ارتقا به رنک «${next.label}»`, byId: currentUser.id, at: Date.now() });
      ns = pushActivity(ns, "📈", `${currentUser.gamertag} رنک ${target.gamertag} را به «${next.label}» ارتقا داد — ${next.xpReq.toLocaleString("fa-IR")} XP مصرف شد`);
      ns = addRankLog(ns, userId, tR.id, next.id, currentUser.id);
      ns = notify(ns, "📈", `تبریک! رنکت به «${next.label}» ارتقا یافت`, [userId]);
      if (next.id === "soldier") ns = grantAchievement(ns, userId, "official_member");
      return ns;
    });
  }, [currentUser, setState]);

  const setUserRank = useCallback((userId: string, rankId: RankId) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const reg = buildRegistry(s.ranks);
      const target = s.users.find((u) => u.id === userId);
      if (!target) return s;
      const tR = rankMeta(target.rank, reg);
      if (tR.level >= meR.level) return s;
      const nr = rankMeta(rankId, reg);
      if (nr.id === tR.id) return s;
      if (nr.level >= meR.level) return s;
      let ns: GangState = { ...s, users: s.users.map((u) => (u.id === userId ? { ...u, rank: nr.id } : u)) };
      const dir = nr.level > tR.level ? "ارتقا" : "تنزل";
      ns = pushActivity(ns, "📈", `${currentUser.gamertag} رنک ${target.gamertag} را از «${tR.label}» به «${nr.label}» تغییر داد (${dir}ی دستی)`);
      ns = addRankLog(ns, userId, tR.id, nr.id, currentUser.id);
      ns = notify(ns, "📈", `رنکت از «${tR.label}» به «${nr.label}» تغییر کرد`, [userId]);
      return ns;
    });
  }, [currentUser, setState]);

  const addRank = useCallback((d: { label: string; emoji: string; color?: string; desc?: string; xpReq: number; manage: boolean }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const palette = RANK_PALETTE[s.ranks.length % RANK_PALETTE.length];
      const topLevel = s.ranks.reduce((mx, r) => Math.max(mx, r.level), 0);
      const nr: RankMeta = {
        id: uid(), label: cleanText(d.label) || "رنک جدید", emoji: cleanText(d.emoji) || "🎖️",
        level: topLevel + 1, color: d.color?.trim() || palette.color, bg: palette.bg, border: palette.border,
        desc: cleanText(d.desc || "") || "رنک تازه‌ای که همین حالا به اوج رسید.",
        image: null, xpReq: Math.max(0, Math.trunc(d.xpReq)), manage: meR.manage ? true : !!d.manage,
      };
      const ranks = [...s.ranks, nr];
      const users = s.users.map((u) => (u.id === currentUser.id ? { ...u, rank: nr.id } : u));
      let ns: GangState = { ...s, ranks, users };
      ns = pushActivity(ns, "👑", `رنک جدید «${nr.label}» با جایگاه ${nr.level.toLocaleString("fa-IR")} ساخته شد و ${currentUser.gamertag} به آن منتقل شد`);
      ns = notify(ns, "👑", `رنک جدید «${nr.label}» به گنگ اضافه شد`, s.users.map((x) => x.id));
      return ns;
    });
  }, [currentUser, cleanText, setState]);

  const updateRank = useCallback((id: string, patch: { label?: string; emoji?: string; color?: string; desc?: string; xpReq?: number; manage?: boolean }) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const r = s.ranks.find((x) => x.id === id);
      if (!r) return s;
      if (r.level > meR.level) return s;
      if (patch.manage === false && r.id === meR.id) return s;
      if (patch.manage === false && r.manage) {
        const others = s.ranks.filter((x) => x.id !== r.id && x.manage);
        if (others.length === 0) return s;
      }
      const ranks = s.ranks.map((x) => x.id === id ? {
        ...x, label: patch.label?.trim() || x.label, emoji: patch.emoji?.trim() || x.emoji,
        color: patch.color?.trim() || x.color, desc: patch.desc?.trim() || x.desc,
        xpReq: patch.xpReq !== undefined ? Math.max(0, Math.trunc(patch.xpReq)) : x.xpReq,
        manage: patch.manage !== undefined ? !!patch.manage : x.manage,
      } : x);
      let ns: GangState = { ...s, ranks };
      ns = pushActivity(ns, "🎨", `${currentUser.gamertag} رنک «${patch.label?.trim() || r.label}» را ویرایش کرد`);
      return ns;
    });
  }, [currentUser, setState]);

  const deleteRank = useCallback((id: string) => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const reg = buildRegistry(s.ranks);
      const r = s.ranks.find((x) => x.id === id);
      if (!r) return s;
      const maxLevel = s.ranks.reduce((mx, x) => Math.max(mx, x.level), 1);
      if (r.level === maxLevel) return s;
      if (r.level > meR.level) return s;
      if (r.id === meR.id) return s;
      if (r.manage) {
        const others = s.ranks.filter((x) => x.id !== r.id && x.manage);
        if (others.length === 0) return s;
      }
      const lower = rankBelow(r.id, reg);
      if (!lower) return s;
      const users = s.users.map((u) => (u.rank === r.id ? { ...u, rank: lower.id } : u));
      const ranks = s.ranks.filter((x) => x.id !== r.id).map((x) => (x.level > r.level ? { ...x, level: x.level - 1 } : x));
      let ns: GangState = { ...s, users, ranks };
      ns = pushActivity(ns, "🗑️", `رنک «${r.label}» حذف شد و اعضایش به «${lower.label}» منتقل شدند`);
      return ns;
    });
  }, [currentUser, setState]);

  const moveRank = useCallback((id: string, dir: "up" | "down") => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const r = s.ranks.find((x) => x.id === id);
      if (!r) return s;
      const targetLvl = dir === "up" ? r.level + 1 : r.level - 1;
      const nb = s.ranks.find((x) => x.level === targetLvl);
      if (!nb) return s;
      const ranks = s.ranks.map((x) => x.id === nb.id ? { ...x, level: r.level } : x.id === r.id ? { ...x, level: targetLvl } : x);
      return { ...s, ranks };
    });
  }, [currentUser, setState]);

  const resetRanks = useCallback(() => {
    if (!currentUser) return;
    setState((s) => {
      const meR = myMeta(s, currentUser.id);
      if (!meR || !meR.manage) return s;
      const ranks = DEFAULT_RANKS.map((r) => ({ ...r }));
      const valid = new Set(ranks.map((r) => r.id));
      const users = s.users.map((u) => (valid.has(u.rank) ? u : { ...u, rank: "recruit" }));
      let ns: GangState = { ...s, ranks, users };
      ns = pushActivity(ns, "🎨", `${currentUser.gamertag} رنک‌ها را به حالت پیش‌فرض برگرداند`);
      return ns;
    });
  }, [currentUser, setState]);

  const updateSettings = useCallback((st: Partial<GangState["settings"]>) => {
    setState((s) => {
      const prev = s.settings;
      return {
        ...s,
        settings: {
          ...prev,
          gangName: st.gangName !== undefined ? cleanText(st.gangName) || "یانکر" : prev.gangName,
          gangTag: st.gangTag !== undefined ? cleanText(st.gangTag) || "YNK" : prev.gangTag,
          achXp: st.achXp !== undefined ? Math.max(0, Math.trunc(st.achXp)) : prev.achXp,
          discordLink: st.discordLink !== undefined ? cleanText(st.discordLink).slice(0, 200) : prev.discordLink,
          discordWebhook: st.discordWebhook !== undefined ? st.discordWebhook.trim().slice(0, 300) : prev.discordWebhook,
          webhookEnabled: st.webhookEnabled !== undefined ? !!st.webhookEnabled : prev.webhookEnabled,
          favicon: st.favicon !== undefined ? st.favicon : prev.favicon,
          theme: st.theme !== undefined ? st.theme : prev.theme,
          texts: {
            ...prev.texts,
            heroLine: st.texts?.heroLine !== undefined ? cleanText(st.texts.heroLine).slice(0, 60) || "قدرت گنگ رو" : prev.texts.heroLine,
            heroDesc: st.texts?.heroDesc !== undefined ? cleanText(st.texts.heroDesc).slice(0, 200) : prev.texts.heroDesc,
          },
        },
      };
    });
  }, [cleanText, setState]);

  const api: StoreApi = {
    state, currentUser, ready, registry,
    login, register, resetPasswordByPhone, logout, userName, userOf, fmtDate, fmtTime, cleanText,
    sendMessage, addTicket, setTicketStatus, addItem, updateItemQty,
    addAnnouncement, deleteAnnouncement, togglePin, addEvent, addPunishment,
    liftPunishment, updateBio, updateAvatar, changePassword, markAllRead,
    addQuest, deleteQuest, importState,
    addMission, joinMission, leaveMission, completeMission,
    addTreasuryEntry, setTreasuryStatus, deleteTreasuryEntry,
    submitJoinRequest, setJoinStatus,
    grantXp, promoteFromQueue, setUserRank,
    addRank, updateRank, deleteRank, moveRank, resetRanks, updateSettings,
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useData باید داخل DataProvider استفاده شود");
  return v;
}
