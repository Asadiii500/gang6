import { useEffect, useState } from "react";
import { DataProvider, useData } from "./context/store";
import { canViewGang, rankMeta, type PageId } from "./data/types";
import { applyTheme, getThemePreference } from "./utils/theme";
import Auth from "./pages/Auth";
import Layout from "./components/Layout";
import { SplashScreen } from "./components/effects";
import { Card, Btn } from "./components/ui";
import { Ticket as TicketIcon } from "lucide-react";
import {
  AdminPanel, Arsenal, Chat, Community, Dashboard, Joins, Leaderboard, Members,
  Missions, Profile, Punishments, RanksPage, Tickets, Treasury, Updates,
} from "./pages/pages";

const VALID_PAGES: PageId[] = [
  "dashboard", "members", "community", "chat", "tickets", "arsenal",
  "leaderboard", "ranks", "profile", "punishments", "admin",
  "missions", "treasury", "joins", "updates",
];

/* بخش‌های مخصوص رنک‌های دارای دسترسی مدیریت */
const STAFF_ONLY_PAGES: PageId[] = ["punishments", "admin", "joins"];

/* بخش‌هایی که رنک‌های پایین‌تر از «عضو رسمی» نباید ببینند */
const MEMBERS_ONLY_PAGES: PageId[] = ["members", "community", "chat", "arsenal", "leaderboard", "missions", "updates", "treasury"];

const PAGE_KEY = "yanker-page";
const SPLASH_KEY = "yanker-splash-done";

/* صفحه قفل برای تازه‌واردها */
function NewbieLock({ onNav, staff }: { onNav: (p: PageId) => void; staff?: boolean }) {
  return (
    <div className="anim-fade-up mx-auto max-w-xl pt-4">
      <Card className="relative overflow-hidden border-amber-400/25 bg-gradient-to-l from-amber-400/10 via-transparent to-transparent p-8 text-center">
        <div className="pointer-events-none absolute -left-8 -top-8 text-[120px] opacity-10">🔒</div>
        <div className="anim-float text-6xl">🔒</div>
        <h2 className="mt-4 text-xl font-black text-white">{staff ? "این بخش مخصوص مدیریت است" : "این بخش فقط برای Soldier به بالاست"}</h2>
        <p className="mt-3 text-sm leading-8 text-slate-400">
          {staff
            ? "این بخش فقط برای رنک‌های دارای دسترسی مدیریت باز است."
            : "رنک تو هنوز به «Soldier» نرسیده و تا وقتی مدیریت ارتقات نده، اعضا، آیتم‌ها و اطلاعات گنگ رو نمی‌بینی. یه تیکت «درخواست ارتقا» ثبت کن تا مدیریت ببیندت و تاییدت کنه!"}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Btn onClick={() => onNav("tickets")}>
            <TicketIcon className="h-4 w-4" /> درخواست ارتقا
          </Btn>
          <Btn variant="outline" onClick={() => onNav("profile")}>پروفایل من</Btn>
        </div>
      </Card>
    </div>
  );
}

function Shell() {
  const { state, currentUser, registry, ready } = useData();

  /* 🎨 تم سایت — اولویت با انتخاب شخصی کاربر؛ در غیر این صورت پیش‌فرض گنگ */
  useEffect(() => {
    const pref = getThemePreference() ?? (state.settings.theme === "light" ? "light" : "green");
    applyTheme(pref);
  }, [state.settings.theme]);

  /* 🖼️ آیکون سایت — از تنظیمات مدیریت */
  useEffect(() => {
    const icon = state.settings.favicon;
    let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    if (icon && icon.startsWith("data:")) {
      link.href = icon;
    } else {
      const emoji = icon && !icon.startsWith("data:") ? icon : "🏴";
      link.href = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>${encodeURIComponent(emoji)}</text></svg>`;
    }
  }, [state.settings.favicon]);

  /* صفحه فعلی — بعد از رفرش همون‌جا بمون */
  const [page, setPage] = useState<PageId>(() => {
    const saved = sessionStorage.getItem(PAGE_KEY);
    return saved && VALID_PAGES.includes(saved as PageId) ? (saved as PageId) : "dashboard";
  });

  /* اسپلش فقط بار اول نمایش داده می‌شه؛ رفرش دیگه پرش نداره */
  const [booting, setBooting] = useState(() => !sessionStorage.getItem(SPLASH_KEY));

  useEffect(() => {
    sessionStorage.setItem(PAGE_KEY, page);
  }, [page]);

  useEffect(() => {
    if (!booting) {
      sessionStorage.setItem(SPLASH_KEY, "1");
      return;
    }
    const t = setTimeout(() => setBooting(false), 2100);
    return () => clearTimeout(t);
  }, [booting]);

  const navigate = (p: PageId) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (booting || !ready) {
    return <SplashScreen title={state.settings.gangName} tag={state.settings.gangTag} />;
  }

  if (!currentUser) return <Auth />;

  /* رنک‌های پایین‌تر از «عضو رسمی» → بخش‌های اعضا و اطلاعات گنگ قفل است */
  const isNewbie = !canViewGang(currentUser.rank, registry);
  const manage = rankMeta(currentUser.rank, registry)?.manage ?? false;
  const locked =
    (isNewbie && MEMBERS_ONLY_PAGES.includes(page)) ||
    (!manage && STAFF_ONLY_PAGES.includes(page));

  return (
    <Layout page={page} onNav={navigate}>
      {locked ? (
        <NewbieLock onNav={navigate} staff={!isNewbie && !manage} />
      ) : (
        <>
          {page === "dashboard" && <Dashboard onNav={navigate} />}
          {page === "members" && <Members />}
          {page === "community" && <Community />}
          {page === "chat" && <Chat />}
          {page === "tickets" && <Tickets />}
          {page === "arsenal" && <Arsenal />}
          {page === "leaderboard" && <Leaderboard />}
          {page === "ranks" && <RanksPage />}
          {page === "profile" && <Profile />}
          {page === "punishments" && <Punishments />}
          {page === "admin" && <AdminPanel />}
          {page === "missions" && <Missions />}
          {page === "treasury" && <Treasury />}
          {page === "joins" && <Joins />}
          {page === "updates" && <Updates />}
        </>
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <DataProvider>
      <Shell />
    </DataProvider>
  );
}
