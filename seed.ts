import {
  DEFAULT_RANKS, DAY, uid,
  type GangState, type User, type XpLog, type Ticket, type ChatMessage, type ArsenalItem,
  type GangEvent, type Announcement, type Punishment, type Mission, type TreasuryEntry,
  type JoinRequest,
} from "./types";

const H = 60 * 60 * 1000;
const now = Date.now();

export function seed(): GangState {
  const users: User[] = [
    { id: "u1", username: "leader", password: "1234", gamertag: "Kingpin", phone: "09120000001", steamHex: "1100001AAAA0001", age: 24, rank: "don", xp: 140, totalXp: 640, verified: true, bio: "پایه‌گذار یانکر. هدف: فتح شهر! 🌃", achievements: ["first_ticket", "official_member", "chat10", "xp500", "tickets5", "days30"], joinedAt: now - 300 * DAY, createdAt: now - 300 * DAY },
    { id: "u2", username: "deputy", password: "1234", gamertag: "Shadow_Wolf", phone: "09120000002", steamHex: "1100001AAAA0002", age: 22, rank: "deputyboss", xp: 470, totalXp: 970, verified: true, bio: "دست راست لیدر. منظم و بدون ترحم ⚔️", achievements: ["first_ticket", "official_member", "chat10", "xp500"], joinedAt: now - 260 * DAY, createdAt: now - 260 * DAY },
    { id: "u3", username: "staff", password: "1234", gamertag: "FalconEye", phone: "09120000003", steamHex: "1100001AAAA0003", age: 26, rank: "underboss", xp: 260, totalXp: 660, verified: true, bio: "مدیر انبار گنگ و نظم چت 🦅", achievements: ["first_ticket", "official_member", "chat10"], joinedAt: now - 180 * DAY, createdAt: now - 180 * DAY },
    { id: "u6", username: "niloofar", password: "1234", gamertag: "NightProwler", phone: "09120000004", steamHex: "1100001AAAA0004", age: 23, rank: "captain", xp: 290, totalXp: 590, verified: true, bio: "نقشه‌بردار گنگ؛ هیچ کوچه‌ای از من قایم نیست 🗺️", achievements: ["first_ticket", "official_member", "chat10", "xp500"], joinedAt: now - 200 * DAY, createdAt: now - 200 * DAY },
    { id: "u5", username: "kaveh", password: "1234", gamertag: "IronForge", phone: "09120000005", steamHex: "1100001AAAA0005", age: 28, rank: "sergeant", xp: 650, totalXp: 850, verified: true, bio: "هر چی خراب شد، بیارش پیش من 🔧", achievements: ["first_ticket", "official_member", "chat10"], joinedAt: now - 150 * DAY, createdAt: now - 150 * DAY },
    { id: "u4", username: "member", password: "1234", gamertag: "RoadRunner", phone: "09120000006", steamHex: "1100001AAAA0006", age: 20, rank: "soldier", xp: 60, totalXp: 260, verified: true, bio: "راننده رسمی گنگ 🏎️", achievements: ["first_ticket", "official_member"], joinedAt: now - 60 * DAY, createdAt: now - 60 * DAY },
    { id: "u8", username: "bahram", password: "1234", gamertag: "TurboWing", phone: "09120000007", steamHex: "1100001AAAA0007", age: 27, rank: "soldier", xp: 205, totalXp: 305, verified: true, bio: "موتوری‌سوار گنگ 🏍️", achievements: ["first_ticket"], joinedAt: now - 40 * DAY, createdAt: now - 40 * DAY },
    { id: "u7", username: "soheil", password: "1234", gamertag: "GreenHorn", phone: "09120000008", steamHex: "1100001AAAA0008", age: 19, rank: "recruit", xp: 20, totalXp: 20, verified: false, bio: "تازه اومدم، ولی آینده از منه! 🌱", achievements: [], joinedAt: now - 3 * DAY, createdAt: now - 3 * DAY },
  ];

  const xpLogs: XpLog[] = [
    { id: uid(), userId: "u8", delta: 20, note: "کوئست عملیات جنوب تمام شد", byId: "u1", at: now - 2 * H },
    { id: uid(), userId: "u5", delta: 30, note: "تعمیر موتور معاون", byId: "u2", at: now - 5 * H },
    { id: uid(), userId: "u4", delta: 15, note: "راننده عملیات شنبه", byId: "u1", at: now - 8 * H },
    { id: uid(), userId: "u6", delta: 40, note: "نقشه جدید حومه جنوبی", byId: "u2", at: now - 12 * H },
    { id: uid(), userId: "u8", delta: 10, note: "دستاورد «اولین تیکت»", byId: null, at: now - DAY },
  ];

  const tickets: Ticket[] = [
    { id: "t1", userId: "u4", type: "join", title: "درخواست شرکت در عملیات شنبه", body: "سلام Kingpin! می‌خوام توی عملیات شنبه شب شرکت کنم. موتور آماده‌ست و نقشه هم بلدم. امیدوارم تایید بشم 🙏", status: "open", createdAt: now - 5 * H, replies: [{ text: "چشم، تا فردا اعلام می‌کنیم. ممنون از آمادگیت 💪", byId: "u2", at: now - 3 * H }] },
    { id: "t2", userId: "u7", type: "complaint", title: "مشکل با دسترسی چت", body: "چند روزه که نمی‌تونم توی چت بنویسم. پیامم ارسال نمی‌شه. لطفاً بررسی کنید.", status: "in_progress", createdAt: now - 2 * DAY, replies: [] },
    { id: "t3", userId: "u6", type: "suggestion", title: "پیشنهاد: مأموریت هفتگی", body: "اگه هر هفته یک مأموریت مشترک تعریف کنیم، گنگ خیلی سریع‌تر XP جمع می‌کنه و فعال‌تر می‌شه.", status: "open", createdAt: now - DAY, replies: [] },
    { id: "t4", userId: "u5", type: "bug", title: "باگ در صفحه انبار گنگ", body: "وقتی روی آیتم جدید می‌زنم، مودال دو بار باز می‌شه.", status: "closed", createdAt: now - 4 * DAY, replies: [{ text: "رفع شد! ممنون از گزارش دقیقت 🔧", byId: "u3", at: now - 3 * DAY }] },
  ];

  const messages: ChatMessage[] = [
    { id: uid(), userId: "u1", text: "سلام به همه اعضای گنگ! 🏴 این هفته رو قوی شروع می‌کنیم", at: now - 6 * H },
    { id: uid(), userId: "u6", text: "سلام لیدر! آماده‌ایم 💪", at: now - 5.5 * H },
    { id: uid(), userId: "u2", text: "شنبه ۹ شب، همه سر قرارگاه. دیر نیاین ⚔️", at: now - 5 * H },
    { id: uid(), userId: "u4", text: "چشم معاون! ماشین رو خودم می‌آرم 🏎️", at: now - 4.5 * H },
    { id: uid(), userId: "u8", text: "منم هستم، موتورم سرویس شد 🔥", at: now - 4 * H },
    { id: uid(), userId: "u5", text: "یه نقشه جدید از حومه جنوبی گرفتم، خیلی به دردمون می‌خوره 🗺️", at: now - 3 * H },
    { id: uid(), userId: "u1", text: "آفرین IronForge 👏 ۴۰ XP برات رد می‌کنم", at: now - 2.5 * H },
  ];

  const items: ArsenalItem[] = [
    { id: uid(), name: "کولت ۴۵ کلاسیک", category: "weapon", emoji: "🔫", minRank: "soldier", quantity: 12, description: "اسلحه استاندارد گنگ؛ قابل اعتماد در هر شرایطی", addedBy: "u3", createdAt: now - 20 * DAY },
    { id: uid(), name: "موستانگ GT", category: "vehicle", emoji: "🏎️", minRank: "veteran", quantity: 3, description: "برای تعقیب و گریزهای سریع", addedBy: "u3", createdAt: now - 15 * DAY },
    { id: uid(), name: "دستگاه بی‌سیم", category: "tool", emoji: "📡", minRank: "soldier", quantity: 8, description: "ارتباط امن بین اعضا در عملیات", addedBy: "u3", createdAt: now - 12 * DAY },
    { id: uid(), name: "جلیقه ضد گلوله", category: "clothing", emoji: "🥋", minRank: "recruit", quantity: 15, description: "محافظ استاندارد همه عملیات‌ها", addedBy: "u3", createdAt: now - 10 * DAY },
    { id: uid(), name: "خانه امن شمال", category: "property", emoji: "🏠", minRank: "captain", quantity: 1, description: "پایگاه مخفی برای شرایط اضطراری", addedBy: "u2", createdAt: now - 8 * DAY },
    { id: uid(), name: "کیف پول گروهی", category: "other", emoji: "💰", minRank: "underboss", quantity: 1, description: "خزانه گنگ — فقط مدیریت بهش دسترسی داره", addedBy: "u1", createdAt: now - 30 * DAY },
  ];

  const events: GangEvent[] = [
    { id: uid(), title: "عملیات بزرگ شنبه", desc: "جلسه توجیهی ساعت ۸، عملیات ۹ شب. حضور همه الزامی‌ست.", date: now + 2 * DAY, emoji: "🌃" },
    { id: uid(), title: "مسابقه دریفت", desc: "قرارگاه صنعتی، جایزه ۵۰۰ XP برای نفر اول!", date: now + 6 * DAY, emoji: "🏎️" },
    { id: uid(), title: "جشن سالگرد گنگ", desc: "یک سال از تاسیس یانکر گذشت — جشن بزرگ با خانواده", date: now + 12 * DAY, emoji: "🎉" },
  ];

  const announcements: Announcement[] = [
    { id: uid(), title: "قوانین جدید هفته", body: "از این هفته هر فعالیت توی مأموریت‌ها ۲ برابر XP داره. فرصت رو از دست ندین!", pinned: true, authorId: "u1", createdAt: now - DAY },
    { id: uid(), title: "تغییر ساعت قرار هفتگی", body: "قرار هفتگی از این به بعد شنبه‌ها ساعت ۹ شب برگزار می‌شه.", pinned: false, authorId: "u2", createdAt: now - 2 * DAY },
  ];

  const punishments: Punishment[] = [
    { id: uid(), userId: "u7", type: "warn", reason: "اسپم در چت", durationHours: 0, issuedBy: "u2", createdAt: now - DAY, expiresAt: null, active: true },
  ];

  const activity = [
    { id: uid(), emoji: "📢", text: "Kingpin اعلان «قوانین جدید هفته» را منتشر کرد", at: now - DAY },
    { id: uid(), emoji: "🎫", text: "RoadRunner تیکت «درخواست شرکت در عملیات» ثبت کرد", at: now - 5 * H },
    { id: uid(), emoji: "⚡", text: "Kingpin به TurboWing ۲۰ XP داد — کوئست عملیات جنوب تمام شد", at: now - 2 * H },
    { id: uid(), emoji: "💬", text: "چت گنگ امروز پرتحرک بود — ۷ پیام جدید", at: now - 2 * H },
    { id: uid(), emoji: "🛂", text: "GreenHorn به گنگ پیوست", at: now - 3 * DAY },
  ];

  const missions: Mission[] = [
    { id: uid(), title: "عملیات بزرگ شنبه", desc: "جلسه توجیهی ساعت ۸، عملیات ۹ شب. همه سر قرارگاه.", emoji: "🌃", xpReward: 150, date: now + 2 * DAY, status: "upcoming", participants: ["u4", "u8"], byId: "u1", createdAt: now - DAY },
    { id: uid(), title: "مسابقه دریفت", desc: "قرارگاه صنعتی — جایزه نفر اول جداگانه است.", emoji: "🏎️", xpReward: 100, date: now + 6 * DAY, status: "upcoming", participants: ["u5"], byId: "u2", createdAt: now - 2 * DAY },
  ];

  const treasury: TreasuryEntry[] = [
    { id: uid(), title: "صندوق شروع گنگ", amount: 100000, byId: "u1", at: now - 30 * DAY, status: "confirmed" },
    { id: uid(), title: "خرید مهمات هفتگی", amount: -15000, byId: "u3", at: now - 5 * DAY, status: "confirmed" },
    { id: uid(), title: "سهم عملیات شنبه", amount: 25000, byId: "u2", at: now - 2 * DAY, status: "confirmed" },
  ];

  const joinRequests: JoinRequest[] = [
    { id: uid(), userId: "u7", age: 19, history: "۲ سال تجربه FiveM و چند گنگ دیگر", reason: "می‌خوام با خانواده یانکر رشد کنم و توی عملیات‌ها حاضر باشم", status: "pending", createdAt: now - DAY },
  ];

  return {
    settings: {
      gangName: "یانکر",
      gangTag: "YNK",
      achXp: 10,
      discordLink: "",
      discordWebhook: "",
      webhookEnabled: false,
      favicon: "🏴",
      theme: "green",
      texts: {
        heroLine: "قدرت گنگ رو",
        heroDesc: "پلتفرم کامل مدیریت گنگ شما؛ از تیکت و چت و انبار گنگ تا رنکینگ پویا، پانیشمنت و برترین‌ها.",
      },
    },
    ranks: DEFAULT_RANKS.map((r) => ({ ...r })),
    users, xpLogs, notifications: [], quests: [], rankLogs: [],
    missions, treasury, joinRequests,
    tickets, messages, items, events, announcements, punishments, activity,
  };
}
