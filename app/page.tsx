"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import AnalysisPageModal from "@/components/analysis-page";



const dmSans = { className: "font-sans" };
const instrumentSerif = { className: "font-serif" };

type Ticker = {
  sym: string;
  name: string;
  price: string;
  change: string;
  up: boolean;
  bars: number[];
};

const tickers: Ticker[] = [
  { sym: "AAPL", name: "Apple Inc.", price: "$189.50", change: "+1.24%", up: true, bars: [42, 58, 72, 62, 82, 91] },
  { sym: "NVDA", name: "NVIDIA Corp.", price: "$875.20", change: "+3.87%", up: true, bars: [50, 80, 65, 95, 75, 100] },
  { sym: "MSFT", name: "Microsoft", price: "$412.30", change: "-0.62%", up: false, bars: [70, 55, 40, 60, 45, 38] },
  { sym: "AMZN", name: "Amazon", price: "$198.60", change: "+0.91%", up: true, bars: [32, 55, 48, 68, 58, 74] },
  { sym: "JPM", name: "JPMorgan Chase", price: "$193.45", change: "-1.44%", up: false, bars: [80, 60, 42, 55, 35, 28] },
];

const tapeItems = [
  ["AAPL", "189.50", "+1.24%", true],
  ["NVDA", "875.20", "+3.87%", true],
  ["MSFT", "412.30", "-0.62%", false],
  ["GOOGL", "171.40", "+0.88%", true],
  ["AMZN", "198.60", "+0.91%", true],
  ["META", "524.80", "+2.15%", true],
  ["TSLA", "176.20", "-2.30%", false],
  ["JPM", "193.45", "-1.44%", false],
  ["BRK.B", "388.10", "+0.34%", true],
  ["V", "277.90", "+0.57%", true],
  ["WMT", "68.30", "-0.21%", false],
  ["IBM", "176.55", "+0.44%", true],
] as const;

const capabilities = [
  ["01", "Financial Intelligence", "Real-time data via Alpha Vantage. A 25-field compression layer strips noise before LLM reasoning. P/E, EV/EBITDA, ROE, and revenue growth are normalized."],
  ["02", "Market Analysis", "TAM/SAM/SOM estimation, industry trend detection, regulatory risk mapping, and competitive moat assessment driven by Groq Qwen3 32B with structured output."],
  ["03", "Risk Detection", "Six-vector risk scoring across concentration, cash burn, moat weakness, operational efficiency, regulatory exposure, and valuation risk."],
  ["04", "Investment Thesis", "Structured bull and bear case generation, key catalyst identification, conviction score calibration, and final Buy/Hold/Pass recommendation."],
  ["05", "Memo Generation", "Boardroom-ready PE investment memos from Executive Summary through Investment Recommendation, generated in minutes."],
  ["06", "Vector Memory", "Memos persisted to ChromaDB and Supabase for history, semantic recall, and institutional knowledge that compounds over time."],
];

const workflow = [
  ["Step 01", "Ingestion", "Ticker symbol triggers parallel API calls: Overview, Income Statement, Balance Sheet, and real-time Quote from Alpha Vantage.", "Alpha Vantage"],
  ["Step 02", "Compression", "Raw API data is stripped to investment-critical fields before any LLM reasoning begins.", "Deterministic"],
  ["Step 03", "Agent Pipeline", "Four sequential agents: Market Analysis, Risk Detection, Investment Thesis, and Memo Generation.", "Groq Qwen3"],
  ["Step 04", "Persistence", "Full memo vectorized and stored in ChromaDB. Structured fields written to Supabase.", "ChromaDB + Supabase"],
];

function openAnalysis() {
  window.dispatchEvent(new Event("open-analysis"));
}

function FadeUp({
  children,
  className = "",
  delay = 0,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      id={id}
      ref={ref}
      className={`${className} transition-all duration-700 ease-out ${
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ label, title, italic, dark = false }: { label: string; title: string; italic: string; dark?: boolean }) {
  return (
    <div>
      <div className="mb-4 text-[10px] font-normal uppercase tracking-[3px] text-[#555]">{label}</div>
      <div className={`${instrumentSerif.className} text-[clamp(36px,4vw,58px)] font-normal leading-[1.05] tracking-[-1px] ${dark ? "text-black" : "text-white"}`}>
        {title}
        <br />
        <span className={`italic ${dark ? "text-[#555]" : "text-[#bbb]"}`}>{italic}</span>
      </div>
    </div>
  );
}

function Nav() {
  const [active, setActive] = useState("capabilities");

  useEffect(() => {
    const onScroll = () => {
      let current = "";
      for (const id of ["capabilities", "workflow", "terminal", "cta"]) {
        const el = document.getElementById(id);
        if (el && window.scrollY >= el.offsetTop - 120) current = id;
      }
      if (current) setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    ["capabilities", "Platform"],
    ["workflow", "Workflow"],
    ["terminal", "Intelligence"],
    ["cta", "Access"],
  ];

  return (
    <nav className="fixed inset-x-0 top-0 z-50 flex h-[58px] items-center border-b border-[#1f1f1f] bg-black/95 px-4 backdrop-blur-xl md:px-12">
      <a href="#" className="flex shrink-0 items-center gap-3.5 no-underline">
        <div className="flex h-[26px] w-[26px] rotate-45 items-center justify-center border-[1.5px] border-white">
          <div className="h-[9px] w-[9px] bg-white" />
        </div>
        <span className="text-[15px] font-medium uppercase tracking-[6px] text-white sm:text-[17px] sm:tracking-[8px]">CronOS</span>
      </a>
      <ul className="ml-14 hidden h-[58px] list-none lg:flex">
        {links.map(([id, label], index) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={`flex h-full items-center border-r border-[#1f1f1f] px-[22px] text-[11px] font-normal uppercase tracking-[2px] no-underline transition-colors ${
                index === 0 ? "border-l" : ""
              } ${active === id ? "text-white" : "text-[#555] hover:text-white"}`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
      <div className="ml-auto flex items-center gap-6">
        <div className="hidden items-center gap-2 text-[10px] font-normal uppercase tracking-[1.5px] text-[#555] sm:flex">
          <div className="h-[5px] w-[5px] animate-pulse rounded-full bg-white" /> Systems Nominal
        </div>
        <Show when="signed-out">
          <SignInButton mode="modal">
            <button className="border border-[#2e2e2e] px-4 py-[9px] text-[9px] font-medium uppercase tracking-[1.5px] text-[#999] transition-all hover:border-white hover:text-white sm:px-5 sm:text-[10px] sm:tracking-[2px]">
              Sign In
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="bg-white px-4 py-[9px] text-[9px] font-medium uppercase tracking-[1.5px] text-black transition-colors hover:bg-[#eee] sm:px-5 sm:text-[10px] sm:tracking-[2px]">
              Sign Up
            </button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <Link
            href="/profile"
            className="border border-[#2e2e2e] px-4 py-[9px] text-[9px] font-medium uppercase tracking-[1.5px] text-[#999] transition-all hover:border-white hover:text-white sm:px-5 sm:text-[10px] sm:tracking-[2px] no-underline"
          >
            Profile
          </Link>
          <button
            type="button"
            onClick={openAnalysis}
            className="bg-white px-4 py-[9px] text-[9px] font-medium uppercase tracking-[1.5px] text-black transition-colors hover:bg-[#eee] sm:px-5 sm:text-[10px] sm:tracking-[2px]"
          >
            Begin Analysis
          </button>
          <UserButton />
        </Show>
      </div>
    </nav>
  );
}

function HeroTickerPanel() {
  const [bars, setBars] = useState(tickers.map((ticker) => ticker.bars));

  useEffect(() => {
    const timer = setInterval(() => {
      setBars(tickers.map(() => Array.from({ length: 6 }, () => Math.round(18 + Math.random() * 82))));
    }, 2200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative z-10 px-5 py-10 md:px-12 lg:px-16 lg:py-20">
      <div className="mb-5 border-b border-[#1f1f1f] pb-4 pl-9 text-[10px] font-normal uppercase tracking-[3px] text-[#555] sm:pl-0">Live Coverage Feed · Alpha Vantage</div>
      {tickers.map((ticker, index) => (
        <button
          key={ticker.sym}
          type="button"
          onClick={openAnalysis}
          className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_48px_68px_56px] items-center border-b border-[#1f1f1f] py-3.5 text-left transition-all hover:bg-white/[0.02] sm:grid-cols-[1fr_60px_80px_64px] sm:hover:-mx-4 sm:hover:px-4"
        >
          <div>
            <div className="text-[13px] font-medium tracking-[0.5px] text-white">{ticker.sym}</div>
            <div className="mt-0.5 text-[11px] font-light text-[#555]">{ticker.name}</div>
          </div>
          <div className="flex h-6 items-end gap-0.5">
            {bars[index].map((height, barIndex) => (
              <div key={barIndex} className={`flex-1 transition-all duration-500 ${ticker.up ? "bg-[#999]" : "bg-[#555]"}`} style={{ height: `${height}%` }} />
            ))}
          </div>
          <div className="text-right text-[11px] font-normal text-[#bbb] sm:text-xs">{ticker.price}</div>
          <div className={`text-right text-[10px] font-normal sm:text-[11px] ${ticker.up ? "text-white" : "text-[#555]"}`}>{ticker.change}</div>
        </button>
      ))}
      <div className="mt-5 flex justify-between gap-4 border-t border-[#1f1f1f] pt-4 text-[8px] font-normal uppercase tracking-[1.2px] text-[#555] sm:text-[9px] sm:tracking-[1.5px]">
        <span>Last update 14:32:07 UTC</span>
        <span>5 securities monitored</span>
      </div>
    </div>
  );
}

function TickerTape() {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const animate = (now: number) => {
      const delta = now - last;
      last = now;
      setOffset((prev) => (prev + delta * 0.035) % 1350);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const items = useMemo(() => [...tapeItems, ...tapeItems, ...tapeItems], []);
  return (
    <div className="relative z-10 overflow-hidden whitespace-nowrap border-y border-[#1f1f1f] bg-[#111] py-[11px]">
      <div className="inline-flex will-change-transform" style={{ transform: `translateX(-${offset}px)` }}>
        {items.map(([sym, val, chg, up], index) => (
          <div key={`${sym}-${index}`} className="inline-flex items-center gap-2.5 border-r border-[#1f1f1f] px-7 text-[10px] font-normal tracking-[0.5px]">
            <span className="font-medium text-white">{sym}</span>
            <span className="text-[#777]">{val}</span>
            <span className={up ? "text-[#bbb]" : "text-[#555]"}>{chg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative grid min-h-screen grid-cols-1 items-center overflow-hidden pt-[58px] lg:grid-cols-2">
      <div className="pointer-events-none absolute bottom-0 left-1/2 top-[58px] hidden w-px bg-[#1f1f1f] lg:block" />
      <div className="relative z-10 px-5 py-12 md:px-12 lg:px-12 lg:py-20">
        <div className="mb-7 flex items-center gap-3.5 lg:mb-9">
          <div className="h-px w-8 bg-white" />
          <div className="text-[9px] font-normal uppercase tracking-[2.5px] text-[#999] sm:text-[10px] sm:tracking-[3px]">PE Intelligence Platform — v2.4</div>
        </div>
        <h1 className={`${instrumentSerif.className} mb-7 text-[clamp(44px,13vw,88px)] font-normal leading-[0.98] tracking-[-1.5px] text-white lg:mb-9 lg:leading-none`}>
          Institutional
          <br /> Due Diligence,
          <br /> <span className="italic text-[#bbb]">Reimagined.</span>
        </h1>
        <p className="mb-9 max-w-[440px] text-[14px] font-light leading-[1.75] text-[#777] sm:text-[15px] lg:mb-12">
          CronOS deploys a multi-agent intelligence pipeline to automate private equity research from raw ticker to boardroom-grade investment memo in minutes, not weeks.
        </p>
        <div className="mb-12 grid max-w-sm grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-4 lg:mb-20">
          <button onClick={openAnalysis} className="inline-block bg-white px-8 py-3.5 text-[11px] font-medium uppercase tracking-[2px] text-black transition-colors hover:bg-[#eee]">
            Begin Analysis
          </button>
          <a href="#workflow" className="inline-block border border-[#2e2e2e] px-8 py-3.5 text-center text-[11px] font-normal uppercase tracking-[2px] text-[#999] no-underline transition-all hover:border-white hover:text-white">
            See Workflow
          </a>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-[#1f1f1f] pt-7 sm:gap-0 lg:flex lg:pt-9">
          {[["8x", "Faster than manual DD"], ["$2.4T", "Assets analyzed"], ["94%", "Memo accuracy"]].map(([num, label], index) => (
            <div key={num} className={`min-w-0 border-r border-[#1f1f1f] pr-3 last:border-r-0 lg:mr-10 lg:pr-10 ${index === 2 ? "lg:mr-0 lg:border-r-0" : ""}`}>
              <div className={`${instrumentSerif.className} mb-1.5 text-[32px] font-normal leading-none tracking-[-1px] text-white sm:text-[42px]`}>{num}</div>
              <div className="text-[8px] font-normal uppercase leading-4 tracking-[1px] text-[#666] sm:text-[10px] sm:tracking-[1.5px]">{label}</div>
            </div>
          ))}
        </div>
      </div>
      <HeroTickerPanel />
    </section>
  );
}

function Capabilities() {
  return (
    <section id="capabilities" className="relative z-10 border-t border-[#1f1f1f] bg-[#0a0a0a] px-5 py-20 md:px-12 md:py-24">
      <FadeUp>
        <div className="mb-16 grid items-end gap-10 border-b border-[#1f1f1f] pb-7 md:grid-cols-[1fr_auto]">
          <SectionTitle label="01 — Platform Capabilities" title="Full-Spectrum" italic="Intelligence" />
          <p className="max-w-xs text-left text-sm font-light leading-[1.7] text-[#555] md:text-right">Six specialized layers working in concert from raw market data ingestion to boardroom-ready output.</p>
        </div>
      </FadeUp>
      <div className="grid border-l border-t border-[#1f1f1f] md:grid-cols-2 xl:grid-cols-3">
        {capabilities.map(([num, title, desc], index) => (
          <FadeUp key={num} delay={(index % 3) * 100} className="group relative min-h-[290px] cursor-default border-b border-r border-[#1f1f1f] p-9 transition-colors hover:bg-white/[0.02]">
            <div className="mb-7 text-[10px] font-normal uppercase tracking-[2px] text-[#3d3d3d]">{num}</div>
            <div className="relative mb-7 h-px w-8 bg-[#3d3d3d] after:absolute after:right-0 after:top-[-3px] after:h-1.5 after:w-1.5 after:rotate-45 after:border-r after:border-t after:border-[#3d3d3d]" />
            <div className={`${instrumentSerif.className} mb-3.5 text-[22px] font-normal tracking-[-0.3px] text-white`}>{title}</div>
            <div className="text-[13px] font-light leading-[1.7] text-[#555]">{desc}</div>
            <div className="absolute bottom-9 right-9 translate-x-[-4px] translate-y-1 text-lg text-[#3d3d3d] opacity-0 transition-all group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100">↗</div>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

function Workflow() {
  return (
    <section id="workflow" className="relative z-10 border-t border-[#1f1f1f] bg-black px-5 py-20 md:px-12 md:py-24">
      <FadeUp>
        <SectionTitle label="02 — Intelligence Pipeline" title="From Ticker to" italic="Boardroom Memo" />
      </FadeUp>
      <div className="mt-16 grid border-l border-t border-[#1f1f1f] md:grid-cols-2 xl:grid-cols-4">
        {workflow.map(([step, title, desc, tag], index) => (
          <FadeUp key={step} delay={index * 80} className="relative border-b border-r border-[#1f1f1f] p-8 xl:min-h-[292px]">
            {index < workflow.length - 1 && <div className="absolute right-[-14px] top-1/2 z-10 hidden -translate-y-1/2 bg-black py-0.5 text-base text-[#3d3d3d] xl:block">→</div>}
            <div className="mb-6 text-[9px] font-normal uppercase tracking-[2.5px] text-[#3d3d3d]">{step}</div>
            <div className={`${instrumentSerif.className} mb-3.5 text-2xl font-normal tracking-[-0.3px] text-white`}>{title}</div>
            <div className="mb-5 text-xs font-light leading-[1.7] text-[#555]">{desc}</div>
            <span className="inline-block border border-[#1f1f1f] px-2.5 py-1 text-[9px] font-normal uppercase tracking-[1.5px] text-[#3d3d3d]">{tag}</span>
          </FadeUp>
        ))}
      </div>
    </section>
  );
}

function TerminalSection() {
  return (
    <section id="terminal" className="relative z-10 grid items-center gap-12 border-t border-[#1f1f1f] bg-[#0a0a0a] px-5 py-20 md:px-12 md:py-24 lg:grid-cols-2 lg:gap-20">
      <FadeUp>
        <SectionTitle label="03 — Intelligence Output" title="PE-Grade" italic="Analysis" />
        <div className="mt-7">
          {[
            ["Structured JSON outputs", "at every stage with deterministic extraction before LLM reasoning."],
            ["Confidence scores", "on every section before it reaches a partner meeting."],
            ["Verified financial inputs", "from Alpha Vantage before agent reasoning begins."],
            ["FastAPI + Next.js", "REST endpoints ready for your deal workflow."],
          ].map(([strong, rest], index) => (
            <div key={strong} className={`flex items-start gap-4 border-b border-[#1f1f1f] py-4 ${index === 0 ? "border-t" : ""}`}>
              <div className="mt-0.5 shrink-0 text-[13px] font-light text-[#3d3d3d]">—</div>
              <div className="text-[13px] font-light leading-[1.55] text-[#999]"><strong className="font-medium text-white">{strong}</strong> {rest}</div>
            </div>
          ))}
        </div>
      </FadeUp>
      <FadeUp delay={120} className="overflow-hidden border border-[#2e2e2e] bg-[#111]">
        <div className="flex items-center gap-2 border-b border-[#1f1f1f] bg-[#1a1a1a] px-4 py-[11px]">
          <div className="h-2.5 w-2.5 rounded-full bg-[#3d3d3d]" />
          <div className="h-2.5 w-2.5 rounded-full bg-[#3d3d3d]" />
          <div className="h-2.5 w-2.5 rounded-full bg-[#3d3d3d]" />
          <div className="ml-auto text-[9px] uppercase tracking-[1px] text-[#3d3d3d]">cronos/api — POST /api/analyze</div>
        </div>
        <div className="overflow-x-auto px-5 py-6 font-mono text-xs leading-8">
          <span className="block"><span className="text-[#3d3d3d]">$ </span><span className="text-[#bbb]">curl -X POST localhost:8001/api/analyze \</span></span>
          <span className="block text-[#bbb]">&nbsp;&nbsp;-d &apos;{`{"symbol": "NVDA"}`}&apos;</span>
          <span className="block h-2" />
          <span className="block text-[#555]">{`{`}</span>
          {[
            ['"company"', '"NVIDIA Corporation"'],
            ['"price"', '"875.20"'],
            ['"risk_score"', "34"],
            ['"conviction"', "87"],
          ].map(([key, value]) => (
            <span key={key} className="block"><span className="text-[#555]">&nbsp;&nbsp;</span><span className="text-[#999]">{key}</span><span className="text-[#555]">: </span><span className="text-[#bbb]">{value}</span><span className="text-[#555]">,</span></span>
          ))}
          <span className="block"><span className="text-[#555]">&nbsp;&nbsp;</span><span className="text-[#999]">&quot;recommendation&quot;</span><span className="text-[#555]">: </span><span className="font-semibold text-white">&quot;BUY&quot;</span></span>
          <span className="block text-[#555]">{`}`}</span>
          <span className="block h-2" />
          <span className="block"><span className="text-[#3d3d3d]">$ </span><span className="inline-block h-[13px] w-[7px] animate-pulse bg-white align-middle" /></span>
        </div>
      </FadeUp>
    </section>
  );
}

function MetricsBand() {
  return (
    <FadeUp className="relative z-10 grid border-t border-[#1f1f1f] bg-white md:grid-cols-4">
      {[["4", "Specialized AI agents"], ["25", "Financial signals"], ["~90s", "Full memo generation"], ["∞", "Memos stored"]].map(([num, desc]) => (
        <div key={num} className="border-b border-[#eee] px-10 py-12 text-left md:border-b-0 md:border-r last:md:border-r-0">
          <div className={`${instrumentSerif.className} mb-2.5 text-[56px] font-normal leading-none tracking-[-2px] text-black`}>{num}</div>
          <div className="text-[10px] font-normal uppercase tracking-[2px] text-[#777]">{desc}</div>
        </div>
      ))}
    </FadeUp>
  );
}

function Testimonial() {
  return (
    <section className="relative z-10 grid gap-10 border-t border-[#1f1f1f] bg-black px-5 py-20 md:grid-cols-[200px_1fr] md:gap-20 md:px-12 md:py-24">
      <FadeUp>
        <div className="pt-2 text-[10px] font-normal uppercase tracking-[3px] text-[#555]">04 — Signal</div>
      </FadeUp>
      <FadeUp delay={120}>
        <div className={`${instrumentSerif.className} mb-8 text-[clamp(22px,2.5vw,34px)] font-normal italic leading-[1.4] tracking-[-0.3px] text-white`}>
          &quot;The first time we ran CronOS on a live deal, it flagged a customer concentration risk our analysts had missed. The memo was boardroom-ready in ninety seconds.&quot;
        </div>
        <div className="flex items-center gap-5 text-[10px] font-normal uppercase tracking-[2px] text-[#555] before:h-px before:w-8 before:shrink-0 before:bg-[#3d3d3d]">Principal, Growth Equity · Tier I PE Firm</div>
      </FadeUp>
    </section>
  );
}

function Cta() {
  return (
    <section id="cta" className="relative z-10 grid items-center gap-12 border-t border-[#1f1f1f] bg-white px-5 py-20 md:px-12 md:py-24 lg:grid-cols-[1fr_auto] lg:gap-16">
      <FadeUp>
        <SectionTitle label="05 — Access" title="Upgrade Your" italic="Deal Intelligence" dark />
        <p className="mt-5 max-w-[480px] text-[15px] font-light leading-[1.75] text-[#666]">CronOS is built for PE principals, VC associates, and corp dev leads who need institutional-grade diligence without the six-week timeline.</p>
      </FadeUp>
      <FadeUp delay={120} className="flex min-w-[240px] flex-col items-stretch gap-3.5">
        <button onClick={openAnalysis} className="inline-block bg-black px-9 py-4 text-center text-[11px] font-medium uppercase tracking-[2px] text-white transition-colors hover:bg-[#1a1a1a]">Begin Analysis</button>
        <a href="http://127.0.0.1:8001/docs" className="inline-block border border-[#ddd] px-9 py-4 text-center text-[11px] font-normal uppercase tracking-[2px] text-[#777] no-underline transition-all hover:border-black hover:text-black">View API Docs</a>
        <div className="text-center text-[9px] font-normal uppercase tracking-[1.5px] text-[#aaa]">Local FastAPI · Next.js · Multi-agent workflow</div>
      </FadeUp>
    </section>
  );
}

function Footer() {
  const columns = [
    ["Platform", ["Financial Analysis", "Risk Detection", "Investment Thesis", "Memo Generation", "Vector Memory"]],
    ["Developers", ["API Reference", "FastAPI Docs", "Next.js SDK", "ChromaDB Guide", "Supabase Schema"]],
    ["Company", ["About CronOS", "Security", "Compliance", "Contact"]],
  ] as const;

  return (
    <>
      <footer className="relative z-10 grid gap-12 border-t border-[#1f1f1f] bg-[#0a0a0a] px-5 py-14 md:grid-cols-2 md:px-12 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <div className="mb-4 text-[15px] font-medium uppercase tracking-[6px] text-white">CronOS</div>
          <p className="max-w-60 text-xs font-light leading-[1.75] text-[#555]">Institutional-grade PE intelligence. Multi-agent. Real-time. Boardroom-ready.</p>
        </div>
        {columns.map(([title, links]) => (
          <div key={title}>
            <div className="mb-5 text-[10px] font-medium uppercase tracking-[2.5px] text-white">{title}</div>
            <ul className="list-none space-y-2.5">
              {links.map((link) => (
                <li key={link}><a href="#" className="text-[13px] font-light text-[#555] no-underline transition-colors hover:text-[#bbb]">{link}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </footer>
      <div className="relative z-10 flex flex-col gap-3 border-t border-[#1f1f1f] bg-black px-5 py-[18px] text-[9px] font-normal uppercase tracking-[1.5px] text-[#3d3d3d] md:flex-row md:items-center md:justify-between md:px-12">
        <span>© 2026 CronOS Intelligence Systems</span>
        <span>Analysis is AI-generated. Not investment advice.</span>
        <span>v2.4.1 · Build 20260526</span>
      </div>
    </>
  );
}

export default function Home() {
  const [scanTop, setScanTop] = useState(-20);

  useEffect(() => {
    document.title = "CronOS — Private Equity Intelligence Platform";
    const timer = setInterval(() => setScanTop((top) => (top > 100 ? -20 : 120)), 12000);
    const first = setTimeout(() => setScanTop(120), 200);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, []);

  return (
    <main className={`${dmSans.className} relative min-h-screen cursor-crosshair overflow-x-hidden bg-black text-[#bbb] selection:bg-white selection:text-black`}>
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-100"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
        }}
      />
      <div
        className="pointer-events-none fixed left-0 right-0 z-[1] h-40 bg-gradient-to-b from-transparent via-white/[0.012] to-transparent transition-[top] duration-[12000ms] ease-linear"
        style={{ top: `${scanTop}%` }}
      />
      <Nav />
      <Hero />
      <TickerTape />
      <Capabilities />
      <Workflow />
      <TerminalSection />
      <MetricsBand />
      <Testimonial />
      <Cta />
      <Footer />
      <AnalysisPageModal />
    </main>
  );
}
