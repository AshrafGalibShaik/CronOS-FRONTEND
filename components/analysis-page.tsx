"use client";
import { useEffect, useRef, useState } from "react";

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
interface RiskRow {
  category: string;
  level: string;
  justification: string;
}

interface AnalysisData {
  status: string;
  metadata: {
    symbol: string;
    company_name: string;
    sector: string;
    industry: string;
    analysis_date: string;
    confidence_score: number;
  };
  financials: {
    price: string;
    change_percent: string;
    market_cap: string;
    pe_ratio: string;
    ev_ebitda: string;
    profit_margin: string;
    revenue_growth_yoy: string;
    debt_to_equity: string;
    current_ratio: string;
    return_on_equity: string;
  };
  analysis: {
    market_analysis: {
      raw_text: string;
      tam_sam_som: string;
      key_trends: string[];
      regulatory_risks: string;
      agent_confidence: number;
    };
    risk_analysis: {
      raw_text: string;
      risk_matrix: RiskRow[];
      overall_risk_score: number;
      agent_confidence: number;
    };
    investment_thesis: {
      raw_text: string;
      recommendation: string;
      conviction_score: number;
      bull_cases: string[];
      bear_cases: string[];
      catalysts: string[];
    };
    pe_memo: {
      raw_text: string;
      download_url: string;
    };
  };
  persistence: {
    chromadb: { saved: boolean; document_id: string };
    supabase: { saved: boolean; record_id: string };
  };
}

type SectionKey = "market" | "risk" | "thesis" | "memo";
type View = "input" | "loading" | "analysis";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://cronos-flow.onrender.com";
const ANALYZE_ENDPOINT = `${API_BASE.replace(/\/$/, "")}/api/analyze`;

type ApiObject = Record<string, unknown>;

const asObject = (value: unknown): ApiObject =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as ApiObject)
    : {};

const asString = (value: unknown, fallback = "N/A") =>
  typeof value === "string" && value.trim() ? value : fallback;

const asBoolean = (value: unknown) => value === true;

const asNumber = (value: unknown, fallback: number) => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const splitTextItems = (text: string, fallback: string) => {
  const items = text
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter(Boolean)
    .slice(0, 4);

  return items.length ? items : [fallback];
};

const ratioPercent = (value: string, max: number) => {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(parsed / max, 1));
};

const formatMarketCap = (value: string) => {
  const marketCap = Number(value);
  if (!Number.isFinite(marketCap) || marketCap <= 0) return value || "N/A";
  if (marketCap >= 1e12) return `$${(marketCap / 1e12).toFixed(2)}T`;
  if (marketCap >= 1e9) return `$${(marketCap / 1e9).toFixed(1)}B`;
  if (marketCap >= 1e6) return `$${(marketCap / 1e6).toFixed(0)}M`;
  return `$${marketCap.toLocaleString()}`;
};

const normalizeAnalysisResponse = (payload: unknown, requestedSymbol: string): AnalysisData => {
  const root = asObject(payload);
  const metadata = asObject(root.metadata);
  const financials = asObject(root.financials);
  const analysis = asObject(root.analysis);
  const market = asObject(analysis.market_analysis);
  const risk = asObject(analysis.risk_analysis);
  const thesis = asObject(analysis.investment_thesis);
  const memo = asObject(analysis.pe_memo);
  const persistence = asObject(root.persistence);
  const chromadb = asObject(persistence.chromadb);
  const supabase = asObject(persistence.supabase);

  const symbol = asString(metadata.symbol, requestedSymbol);
  const marketRaw = asString(market.raw_text, "Market analysis was returned as raw text.");
  const riskRaw = asString(risk.raw_text, "Risk analysis was returned as raw text.");
  const thesisRaw = asString(thesis.raw_text, "Investment thesis was returned as raw text.");
  const memoRaw = asString(memo.raw_text, "Memo text was not returned by the API.");

  return {
    status: asString(root.status, "success"),
    metadata: {
      symbol,
      company_name: asString(metadata.company_name, asString(financials.name, symbol)),
      sector: asString(metadata.sector, asString(financials.sector)),
      industry: asString(metadata.industry, asString(financials.industry)),
      analysis_date: asString(metadata.analysis_date, new Date().toISOString().slice(0, 10)),
      confidence_score: asNumber(metadata.confidence_score, 75),
    },
    financials: {
      price: asString(financials.price),
      change_percent: asString(financials.change_percent, asString(financials.change_pct)),
      market_cap: asString(financials.market_cap),
      pe_ratio: asString(financials.pe_ratio),
      ev_ebitda: asString(financials.ev_ebitda),
      profit_margin: asString(financials.profit_margin),
      revenue_growth_yoy: asString(financials.revenue_growth_yoy, asString(financials.revenue_growth)),
      debt_to_equity: asString(financials.debt_to_equity, asString(financials.debt_equity)),
      current_ratio: asString(financials.current_ratio),
      return_on_equity: asString(financials.return_on_equity, asString(financials.roe)),
    },
    analysis: {
      market_analysis: {
        raw_text: marketRaw,
        tam_sam_som: asString(market.tam_sam_som, marketRaw),
        key_trends: Array.isArray(market.key_trends)
          ? market.key_trends.map((item) => String(item)).filter(Boolean)
          : splitTextItems(marketRaw, "See the raw market analysis."),
        regulatory_risks: asString(market.regulatory_risks, "See the raw market analysis for regulatory context."),
        agent_confidence: asNumber(market.agent_confidence, 75),
      },
      risk_analysis: {
        raw_text: riskRaw,
        risk_matrix: Array.isArray(risk.risk_matrix)
          ? (risk.risk_matrix as RiskRow[])
          : [{ category: "Overall", level: "MEDIUM", justification: riskRaw }],
        overall_risk_score: asNumber(risk.overall_risk_score, 50),
        agent_confidence: asNumber(risk.agent_confidence, 70),
      },
      investment_thesis: {
        raw_text: thesisRaw,
        recommendation: asString(thesis.recommendation, "Review"),
        conviction_score: asNumber(thesis.conviction_score, 70),
        bull_cases: Array.isArray(thesis.bull_cases)
          ? thesis.bull_cases.map((item) => String(item)).filter(Boolean)
          : splitTextItems(thesisRaw, "See the raw investment thesis."),
        bear_cases: Array.isArray(thesis.bear_cases)
          ? thesis.bear_cases.map((item) => String(item)).filter(Boolean)
          : ["See the raw investment thesis for downside considerations."],
        catalysts: Array.isArray(thesis.catalysts)
          ? thesis.catalysts.map((item) => String(item)).filter(Boolean)
          : splitTextItems(thesisRaw, "See the raw investment thesis."),
      },
      pe_memo: {
        raw_text: memoRaw,
        download_url: asString(
          memo.download_url,
          `data:text/plain;charset=utf-8,${encodeURIComponent(memoRaw)}`,
        ),
      },
    },
    persistence: {
      chromadb: {
        saved: asBoolean(chromadb.saved),
        document_id: asString(chromadb.document_id, asString(chromadb.error, "Not saved")),
      },
      supabase: {
        saved: asBoolean(supabase.saved),
        record_id: asString(supabase.record_id, asString(supabase.message, "Not saved")),
      },
    },
  };
};

// ─────────────────────────────────────────────
// LOADING STEPS
// ─────────────────────────────────────────────
const LOADING_STEPS = [
  "Fetching Alpha Vantage — Company Overview",
  "Fetching Alpha Vantage — Income Statement",
  "Fetching Alpha Vantage — Balance Sheet",
  "Fetching Alpha Vantage — Real-time Quote",
  "Running Market Analysis Agent",
  "Running Risk Detection Agent",
  "Running Investment Thesis Agent",
  "Generating PE Investment Memo",
  "Persisting to ChromaDB & Supabase",
];

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────
function Logo() {
  return (
    <div className="flex shrink-0 items-center gap-3.5">
      <div className="flex h-[26px] w-[26px] rotate-45 items-center justify-center border-[1.5px] border-white">
        <div className="h-[9px] w-[9px] bg-white" />
      </div>
      <span className="text-[17px] font-medium uppercase tracking-[8px] text-white">
        CronOS
      </span>
    </div>
  );
}

function Section({
  id,
  number,
  title,
  badge,
  open,
  onToggle,
  children,
}: {
  id: SectionKey;
  number: string;
  title: string;
  badge: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="border-b border-[#1f1f1f] animate-in fade-in slide-in-from-bottom-4 duration-700"
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between border-b border-[#1f1f1f] px-5 py-7 text-left transition-colors hover:bg-white/[0.015] md:px-10"
      >
        <div className="flex flex-wrap items-center gap-4 md:gap-5">
          <span className="text-[9px] uppercase tracking-[2px] text-[#3d3d3d]">
            {number} —
          </span>
          <span className="font-serif text-[22px] font-normal tracking-[-0.3px] text-white">
            {title}
          </span>
          <span className="border border-[#2e2e2e] px-2.5 py-1 text-[9px] uppercase tracking-[1.5px] text-[#999]">
            {badge}
          </span>
        </div>
        <span
          className={`text-xs text-[#555] transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>
      <div
        className={`overflow-hidden transition-all duration-500 ease-out ${open ? "max-h-[2200px]" : "max-h-0"}`}
      >
        <div className="p-5 md:p-10 md:pt-9">{children}</div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// INPUT VIEW
// ─────────────────────────────────────────────
function InputView({
  onSubmit,
  error,
}: {
  onSubmit: (symbol: string) => void;
  error: string | null;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sym = value.trim().toUpperCase();
    if (sym) onSubmit(sym);
  };

  const quickTickers = ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "TSLA", "META", "JPM"];

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black [cursor:crosshair]">
      {/* grid bg */}
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:80px_80px]" />
      {/* scanline */}
      <div className="pointer-events-none fixed inset-x-0 -top-40 h-40 animate-[pulse_12s_linear_infinite] bg-gradient-to-b from-transparent via-white/[0.012] to-transparent" />

      {/* nav */}
      <nav className="relative z-10 flex h-[58px] shrink-0 items-center border-b border-[#1f1f1f] px-6 md:px-12">
        <Logo />
        <div className="ml-auto flex items-center gap-2 text-[10px] uppercase tracking-[1.5px] text-[#555]">
          <div className="h-[5px] w-[5px] animate-pulse rounded-full bg-white" />
          <span>Intelligence Platform</span>
        </div>
      </nav>

      {/* hero */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6">
        <div className="w-full max-w-2xl">
          {/* eyebrow */}
          <div className="mb-8 flex items-center gap-3.5 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="h-px w-7 bg-white" />
            <span className="text-[10px] uppercase tracking-[3px] text-[#555]">
              Multi-Agent PE Due Diligence
            </span>
          </div>

          {/* title */}
          <h1
            className="mb-4 font-serif text-[clamp(42px,6vw,80px)] font-normal leading-none tracking-[-2px] text-white animate-in fade-in slide-in-from-bottom-6 duration-700"
            style={{ animationDelay: "80ms" }}
          >
            Enter a<br />
            <span className="italic text-[#bbb]">ticker symbol.</span>
          </h1>
          <p
            className="mb-10 text-[14px] font-light leading-7 text-[#555] animate-in fade-in slide-in-from-bottom-4 duration-700"
            style={{ animationDelay: "160ms" }}
          >
            Four AI agents run in sequence — market analysis, risk detection,
            investment thesis, and boardroom-ready PE memo. Results in ~90 seconds.
          </p>

          {/* form */}
          <form
            onSubmit={handleSubmit}
            className="animate-in fade-in slide-in-from-bottom-4 duration-700"
            style={{ animationDelay: "220ms" }}
          >
            <div className="flex border border-[#2e2e2e] focus-within:border-[#555] transition-colors">
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value.toUpperCase())}
                placeholder="AAPL"
                maxLength={10}
                className="flex-1 bg-transparent px-6 py-5 font-mono text-[22px] font-light uppercase tracking-[4px] text-white placeholder-[#2e2e2e] outline-none"
              />
              <button
                type="submit"
                disabled={!value.trim()}
                className="shrink-0 bg-white px-8 py-5 text-[11px] font-medium uppercase tracking-[2px] text-black transition-colors hover:bg-[#eee] disabled:opacity-30"
              >
                Run Analysis →
              </button>
            </div>
            {error && (
              <p className="mt-3 text-[11px] uppercase tracking-[1.5px] text-[#555]">
                ✕ {error}
              </p>
            )}
          </form>

          {/* quick picks */}
          <div
            className="mt-6 animate-in fade-in slide-in-from-bottom-4 duration-700"
            style={{ animationDelay: "300ms" }}
          >
            <div className="mb-3 text-[9px] uppercase tracking-[2px] text-[#3d3d3d]">
              Quick tickers
            </div>
            <div className="flex flex-wrap gap-2">
              {quickTickers.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setValue(t); onSubmit(t); }}
                  className="border border-[#1f1f1f] px-4 py-2 font-mono text-[11px] uppercase tracking-[2px] text-[#555] transition-colors hover:border-[#3d3d3d] hover:text-[#bbb]"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* footer strip */}
      <div className="relative z-10 flex items-center justify-between border-t border-[#1f1f1f] px-6 py-3 md:px-12">
        <span className="text-[9px] uppercase tracking-[1.5px] text-[#2e2e2e]">
          Groq Qwen3 32B · Alpha Vantage · ChromaDB · Supabase
        </span>
        <span className="text-[9px] uppercase tracking-[1.5px] text-[#2e2e2e]">
          v2.4.1
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// LOADING VIEW
// ─────────────────────────────────────────────
function LoadingView({ symbol, stepIndex }: { symbol: string; stepIndex: number }) {
  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black [cursor:crosshair]">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:80px_80px]" />

      <div className="relative z-10 w-full max-w-lg px-6">
        <div className="mb-8">
          <div className="mb-2 text-[10px] uppercase tracking-[3px] text-[#555]">
            Running analysis for
          </div>
          <div className="font-serif text-[52px] font-normal leading-none tracking-[-2px] text-white">
            {symbol}
          </div>
        </div>

        {/* steps */}
        <div className="border border-[#1f1f1f] bg-[#0a0a0a]">
          {LOADING_STEPS.map((step, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex;
            return (
              <div
                key={step}
                className={`flex items-center gap-4 border-b border-[#1f1f1f] px-5 py-3.5 last:border-b-0 transition-all duration-300 ${active ? "bg-white/[0.025]" : ""}`}
              >
                <div className="w-5 shrink-0 text-center">
                  {done ? (
                    <span className="text-[10px] text-[#555]">✓</span>
                  ) : active ? (
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  ) : (
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#2e2e2e]" />
                  )}
                </div>
                <span
                  className={`text-[11px] font-light tracking-[0.3px] transition-colors ${
                    done
                      ? "text-[#3d3d3d] line-through"
                      : active
                      ? "text-[#bbb]"
                      : "text-[#2e2e2e]"
                  }`}
                >
                  {step}
                </span>
              </div>
            );
          })}
        </div>

        {/* progress bar */}
        <div className="mt-5 h-px bg-[#1f1f1f]">
          <div
            className="h-full bg-white transition-all duration-700 ease-out"
            style={{ width: `${Math.round((stepIndex / LOADING_STEPS.length) * 100)}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[9px] uppercase tracking-[1.5px] text-[#3d3d3d]">
          <span>Processing</span>
          <span>{Math.round((stepIndex / LOADING_STEPS.length) * 100)}%</span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ANALYSIS VIEW
// ─────────────────────────────────────────────
function AnalysisView({
  data,
  onReset,
}: {
  data: AnalysisData;
  onReset: () => void;
}) {
  const [animated, setAnimated] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sections, setSections] = useState<Record<SectionKey, boolean>>({
    market: true,
    risk: true,
    thesis: true,
    memo: true,
  });

  useEffect(() => {
    const t = window.setTimeout(() => setAnimated(true), 250);
    return () => window.clearTimeout(t);
  }, []);

  const toggleSection = (key: SectionKey) =>
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleCopy = async () => {
    await navigator.clipboard.writeText(data.persistence.supabase.record_id);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const { metadata, financials, analysis, persistence } = data;
  const { market_analysis, risk_analysis, investment_thesis, pe_memo } = analysis;

  // derive display values
  const marketCapDisplay = formatMarketCap(financials.market_cap);

  const heroMetrics = [
    ["P/E Ratio", financials.pe_ratio, "vs sector avg"],
    ["EV / EBITDA", financials.ev_ebitda, "Multiple"],
    ["Profit Margin", financials.profit_margin, "Net margin"],
    ["Rev Growth YoY", financials.revenue_growth_yoy, "Annual"],
    ["Confidence", String(metadata.confidence_score), "Overall score"],
  ];

  const confidenceBars = [
    ["Market Analysis", market_analysis.agent_confidence],
    ["Risk Assessment", risk_analysis.agent_confidence],
    ["Investment Thesis", investment_thesis.conviction_score],
  ];

  const financialRows: [string, string, boolean][] = [
    ["Debt / Equity", financials.debt_to_equity, false],
    ["Current Ratio", financials.current_ratio, false],
    ["Return on Equity", financials.return_on_equity, true],
    ["EV / EBITDA", `${financials.ev_ebitda}×`, false],
    ["P/E Ratio", `${financials.pe_ratio}×`, false],
    ["Profit Margin", financials.profit_margin, true],
    ["Revenue Growth", financials.revenue_growth_yoy, false],
  ];

  const ratioBars = [
    ["P/E", `${financials.pe_ratio}×`, ratioPercent(financials.pe_ratio, 50)],
    ["ROE", financials.return_on_equity, ratioPercent(financials.return_on_equity, 200)],
    ["Margin", financials.profit_margin, ratioPercent(financials.profit_margin, 50)],
    ["Rev Gr", financials.revenue_growth_yoy, ratioPercent(financials.revenue_growth_yoy, 20)],
    ["EV/EBIT", `${financials.ev_ebitda}×`, ratioPercent(financials.ev_ebitda, 40)],
  ] as [string, string, number][];

  const downloadUrl = /^(https?:|data:)/.test(pe_memo.download_url)
    ? pe_memo.download_url
    : `${API_BASE.replace(/\/$/, "")}${pe_memo.download_url}`;

  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-black text-[#bbb] [cursor:crosshair]">
      <div className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:80px_80px]" />
      <div className="pointer-events-none fixed inset-x-0 -top-40 z-[1] h-40 animate-[pulse_12s_linear_infinite] bg-gradient-to-b from-transparent via-white/[0.012] to-transparent" />

      {/* NAV */}
      <nav className="fixed inset-x-0 top-0 z-[90] flex h-[58px] items-center border-b border-[#1f1f1f] bg-black/95 px-5 backdrop-blur-xl md:px-12">
        <Logo />
        <div className="ml-8 hidden h-[58px] md:flex">
          {(["market", "risk", "thesis", "memo"] as const).map((id, i) => (
            <a
              key={id}
              href={`#${id}`}
              className={`flex h-full items-center border-r border-[#1f1f1f] px-5 text-[11px] uppercase tracking-[2px] text-[#555] transition-colors hover:text-white ${i === 0 ? "border-l" : ""}`}
            >
              {id.charAt(0).toUpperCase() + id.slice(1)}
            </a>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-4 md:gap-6">
          <div className="hidden items-center gap-2 text-[10px] uppercase tracking-[1.5px] text-[#555] sm:flex">
            <div className="h-[5px] w-[5px] animate-pulse rounded-full bg-white" />
            <span>Live Analysis</span>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="bg-white px-5 py-2.5 text-[10px] font-medium uppercase tracking-[2px] text-black transition-colors hover:bg-[#eee]"
          >
            New Analysis
          </button>
        </div>
      </nav>

      <main className="relative z-10 pt-[58px]">
        {/* HERO */}
        <header className="border-b border-[#1f1f1f] animate-in fade-in slide-in-from-bottom-6 duration-700">
          <div className="grid gap-10 border-b border-[#1f1f1f] px-5 py-12 md:grid-cols-[1fr_auto] md:px-12">
            <div>
              <div className="mb-5 flex items-center gap-3.5">
                <div className="h-px w-7 bg-white" />
                <span className="text-[10px] uppercase tracking-[3px] text-[#999]">
                  PE Intelligence Report · {metadata.analysis_date}
                </span>
              </div>
              <h1 className="font-serif text-[clamp(44px,5.5vw,72px)] font-normal leading-none tracking-[-1.5px] text-white">
                {metadata.company_name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-3 md:gap-5">
                {[metadata.symbol, metadata.sector, metadata.industry].map((tag) => (
                  <span
                    key={tag}
                    className="border border-[#2e2e2e] px-3 py-1 text-[10px] uppercase tracking-[2px] text-[#555]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="pt-1 text-left md:text-right">
              <div className="mb-1.5 text-[10px] uppercase tracking-[2px] text-[#555]">
                Current Price
              </div>
              <div className="font-serif text-[52px] font-normal leading-none tracking-[-1px] text-white">
                ${financials.price}
              </div>
              <div className="mt-1.5 text-sm text-[#bbb]">
                {financials.change_percent} today
              </div>
            </div>
          </div>

          {/* metrics bar */}
          <div className="grid grid-cols-2 md:grid-cols-5">
            {heroMetrics.map(([label, value, sub], index) => (
              <div
                key={label}
                className={`border-b border-r border-[#1f1f1f] px-5 py-6 md:border-b-0 md:px-8 ${
                  index === 0 ? "md:pl-12" : ""
                } ${index === heroMetrics.length - 1 ? "md:border-r-0" : ""}`}
              >
                <div className="mb-2 text-[9px] uppercase tracking-[2px] text-[#555]">
                  {label}
                </div>
                <div className="font-serif text-[26px] font-normal leading-none tracking-[-0.5px] text-white">
                  {value}
                </div>
                <div className="mt-1 text-[10px] font-light text-[#555]">{sub}</div>
              </div>
            ))}
          </div>
        </header>

        {/* CONFIDENCE BAND */}
        <div className="flex min-h-11 items-center overflow-x-auto border-b border-[#1f1f1f] bg-[#111] px-5 md:px-12">
          {confidenceBars.map(([label, score]) => (
            <div
              key={label}
              className="mr-7 flex shrink-0 items-center gap-3.5 border-r border-[#1f1f1f] py-3 pr-7"
            >
              <span className="text-[9px] uppercase tracking-[2px] text-[#555]">{label}</span>
              <div className="h-0.5 w-20 overflow-hidden bg-[#1f1f1f]">
                <div
                  className="h-full bg-white transition-all duration-1000 ease-out"
                  style={{ width: animated ? `${score}%` : "0%" }}
                />
              </div>
              <span className="text-[10px] font-medium text-[#bbb]">{score}</span>
            </div>
          ))}
          <div className="ml-auto flex shrink-0 items-center gap-4 py-2">
            <div>
              <div className="text-[9px] uppercase tracking-[2px] text-[#555]">
                Conviction Score
              </div>
              <div className="font-serif text-[22px] leading-none text-white">
                {investment_thesis.conviction_score} / 100
              </div>
            </div>
            <div className="group relative overflow-hidden border-[1.5px] border-white px-5 py-1.5 text-[10px] font-semibold uppercase tracking-[3px] text-white">
              <span className="absolute inset-0 origin-left scale-x-0 bg-white transition-transform duration-200 group-hover:scale-x-100" />
              <span className="relative z-10 group-hover:text-black">
                {investment_thesis.recommendation}
              </span>
            </div>
          </div>
        </div>

        {/* BODY */}
        <div className="grid lg:grid-cols-[1fr_340px]">
          <div className="border-r border-[#1f1f1f]">

            {/* 01 MARKET */}
            <Section
              id="market"
              number="01"
              title="Market Analysis"
              badge={`Agent · Confidence ${market_analysis.agent_confidence}`}
              open={sections.market}
              onToggle={() => toggleSection("market")}
            >
              <div className="mb-7 border border-[#1f1f1f] bg-[#111] px-7 py-6">
                <div className="mb-2.5 text-[9px] uppercase tracking-[2px] text-[#555]">
                  TAM / SAM / SOM
                </div>
                <p className="text-[13px] font-light leading-7 text-[#999]">
                  {market_analysis.tam_sam_som}
                </p>
              </div>
              <div className="mb-6">
                <div className="mb-3 text-[9px] uppercase tracking-[2px] text-[#555]">
                  Key Market Trends
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {market_analysis.key_trends.map((trend) => (
                    <div
                      key={trend}
                      className="flex items-start gap-3 border border-[#1f1f1f] bg-[#111] px-4 py-4"
                    >
                      <span className="mt-0.5 shrink-0 text-xs text-[#3d3d3d]">—</span>
                      <span className="text-xs font-light leading-6 text-[#999]">{trend}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-3.5 border border-[#2e2e2e] px-5 py-4">
                <span className="mt-0.5 shrink-0 border border-[#1f1f1f] px-2 py-1 text-[10px] uppercase tracking-[1.5px] text-[#555]">
                  Reg Risk
                </span>
                <p className="text-xs font-light leading-6 text-[#777]">
                  {market_analysis.regulatory_risks}
                </p>
              </div>
            </Section>

            {/* 02 RISK */}
            <Section
              id="risk"
              number="02"
              title="Risk Assessment"
              badge={`Agent · Confidence ${risk_analysis.agent_confidence}`}
              open={sections.risk}
              onToggle={() => toggleSection("risk")}
            >
              <div className="mb-7 grid border border-[#1f1f1f] md:grid-cols-[180px_1fr]">
                <div className="border-b border-[#1f1f1f] px-9 py-7 text-center md:border-b-0 md:border-r">
                  <div className="font-serif text-[56px] leading-none tracking-[-2px] text-white">
                    {risk_analysis.overall_risk_score}
                  </div>
                  <div className="mt-2 text-[9px] uppercase tracking-[2px] text-[#555]">
                    Overall Risk
                  </div>
                  <div className="mt-1 text-[10px] font-light text-[#3d3d3d]">
                    / 100 ·{" "}
                    {risk_analysis.overall_risk_score < 35
                      ? "Low"
                      : risk_analysis.overall_risk_score < 60
                      ? "Moderate"
                      : "High"}
                  </div>
                </div>
                <div className="px-7 py-6">
                  <div className="mb-4 text-[9px] uppercase tracking-[2px] text-[#555]">
                    Risk Spectrum
                  </div>
                  <div className="relative mb-2.5 h-[3px] bg-[#1f1f1f]">
                    <div
                      className="h-full bg-gradient-to-r from-[#3d3d3d] via-[#999] to-white transition-all delay-200 duration-1000"
                      style={{
                        width: animated
                          ? `${risk_analysis.overall_risk_score}%`
                          : "0%",
                      }}
                    />
                    <div
                      className="absolute -top-[5px] h-[13px] w-0.5 bg-white transition-all delay-200 duration-1000"
                      style={{
                        left: animated
                          ? `${risk_analysis.overall_risk_score}%`
                          : "0%",
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[8px] uppercase tracking-[1px] text-[#3d3d3d]">
                    <span>Low</span>
                    <span>Moderate</span>
                    <span>High</span>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden border border-b-0 border-[#1f1f1f]">
                <div className="grid border-b border-[#1f1f1f] bg-[#1a1a1a] md:grid-cols-[200px_90px_1fr]">
                  {["Risk Category", "Level", "Justification"].map((h) => (
                    <div
                      key={h}
                      className="border-r border-[#1f1f1f] px-5 py-3.5 text-[9px] uppercase tracking-[2px] text-[#555] last:border-r-0"
                    >
                      {h}
                    </div>
                  ))}
                </div>
                {risk_analysis.risk_matrix.map((row) => (
                  <div
                    key={row.category}
                    className="grid border-b border-[#1f1f1f] md:grid-cols-[200px_90px_1fr]"
                  >
                    <div className="border-r border-[#1f1f1f] px-5 py-3.5 text-[11px] font-light text-[#999]">
                      {row.category}
                    </div>
                    <div className="border-r border-[#1f1f1f] px-5 py-3.5">
                      <span
                        className={`inline-block border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[1.5px] ${
                          row.level === "HIGH"
                            ? "border-[#bbb] text-[#bbb]"
                            : row.level === "MEDIUM"
                            ? "border-[#555] text-[#555]"
                            : "border-[#3d3d3d] text-[#999]"
                        }`}
                      >
                        {row.level}
                      </span>
                    </div>
                    <div className="px-5 py-3.5 text-[11px] font-light text-[#999]">
                      {row.justification}
                    </div>
                  </div>
                ))}
              </div>
            </Section>

            {/* 03 THESIS */}
            <Section
              id="thesis"
              number="03"
              title="Investment Thesis"
              badge={`Agent · Conviction ${investment_thesis.conviction_score}`}
              open={sections.thesis}
              onToggle={() => toggleSection("thesis")}
            >
              <div className="mb-7 grid gap-5 md:grid-cols-2">
                <div>
                  <div className="mb-3.5 flex items-center gap-2.5 border-b border-[#1f1f1f] pb-3.5 text-[9px] uppercase tracking-[2.5px] text-[#bbb]">
                    <span className="h-[5px] w-[5px] rounded-full bg-[#bbb]" />
                    Bull Cases
                  </div>
                  {investment_thesis.bull_cases.map((item) => (
                    <div
                      key={item}
                      className="flex gap-3 border-b border-[#1f1f1f] py-3 text-xs font-light leading-6 text-[#999]"
                    >
                      <span>↑</span>
                      {item}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="mb-3.5 flex items-center gap-2.5 border-b border-[#1f1f1f] pb-3.5 text-[9px] uppercase tracking-[2.5px] text-[#555]">
                    <span className="h-[5px] w-[5px] rounded-full bg-[#555]" />
                    Bear Cases
                  </div>
                  {investment_thesis.bear_cases.map((item) => (
                    <div
                      key={item}
                      className="flex gap-3 border-b border-[#1f1f1f] py-3 text-xs font-light leading-6 text-[#999]"
                    >
                      <span className="text-[#555]">↓</span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-3.5 text-[9px] uppercase tracking-[2px] text-[#555]">
                  Near-Term Catalysts
                </div>
                {investment_thesis.catalysts.map((item, index) => (
                  <div
                    key={item}
                    className="flex gap-4 border-b border-[#1f1f1f] py-3.5 text-[13px] font-light leading-6 text-[#999] first:border-t"
                  >
                    <span className="w-5 shrink-0 text-[9px] tracking-[1px] text-[#3d3d3d]">
                      0{index + 1}
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </Section>

            {/* 04 MEMO */}
            <Section
              id="memo"
              number="04"
              title="PE Investment Memorandum"
              badge="Boardroom Ready"
              open={sections.memo}
              onToggle={() => toggleSection("memo")}
            >
              <div className="flex flex-col gap-8 border border-[#2e2e2e] bg-[#111] px-7 py-8 md:flex-row md:items-center md:justify-between md:px-9">
                <div className="flex-1">
                  <div className="mb-3 text-[9px] uppercase tracking-[2.5px] text-[#555]">
                    Private Equity Investment Memorandum · {metadata.symbol} ·{" "}
                    {metadata.analysis_date}
                  </div>
                  <div className="mb-2.5 font-serif text-[26px] font-normal tracking-[-0.5px] text-white">
                    {metadata.symbol} — High-Conviction
                    <br />
                    Growth Scenario
                  </div>
                  <p className="max-w-xl text-[13px] font-light leading-7 text-[#555]">
                    {pe_memo.raw_text.slice(0, 240)}…
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2.5">
                  <a
                    className="bg-white px-7 py-3 text-center text-[10px] font-medium uppercase tracking-[2px] text-black transition-colors hover:bg-[#eee]"
                    href={downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    ↓ Download Memo
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="border border-[#2e2e2e] px-7 py-3 text-[10px] uppercase tracking-[2px] text-[#999] transition-colors hover:border-white hover:text-white"
                  >
                    {copied ? "Copied" : "Copy ID"}
                  </button>
                </div>
              </div>
            </Section>
          </div>

          {/* SIDEBAR */}
          <aside className="h-auto overflow-y-auto lg:sticky lg:top-[58px] lg:h-[calc(100vh-58px)]">
            {/* financials */}
            <div className="border-b border-[#1f1f1f] px-7 py-7">
              <div className="mb-5 border-b border-[#1f1f1f] pb-3.5 text-[9px] uppercase tracking-[2.5px] text-[#555]">
                Financial Snapshot
              </div>
              <div className="mb-1 border-b border-[#1f1f1f] py-4">
                <div className="mb-1 text-[9px] uppercase tracking-[2px] text-[#555]">
                  Market Cap
                </div>
                <div className="font-serif text-[32px] leading-tight tracking-[-1px] text-white">
                  {marketCapDisplay}
                </div>
                <div className="mt-0.5 text-[10px] font-light text-[#555]">
                  USD · As of {metadata.analysis_date}
                </div>
              </div>
              {financialRows.map(([key, value, highlight]) => (
                <div
                  key={key}
                  className="flex items-center justify-between border-b border-[#1f1f1f] py-3 last:border-b-0"
                >
                  <span className="text-[11px] font-light text-[#555]">{key}</span>
                  <span
                    className={`text-xs ${
                      highlight ? "font-medium text-white" : "font-normal text-[#bbb]"
                    }`}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>

            {/* ratio bars */}
            <div className="border-b border-[#1f1f1f] px-7 py-7">
              <div className="mb-5 border-b border-[#1f1f1f] pb-3.5 text-[9px] uppercase tracking-[2.5px] text-[#555]">
                Key Ratios vs Sector
              </div>
              {ratioBars.map(([key, value, pct]) => (
                <div key={key} className="mb-2 flex items-center gap-2.5">
                  <span className="w-[60px] shrink-0 text-right text-[9px] uppercase tracking-[1px] text-[#555]">
                    {key}
                  </span>
                  <div className="h-0.5 flex-1 bg-[#1f1f1f]">
                    <div
                      className="h-full bg-[#999] transition-all duration-1000"
                      style={{ width: animated ? `${Math.round(pct * 100)}%` : "0%" }}
                    />
                  </div>
                  <span className="w-11 shrink-0 text-right text-[10px] text-[#bbb]">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            {/* persistence */}
            <div className="border-b border-[#1f1f1f] px-7 py-7">
              <div className="mb-5 border-b border-[#1f1f1f] pb-3.5 text-[9px] uppercase tracking-[2.5px] text-[#555]">
                Data Persistence
              </div>
              {[
                ["ChromaDB", persistence.chromadb.document_id, persistence.chromadb.saved],
                ["Supabase", persistence.supabase.record_id.slice(0, 18), persistence.supabase.saved],
              ].map(([service, id, saved]) => (
                <div
                  key={String(service)}
                  className="flex items-center gap-3 border-b border-[#1f1f1f] py-3 last:border-b-0"
                >
                  <div
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${saved ? "bg-white" : "bg-[#3d3d3d]"}`}
                  />
                  <div className="flex-1">
                    <div className="text-[11px] text-[#bbb]">{service}</div>
                    <div className="mt-0.5 text-[9px] font-light tracking-[0.3px] text-[#555]">
                      {id}
                    </div>
                  </div>
                  <span className="border border-[#1f1f1f] px-2 py-1 text-[9px] uppercase tracking-[1.5px] text-[#3d3d3d]">
                    {saved ? "Saved" : "Failed"}
                  </span>
                </div>
              ))}
            </div>

            {/* meta */}
            <div className="border-b border-[#1f1f1f] px-7 py-4">
              {[
                ["Analysis Date", metadata.analysis_date],
                ["Sector", metadata.sector],
                ["Confidence", `${metadata.confidence_score} / 100`],
                ["Model", "Groq Qwen3 32B"],
              ].map(([key, value]) => (
                <div
                  key={key}
                  className="mb-1 flex justify-between text-[9px] uppercase tracking-[1.5px] text-[#3d3d3d] last:mb-0"
                >
                  <span>{key}</span>
                  <span>{value}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>

        {/* FOOTER */}
        <footer className="relative z-10 flex flex-col gap-2 border-t border-[#1f1f1f] bg-[#111] px-5 py-4 md:flex-row md:items-center md:justify-between md:px-12">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
            <span className="text-[11px] font-medium uppercase tracking-[4px] text-white">
              CronOS
            </span>
            <span className="text-[9px] font-light tracking-[0.5px] text-[#3d3d3d]">
              Analysis is AI-generated and does not constitute investment advice. Not for redistribution.
            </span>
          </div>
          <div className="text-[9px] uppercase tracking-[1.5px] text-[#3d3d3d]">
            v2.4.1 · Build 20260526
          </div>
        </footer>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────
// ROOT PAGE
// ─────────────────────────────────────────────
function CronOSAnalysisExperience({ onClose }: { onClose: () => void }) {
  const [view, setView] = useState<View>("input");
  const [symbol, setSymbol] = useState("");
  const [stepIndex, setStepIndex] = useState(0);
  const [data, setData] = useState<AnalysisData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async (sym: string) => {
    setSymbol(sym);
    setError(null);
    setStepIndex(0);
    setView("loading");

    // simulate step progression while waiting for the real API
    let step = 0;
    const stepTimer = window.setInterval(() => {
      step += 1;
      if (step < LOADING_STEPS.length - 1) setStepIndex(step);
    }, 1800);

    try {
      const res = await fetch(ANALYZE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol: sym, options: { bypass_cache: false, max_semantic_results: 3 } }),
      });

      if (!res.ok) {
        let errMsg = `HTTP ${res.status}`;
        try {
          const errData = await res.json();
          if (errData && errData.detail) {
            errMsg = errData.detail;
          }
        } catch {
          try {
            const rawText = await res.text();
            if (rawText) errMsg = rawText;
          } catch {}
        }
        throw new Error(errMsg);
      }

      const resData = await res.json();
      if (resData && resData.status === "error") {
        throw new Error(resData.detail || "Analysis failed");
      }
      const json = normalizeAnalysisResponse(resData, sym);
      window.clearInterval(stepTimer);
      setStepIndex(LOADING_STEPS.length);
      await new Promise((r) => window.setTimeout(r, 500));
      setData(json);
      setView("analysis");
    } catch (err) {
      window.clearInterval(stepTimer);
      setError(err instanceof Error ? err.message : "Request failed");
      setView("input");
    }
  };

  const reset = () => {
    setView("input");
    setData(null);
    setSymbol("");
    setStepIndex(0);
  };

  return (
    <>
      <button
        type="button"
        onClick={onClose}
        className="fixed right-5 top-4 z-[120] border border-[#2e2e2e] bg-black/90 px-4 py-2 text-[10px] uppercase tracking-[2px] text-[#999] backdrop-blur transition-colors hover:border-white hover:text-white"
      >
        Close
      </button>
      {view === "loading" ? (
        <LoadingView symbol={symbol} stepIndex={stepIndex} />
      ) : view === "analysis" && data ? (
        <AnalysisView data={data} onReset={reset} />
      ) : (
        <InputView onSubmit={runAnalysis} error={error} />
      )}
    </>
  );
}

export default function AnalysisPageModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openAnalysis = () => setOpen(true);
    window.addEventListener("open-analysis", openAnalysis);
    return () => window.removeEventListener("open-analysis", openAnalysis);
  }, []);

  if (!open) return null;
  return <CronOSAnalysisExperience onClose={() => setOpen(false)} />;
}
