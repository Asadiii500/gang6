import {
  useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode,
} from "react";
import { cn } from "../utils/cn";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ─────────────── دود معلق پس‌زمینه ─────────────── */
const SMOKE_BLOBS = [
  { left: "6%", size: 130, dur: 13, delay: "0s" },
  { left: "22%", size: 90, dur: 17, delay: "-6s" },
  { left: "40%", size: 150, dur: 15, delay: "-3s" },
  { left: "58%", size: 100, dur: 19, delay: "-9s" },
  { left: "74%", size: 140, dur: 14, delay: "-5s" },
  { left: "88%", size: 110, dur: 16, delay: "-11s" },
];

export function SmokeField({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {SMOKE_BLOBS.map((b, i) => (
        <span
          key={i}
          className="smoke"
          style={{
            left: b.left,
            bottom: -90,
            width: b.size,
            height: b.size,
            animationDuration: `${b.dur}s`,
            animationDelay: b.delay,
          }}
        />
      ))}
    </div>
  );
}

/* ─────────────── ذرات آتش معلق ─────────────── */
export function AmbientParticles({ count = 12, className }: { count?: number; className?: string }) {
  const parts = useMemo(
    () =>
      Array.from({ length: count }).map(() => ({
        left: Math.random() * 100,
        size: 2 + Math.random() * 4,
        dur: 9 + Math.random() * 14,
        delay: -Math.random() * 20,
        dx: (Math.random() - 0.5) * 180,
        o: 0.25 + Math.random() * 0.4,
      })),
    [count]
  );
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {parts.map((p, i) => (
        <span
          key={i}
          className="ember"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              "--dx": `${p.dx}px`,
              "--o": p.o,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ─────────────── پارالکس اسکرول ─────────────── */
export function Parallax({
  children,
  className,
  speed = 0.15,
}: {
  children: ReactNode;
  className?: string;
  speed?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const mid = r.top + r.height / 2 - window.innerHeight / 2;
        el.style.transform = `translate3d(0, ${(-mid * speed).toFixed(1)}px, 0)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [speed]);
  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}

/* ─────────────── تیکر‌تاپ خبری ─────────────── */
export function TickerTape({ items, className }: { items: string[]; className?: string }) {
  const row = [...items, ...items];
  return (
    <div dir="ltr" className={cn("relative overflow-hidden border-b border-white/8 bg-black/40", className)}>
      <div className="ticker-track py-1.5">
        {row.map((t, i) => (
          <span
            key={i}
            className="mx-4 flex items-center gap-3 whitespace-nowrap text-[10px] font-black tracking-wider text-emerald-300/80"
          >
            {t}
            <span className="text-slate-600">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ─────────────── اسپلش ─────────────── */
export function SplashScreen({ title, tag }: { title: string; tag: string }) {
  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-page">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-40" />
      <div className="scanlines scanlines-anim pointer-events-none absolute inset-0 opacity-60" />
      <AmbientParticles count={10} />
      <SmokeField />
      <div className="relative text-center">
        <div className="relative mx-auto h-24 w-24">
          <span className="ring-pulse absolute inset-0 rounded-3xl border border-emerald-400/40" />
          <span className="ring-pulse absolute inset-0 rounded-3xl border border-emerald-400/25" style={{ animationDelay: "0.9s" }} />
          <div className="anim-float relative grid h-24 w-24 place-items-center rounded-3xl border border-emerald-400/30 bg-emerald-400/10 text-5xl shadow-[0_0_60px_-10px_rgba(52,211,153,0.5)]">
            🏴
          </div>
        </div>
        <div className="mt-6 text-2xl font-black text-white">
          <GlitchText text={title} />
        </div>
        <p className="mt-2 text-xs font-bold tracking-widest text-emerald-300" dir="ltr">{tag} · GANG</p>
        <div className="mx-auto mt-8 h-1 w-48 overflow-hidden rounded-full bg-white/10">
          <div className="shimmer h-full w-full" />
        </div>
      </div>
    </div>
  );
}

/* ─────────────── گلیچ ─────────────── */
export function GlitchText({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("glitch", className)} data-text={text}>
      {text}
    </span>
  );
}

/* ─────────────── تایپ‌رایتر ─────────────── */
export function TypeWriter({ words, className, speed = 70 }: { words: string[]; className?: string; speed?: number }) {
  const [text, setText] = useState("");
  const [wi, setWi] = useState(0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    const word = words[wi % words.length];
    if (!del && text === word) {
      const t = setTimeout(() => setDel(true), 1600);
      return () => clearTimeout(t);
    }
    if (del && text === "") {
      setDel(false);
      setWi((i) => (i + 1) % words.length);
      return;
    }
    const t = setTimeout(() => {
      setText(del ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1));
    }, del ? 35 : speed);
    return () => clearTimeout(t);
  }, [text, del, wi, words, speed]);
  return (
    <span className={className}>
      {text}
      <span className="typing-caret" />
    </span>
  );
}

/* ─────────────── ریویل سه‌بعدی هنگام اسکرول ─────────────── */
export function Reveal({
  children,
  className,
  delay = 0,
  from = "up",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  from?: "up" | "left" | "right" | "none";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [go, setGo] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion() || typeof IntersectionObserver === "undefined") {
      setGo(true);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      setGo(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setGo(true);
            obs.disconnect();
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const dir =
    from === "left" ? "rv-left" : from === "right" ? "rv-right" : from === "none" ? "rv-zoom" : "rv-up";

  return (
    <div
      ref={ref}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
      className={cn(go ? `rv-go ${dir}` : "rv-wait", className)}
    >
      {children}
    </div>
  );
}

/* ─────────────── شمارنده زنده ─────────────── */
export function CountUp({ value, duration = 1300 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion() || typeof IntersectionObserver === "undefined") {
      setN(value);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && !started.current) {
            started.current = true;
            const t0 = performance.now();
            const tick = (t: number) => {
              const p = Math.min(1, (t - t0) / duration);
              const eased = 1 - Math.pow(1 - p, 3);
              setN(Math.round(value * eased));
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
            obs.disconnect();
          }
        });
      },
      { threshold: 0.4 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [value, duration]);

  return (
    <span ref={ref} dir="ltr">
      {n.toLocaleString("fa-IR")}
    </span>
  );
}

/* ─────────────── اسپات‌لایت ─────────────── */
export function Spotlight({ children, className, color = "rgba(52,211,153,0.08)" }: { children: ReactNode; className?: string; color?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden rounded-3xl border border-white/8 bg-white/[0.03]", className)}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onMouseLeave={() => setPos(null)}
    >
      {pos && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity"
          style={{ background: `radial-gradient(400px circle at ${pos.x}px ${pos.y}px, ${color}, transparent 65%)` }}
        />
      )}
      {children}
    </div>
  );
}

/* ─────────────── پرتو مرزی ─────────────── */
export function BorderBeam({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 top-0 overflow-hidden", className)}>
      <div className="border-beam h-px w-1/3 bg-gradient-to-l from-transparent via-emerald-400/80 to-transparent" />
    </div>
  );
}

/* ─────────────── تیلت سه‌بعدی ─────────────── */
export function Tilt({ children, className, max = 8 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({});
  return (
    <div
      ref={ref}
      className={cn("transition-transform duration-200 ease-out", className)}
      style={style}
      onMouseMove={(e) => {
        if (reducedMotion()) return;
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -max;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * max;
        setStyle({ transform: `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg)` });
      }}
      onMouseLeave={() => setStyle({ transform: "perspective(700px) rotateX(0deg) rotateY(0deg)" })}
    >
      {children}
    </div>
  );
}

/* ─────────────── مغناطیسی ─────────────── */
export function Magnetic({ children, strength = 0.3, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      className={cn("inline-block transition-transform duration-200 ease-out", className)}
      onMouseMove={(e) => {
        if (reducedMotion()) return;
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        ref.current!.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
      }}
      onMouseLeave={() => {
        if (ref.current) ref.current.style.transform = "translate(0, 0)";
      }}
    >
      {children}
    </div>
  );
}

/* ─────────────── شیمر / اسکلتون ─────────────── */
export function Shimmer({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-xl", className)} />;
}

export function Skeleton({ lines = 4, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Shimmer key={i} className="h-4 w-full" />
      ))}
    </div>
  );
}
