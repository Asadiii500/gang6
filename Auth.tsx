import { useState } from "react";
import { Flame, KeyRound, LogIn, Moon, Rocket, ShieldCheck, Sun, UserPlus, Zap } from "lucide-react";
import { useData } from "../context/store";
import { DEMO_USERS, TICKET_TYPES, buildRegistry, type TicketType } from "../data/types";
import { GlitchText, Parallax, Reveal, SmokeField, TickerTape, TypeWriter } from "../components/effects";
import { OTP_TTL } from "../utils/crypto";
import { getThemePreference, setThemePreference, type Theme } from "../utils/theme";
import { Btn, Field, Input, Modal, RankPill } from "../components/ui";

/* 🔑 کد تایید دمو — چون سرور پیامک در نسخه استاتیک وجود ندارد،
   کد مستقیم داخل سایت نمایش داده می‌شود (مطابق حالت دمو sms.ts) */
function genOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const TICKER_ITEMS = [
  "🏴 YANKER FAMILY — EST. 2024",
  "⚡ NO TRUST — NO FEAR",
  "💰 POWER & LOYALTY",
  "🎯 MISSIONS EVERY WEEK",
  "👑 FAMILY FIRST — ALWAYS",
  "🔫 RESPECT THE CODE",
];

const FEATURES = [
  { emoji: "🎫", title: "تیکت و پشتیبانی", desc: "درخواست، شکایت و ارتقا — مستقیم با مدیریت" },
  { emoji: "💬", title: "چت گنگ", desc: "گفتگوی زنده همه اعضای خانواده" },
  { emoji: "📦", title: "انبار گنگ", desc: "سلاح، خودرو و تجهیزات مشترک" },
  { emoji: "📈", title: "رنکینگ پویا", desc: "از Recruit تا Don — با XP واقعی" },
  { emoji: "🎯", title: "عملیات‌ها", desc: "ماموریت‌های گروهی با جایزه XP" },
  { emoji: "💰", title: "خزانه گنگ", desc: "صندوق مشترک و شفاف خانواده" },
];

export default function Auth() {
  const { state, registry, login, register, resetPasswordByPhone } = useData();
  const [modal, setModal] = useState<"login" | "register" | "forgot" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  /* 🌙/☀️ تغییر تم از همین صفحه — بدون نیاز به ورود */
  const [theme, setTheme] = useState<Theme>(() => getThemePreference() ?? "green");
  const toggleTheme = () => {
    const next = theme === "green" ? "light" : "green";
    setThemePreference(next);
    setTheme(next);
  };

  /* فرم‌ها */
  const [lu, setLu] = useState("");
  const [lp, setLp] = useState("");
  const [fu, setFu] = useState("");
  const [fg, setFg] = useState("");
  const [ru, setRu] = useState("");
  const [rg, setRg] = useState("");
  const [ra, setRa] = useState("");
  const [rp, setRp] = useState("");
  const [rh, setRh] = useState("");
  const [rpass, setRpass] = useState("");
  const [otp, setOtp] = useState("");
  const [sentCode, setSentCode] = useState<string | null>(null);
  const [sentExp, setSentExp] = useState(0);
  const [otpTries, setOtpTries] = useState(0);
  const [otpVerified, setOtpVerified] = useState(false);

  /* بازیابی رمز */
  const [fusername, setFusername] = useState("");
  const [fphone, setFphone] = useState("");
  const [fpass, setFpass] = useState("");
  const [fotp, setFotp] = useState("");
  const [fsentCode, setFSentCode] = useState<string | null>(null);
  const [fsentExp, setFSentExp] = useState(0);
  const [fotpTries, setFotpTries] = useState(0);

  const sendCode = () => {
    const code = genOtp();
    setSentCode(code);
    setSentExp(Date.now() + OTP_TTL);
    setOtpTries(0);
    setInfo(`کد تایید (حالت دمو): ${code} — در سایت واقعی با پیامک ارسال می‌شود · ۵ دقیقه اعتبار دارد`);
  };
  const sendFCode = () => {
    const code = genOtp();
    setFSentCode(code);
    setFSentExp(Date.now() + OTP_TTL);
    setFotpTries(0);
    setInfo(`کد تایید (حالت دمو): ${code} · ۵ دقیقه اعتبار دارد`);
  };
  const verifyCode = () => {
    if (!sentCode) return;
    if (Date.now() > sentExp) {
      setError("کد منقضی شده — دوباره درخواست کد بده");
      setSentCode(null);
      return;
    }
    if (otp.trim() !== sentCode) {
      const tries = otpTries + 1;
      setOtpTries(tries);
      if (tries >= 5) {
        setError("تلاش‌های ناموفق زیاد — کد جدید بگیر");
        setSentCode(null);
        return;
      }
      setError("کد اشتباه است");
      return;
    }
    setOtpVerified(true);
    setError(null);
    setInfo("شماره تایید شد ✓");
  };
  const verifyFCode = async () => {
    if (!fsentCode) return;
    if (Date.now() > fsentExp) {
      setError("کد منقضی شده — دوباره درخواست کد بده");
      setFSentCode(null);
      return;
    }
    if (fotp.trim() !== fsentCode) {
      const tries = fotpTries + 1;
      setFotpTries(tries);
      if (tries >= 5) {
        setError("تلاش‌های ناموفق زیاد — کد جدید بگیر");
        setFSentCode(null);
        return;
      }
      setError("کد اشتباه است");
      return;
    }
    const err = await resetPasswordByPhone(fusername, fphone, fpass);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setInfo("رمز با موفقیت تغییر کرد — حالا وارد شو");
    setModal(null);
  };

  const doRegister = async () => {
    if (!otpVerified) {
      setError("اول شماره را با کد تایید کن");
      return;
    }
    const err = await register({
      username: ru, password: rpass, gamertag: rg, age: Number(ra) || 0, phone: rp, steamHex: rh, otpVerified: true,
    });
    if (err) setError(err);
  };

  const doLogin = async () => {
    const err = await login(lu, lp);
    if (err) setError(err);
  };

  const close = () => {
    setModal(null);
    setError(null);
    setInfo(null);
    setSentCode(null);
    setSentExp(0);
    setOtp("");
    setOtpTries(0);
    setOtpVerified(false);
    setFSentCode(null);
    setFSentExp(0);
    setFotp("");
    setFotpTries(0);
  };

  const me = state.users.find((u) => u.username === lu) ?? null;
  const myTicketTypes = me ? TICKET_TYPES.filter((t) => t.id !== "join" || me.rank === "recruit") : TICKET_TYPES;

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* ─── اتمسفر گنگ ─── */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="bg-grid absolute inset-0 opacity-50" />
        <Parallax speed={-0.16} className="absolute inset-0">
          <div className="aurora-blob absolute -top-40 right-[-10%] h-96 w-96 rounded-full bg-emerald-500/[0.08] blur-[110px]" />
        </Parallax>
        <Parallax speed={0.12} className="absolute inset-0">
          <div className="aurora-blob aurora-delay-1 absolute top-1/3 left-[-10%] h-96 w-96 rounded-full bg-cyan-500/[0.05] blur-[110px]" />
        </Parallax>
        <div className="scanlines scanlines-anim absolute inset-0 opacity-40" />
        <div className="vignette absolute inset-0" />
        <SmokeField />
      </div>

      <TickerTape items={TICKER_ITEMS} />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-20">
      {/* هدر */}
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-3">
          {state.settings.favicon?.startsWith("data:") ? (
            <img src={state.settings.favicon} alt="" className="h-9 w-9 rounded-xl border border-white/10 object-cover" />
          ) : (
            <span className="text-3xl">{state.settings.favicon || "🏴"}</span>
          )}
          <div>
            <span className="text-lg font-black text-white">{state.settings.gangName}</span>
            <p className="text-[10px] font-bold tracking-widest text-emerald-300" dir="ltr">{state.settings.gangTag} · GANG</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            title={theme === "green" ? "تغییر به تم روز ☀️" : "تغییر به تم شب 🌙"}
            aria-label="تغییر تم"
            className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition-colors hover:border-blue-400/40 hover:text-white"
          >
            {theme === "green" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Btn variant="neon" onClick={() => { setModal("login"); setError(null); }}>
            <LogIn className="h-4 w-4" />
            ورود
          </Btn>
        </div>
      </header>

      {/* هیرو */}
      <section className="pt-10 pb-12 text-center sm:pt-16">
        <span className="anim-fade-up animated-border inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-bold text-slate-300">
          <Flame className="h-3.5 w-3.5 text-emerald-300" />
          سامانه مدیریت گنگ
        </span>

        <h1 className="anim-fade-up delay-1 mx-auto mt-5 w-full max-w-3xl whitespace-nowrap text-lg font-black leading-[1.5] text-white sm:text-4xl lg:text-5xl sm:leading-[1.5]">
          <span className="text-neon neon-flicker">{state.settings.texts?.heroLine || "قدرت گنگ رو"}</span>{" "}
          <TypeWriter
            words={["به دست بگیر", "به خانواده اضافه کن", "شبانه روز کن", "مال خودت کن"]}
            className="text-gold"
          />
        </h1>

        <p className="anim-fade-up delay-2 mx-auto mt-5 max-w-xl text-sm leading-8 text-slate-400 sm:text-base sm:leading-8">
          <b className="text-slate-200">{state.settings.gangName}</b>{" "}
          {state.settings.texts?.heroDesc || "پلتفرم کامل مدیریت گنگ شما؛ از تیکت و چت و انبار گنگ تا رنکینگ پویا، پانیشمنت و برترین‌ها."}
        </p>

        <div className="anim-fade-up delay-3 mt-8 flex flex-wrap items-center justify-center gap-3">
          <Btn className="px-6 py-3.5 text-sm sm:px-8 sm:py-4 sm:text-base" onClick={() => { setModal("register"); setError(null); }}>
            <Rocket className="h-4 w-4 sm:h-5 sm:w-5" />
            همین حالا عضو شو
          </Btn>
          <Btn variant="neon" className="px-6 py-3.5 text-sm sm:px-8 sm:py-4 sm:text-base" onClick={() => { setModal("login"); setError(null); }}>
            ورود به گنگ
          </Btn>
        </div>
      </section>

      {/* ویژگی‌ها */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3">
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={Math.min(i * 70, 350)}>
          <div className="glass group h-full rounded-2xl border border-white/5 bg-white/[0.02] p-3.5 text-center transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-400/35 hover:shadow-[0_14px_34px_-14px_rgba(52,211,153,0.4)] sm:p-4">
            <p className="text-2xl transition-transform duration-300 group-hover:scale-125">{f.emoji}</p>
            <h3 className="mt-2 text-xs font-black text-white sm:text-sm">{f.title}</h3>
            <p className="mt-1 text-[10px] leading-5 text-slate-500 sm:text-[11px] sm:leading-5">{f.desc}</p>
          </div>
          </Reveal>
        ))}
      </div>

      {/* آمار + ورود سریع */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="glass rounded-3xl p-6">
          <h3 className="flex items-center gap-2 text-sm font-black text-white">📊 آمار گنگ</h3>
          <div className="mt-4 flex items-center gap-4">
            <div className="rounded-2xl border border-white/5 bg-white/[0.03] px-6 py-4 text-center">
              <p className="text-2xl font-black text-white">{state.users.length.toLocaleString("fa-IR")}</p>
              <p className="mt-1 text-xs text-slate-500">عضو</p>
            </div>
            <p className="text-[11px] leading-6 text-slate-500">
              خانواده {state.settings.gangName} — برای عضویت، ثبت‌نام کن و منتظر تایید Don باش.
            </p>
          </div>
          <h4 className="mt-6 text-xs font-bold text-slate-400">رنک‌های برتر</h4>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {registry.slice(0, 4).map((r) => (
              <div key={r.id} className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2">
                <span className="text-base">{r.emoji}</span>
                <p className="text-[11px] font-bold text-slate-300">
                  {r.level} · {r.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-3xl p-6">
          <h3 className="flex items-center gap-2 text-sm font-black text-white">⚡ ورود سریع</h3>
          <p className="mt-1.5 text-[10px] text-slate-500">اکانت‌های تست — رمز همه: 1234</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {DEMO_USERS.map((d) => (
              <button
                key={d.username}
                onClick={() => login(d.username, d.password)}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-right transition-all hover:border-emerald-400/40 hover:bg-emerald-400/[0.05]"
              >
                <span className="text-2xl">{d.emoji}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-black text-white" dir="ltr">{d.username}</span>
                  <span className="block text-[10px] text-slate-500">{d.role}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-[11px] leading-6 text-slate-500">
            <Zap className="h-4 w-4 shrink-0 text-emerald-300" />
            با اکانت leader وارد شو تا پنل مدیریت و همه امکانات Don رو ببینی.
          </div>
        </div>
      </div>

      {/* ─────────── مودال ورود ─────────── */}
      <Modal open={modal === "login"} onClose={close} title="ورود به گنگ 🔑">
        <div className="space-y-4">
          {error && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs font-bold text-rose-300">{error}</p>}
          {info && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-xs font-bold text-emerald-300">{info}</p>}
          <Field label="نام کاربری">
            <Input value={lu} onChange={(e) => setLu(e.target.value)} placeholder="username" dir="ltr" />
          </Field>
          <Field label="رمز عبور">
            <Input type="password" value={lp} onChange={(e) => setLp(e.target.value)} placeholder="••••" dir="ltr" />
          </Field>
          <Btn className="w-full" onClick={doLogin}>
            <LogIn className="h-4 w-4" />
            ورود
          </Btn>
          <button onClick={() => { setModal("forgot"); setError(null); setInfo(null); }} className="w-full text-center text-xs font-bold text-slate-500 transition-colors hover:text-emerald-300">
            رمزم را فراموش کردم
          </button>
        </div>
      </Modal>

      {/* ─────────── مودال ثبت‌نام ─────────── */}
      <Modal open={modal === "register"} onClose={close} title="عضویت در گنگ 🚀">
        <div className="space-y-3">
          {error && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs font-bold text-rose-300">{error}</p>}
          {info && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-xs font-bold text-emerald-300">{info}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="نام کاربری *"><Input value={ru} onChange={(e) => setRu(e.target.value)} placeholder="username" dir="ltr" /></Field>
            <Field label="گیم‌تگ *"><Input value={rg} onChange={(e) => setRg(e.target.value)} placeholder="مثلاً: GhostRider" /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="سن *"><Input type="number" value={ra} onChange={(e) => setRa(e.target.value)} placeholder="۱۸" /></Field>
            <Field label="رمز عبور *"><Input type="password" value={rpass} onChange={(e) => setRpass(e.target.value)} placeholder="حداقل ۴ حرف" dir="ltr" /></Field>
          </div>
          <Field label="شماره تماس * (هر شماره فقط یک‌بار)">
            <div className="flex gap-2">
              <Input value={rp} onChange={(e) => setRp(e.target.value)} placeholder="۰۹۱۲..." dir="ltr" className="flex-1" />
              <Btn variant="outline" onClick={sendCode} disabled={!/^09\d{9}$/.test(rp)}>ارسال کد</Btn>
            </div>
          </Field>
          {sentCode && !otpVerified && (
            <div className="flex gap-2">
              <Input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="کد ۴ رقمی" dir="ltr" className="flex-1" />
              <Btn variant="neon" onClick={verifyCode}>تایید</Btn>
            </div>
          )}
          {otpVerified && (
            <p className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <ShieldCheck className="h-4 w-4" /> شماره تایید شد ✓
            </p>
          )}
          <Field label="استیم هگز * (هر هگز فقط یک‌بار)">
            <Input value={rh} onChange={(e) => setRh(e.target.value)} placeholder="steam:1100001..." dir="ltr" />
          </Field>
          <Btn className="w-full" onClick={doRegister}>
            <UserPlus className="h-4 w-4" />
            ثبت‌نام و ورود به گنگ
          </Btn>
        </div>
      </Modal>

      {/* ─────────── مودال فراموشی رمز ─────────── */}
      <Modal open={modal === "forgot"} onClose={close} title="بازیابی رمز 🔑">
        <div className="space-y-3">
          {error && <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs font-bold text-rose-300">{error}</p>}
          {info && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-xs font-bold text-emerald-300">{info}</p>}
          <Field label="نام کاربری"><Input value={fusername} onChange={(e) => setFusername(e.target.value)} dir="ltr" /></Field>
          <div className="flex gap-2">
            <Input value={fphone} onChange={(e) => setFphone(e.target.value)} placeholder="۰۹۱۲..." dir="ltr" className="flex-1" />
            <Btn variant="outline" onClick={sendFCode} disabled={!/^09\d{9}$/.test(fphone)}>ارسال کد</Btn>
          </div>
          {fsentCode && (
            <div className="flex gap-2">
              <Input value={fotp} onChange={(e) => setFotp(e.target.value)} placeholder="کد ۴ رقمی" dir="ltr" className="flex-1" />
              <Btn variant="neon" onClick={verifyFCode}>تایید</Btn>
            </div>
          )}
          <Field label="رمز جدید"><Input type="password" value={fpass} onChange={(e) => setFpass(e.target.value)} dir="ltr" /></Field>
          <Btn variant="outline" className="w-full" onClick={() => setModal("login")}>بازگشت به ورود</Btn>
        </div>
      </Modal>
      </div>
    </div>
  );
}

/* برای جلوگیری از unused import */
export type { TicketType };
