"use client";

import { useState } from "react";
import { UserProfile } from "@clerk/nextjs";
import Link from "next/link";

interface ProfileClientProps {
  userEmail: string;
  userImageUrl: string;
  userName: string;
  userId: string;
}

export default function ProfileClient({
  userEmail,
  userImageUrl,
  userName,
  userId,
}: ProfileClientProps) {
  const [activeTab, setActiveTab] = useState<"settings" | "subscription" | "developer">("settings");
  const [copied, setCopied] = useState(false);

  const handleCopyApiKey = async () => {
    await navigator.clipboard.writeText("cr_live_51OzhF1HkY7zWqL0p9kR2");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative min-h-screen bg-black text-[#bbb] selection:bg-white selection:text-black">
      {/* Grid background */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-100"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
        }}
      />

      {/* Nav */}
      <nav className="fixed inset-x-0 top-0 z-50 flex h-[58px] items-center border-b border-[#1f1f1f] bg-black/95 px-4 backdrop-blur-xl md:px-12">
        <Link href="/" className="flex shrink-0 items-center gap-3.5 no-underline">
          <div className="flex h-[26px] w-[26px] rotate-45 items-center justify-center border-[1.5px] border-white">
            <div className="h-[9px] w-[9px] bg-white" />
          </div>
          <span className="text-[15px] font-medium uppercase tracking-[6px] text-white sm:text-[17px] sm:tracking-[8px]">CronOS</span>
        </Link>
        <div className="ml-14 hidden h-[58px] lg:flex">
          <Link
            href="/"
            className="flex h-full items-center border-r border-[#1f1f1f] border-l px-[22px] text-[11px] font-normal uppercase tracking-[2px] text-[#555] no-underline transition-colors hover:text-white"
          >
            ← Back to Platform
          </Link>
        </div>
        <div className="ml-auto flex items-center gap-6">
          <div className="flex items-center gap-2 text-[10px] font-normal uppercase tracking-[1.5px] text-[#555]">
            <div className="h-[5px] w-[5px] rounded-full bg-white" /> Secure Workspace
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 pt-[100px] pb-24 md:px-12">
        {/* Profile Header */}
        <header className="mb-12 border-b border-[#1f1f1f] pb-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={userImageUrl}
              alt={userName}
              className="h-20 w-20 border border-[#2e2e2e] object-cover p-1 bg-black"
            />
            <div>
              <div className="mb-2 flex items-center gap-3">
                <div className="h-px w-6 bg-white" />
                <span className="text-[9px] uppercase tracking-[3px] text-[#555]">Institutional Workspace</span>
              </div>
              <h1 className="font-serif text-[42px] font-normal leading-none tracking-tight text-white md:text-[52px]">
                {userName || "User Profile"}
              </h1>
              <p className="mt-2.5 text-xs text-[#555] font-mono">
                ID: <span className="text-[#888]">{userId}</span> · Email: <span className="text-[#888]">{userEmail}</span>
              </p>
            </div>
            <div className="ml-auto flex flex-col items-start gap-1 border-t border-[#1f1f1f] pt-4 md:border-t-0 md:pt-0 md:text-right">
              <span className="text-[9px] uppercase tracking-[2px] text-[#555]">Account Tier</span>
              <span className="font-serif text-2xl font-normal text-white">CronOS Enterprise</span>
              <span className="mt-1 inline-block border border-white/20 bg-white/[0.02] px-2 py-0.5 text-[8px] uppercase tracking-[1.5px] text-[#bbb]">Active Member</span>
            </div>
          </div>
        </header>

        {/* Tab Controls */}
        <div className="mb-8 flex border-b border-[#1f1f1f] overflow-x-auto whitespace-nowrap">
          {[
            { id: "settings", label: "Account Configuration" },
            { id: "subscription", label: "Usage & Subscription" },
            { id: "developer", label: "API Credentials" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`border-r border-[#1f1f1f] px-6 py-4 text-[10px] font-normal uppercase tracking-[2px] transition-colors ${
                activeTab === tab.id
                  ? "border-t border-t-white bg-[#0e0e0e] text-white"
                  : "text-[#555] hover:text-white hover:bg-white/[0.01]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Left Column (Primary View) */}
          <div className="min-w-0">
            {activeTab === "settings" && (
              <div className="border border-[#1f1f1f] bg-[#070707] p-1 sm:p-4">
                <UserProfile
                  appearance={{
                    elements: {
                      card: "bg-[#070707] border-0 shadow-none w-full max-w-full p-0 m-0",
                      navbar: "hidden", // Hide navigation inside user profile for clean dashboard integration
                      pageScrollBox: "p-2 sm:p-6 w-full max-w-full bg-transparent",
                      headerTitle: "text-white font-serif text-2xl tracking-tight",
                      headerSubtitle: "text-[#555] text-xs",
                      profileSectionTitle: "text-white font-semibold border-b border-[#1f1f1f] pb-2 text-[12px] uppercase tracking-wider mt-8",
                      profileSectionSubtitle: "text-[#555] text-xs",
                      userPreviewTitle: "text-white font-medium",
                      userPreviewSubtitle: "text-[#666] text-xs",
                      breadcrumbs: "hidden",
                      accordionTriggerButton: "text-white hover:bg-white/[0.02]",
                      formButtonPrimary: "bg-white text-black hover:bg-[#eee] transition-colors font-medium rounded-none py-2.5 px-5 uppercase text-[9px] tracking-wider",
                      formButtonReset: "text-[#666] hover:text-white hover:bg-white/[0.02] rounded-none py-2.5 px-5 transition-colors uppercase text-[9px] tracking-wider",
                      formFieldLabel: "text-[#666] text-[9px] uppercase tracking-wider font-semibold",
                      formFieldInput: "bg-black border border-[#2e2e2e] focus:border-white focus:ring-0 text-white rounded-none py-2.5 px-4 font-mono text-sm transition-colors",
                      formFieldInputShowHideButton: "text-[#555] hover:text-white",
                      badge: "bg-white/[0.05] border border-[#1f1f1f] text-[#bbb] rounded-none px-2.5 py-0.5 text-[9px]",
                      dividerLine: "bg-[#1f1f1f]",
                      dividerText: "text-[#555] text-[9px] uppercase tracking-widest",
                      scrollBox: "bg-transparent",
                      rootBox: "bg-transparent w-full max-w-full",
                      navbarMobileMenuIconButton: "text-white",
                      navbarMobileMenuRow: "bg-[#070707]",
                    },
                  }}
                />
              </div>
            )}

            {activeTab === "subscription" && (
              <div className="border border-[#1f1f1f] bg-[#070707] p-8 animate-in fade-in duration-500">
                <h2 className="font-serif text-2xl text-white mb-6">Subscription & Usage Analytics</h2>
                
                <div className="grid gap-6 md:grid-cols-3 mb-8">
                  <div className="border border-[#1f1f1f] bg-black p-5">
                    <div className="text-[9px] uppercase tracking-[2px] text-[#555] mb-2">Memos Generated</div>
                    <div className="font-serif text-3xl text-white">42 / 100</div>
                    <div className="text-[10px] text-[#444] mt-1">Resets in 12 days</div>
                  </div>
                  <div className="border border-[#1f1f1f] bg-black p-5">
                    <div className="text-[9px] uppercase tracking-[2px] text-[#555] mb-2">API Requests</div>
                    <div className="font-serif text-3xl text-white">1,248</div>
                    <div className="text-[10px] text-[#444] mt-1">Unlimited sandbox</div>
                  </div>
                  <div className="border border-[#1f1f1f] bg-black p-5">
                    <div className="text-[9px] uppercase tracking-[2px] text-[#555] mb-2">Billing Period</div>
                    <div className="font-serif text-3xl text-white">Monthly</div>
                    <div className="text-[10px] text-[#444] mt-1">Renews June 15, 2026</div>
                  </div>
                </div>

                <div className="border border-[#1f1f1f] bg-black px-6 py-5 mb-8">
                  <h3 className="text-white text-xs font-semibold uppercase tracking-wider mb-2">Subscription Tier: Enterprise</h3>
                  <p className="text-xs text-[#666] leading-relaxed mb-4">
                    Your institutional workspace is registered under a Tier-1 Growth Equity license. You have access to concurrent multi-agent executions, supabased data indexing, and private vector memories.
                  </p>
                  <button className="border border-[#2e2e2e] hover:border-white hover:text-white px-5 py-2.5 text-[9px] font-normal uppercase tracking-[2px] text-[#888] transition-colors">
                    Manage Billing Portal
                  </button>
                </div>
              </div>
            )}

            {activeTab === "developer" && (
              <div className="border border-[#1f1f1f] bg-[#070707] p-8 animate-in fade-in duration-500">
                <h2 className="font-serif text-2xl text-white mb-6">Developer API Credentials</h2>
                
                <div className="border border-[#1f1f1f] bg-black p-6 mb-8">
                  <div className="mb-4 text-[9px] uppercase tracking-[2px] text-[#555]">Sandbox Access Key</div>
                  <div className="flex items-center gap-4 bg-[#0a0a0a] border border-[#1f1f1f] p-3 font-mono text-xs">
                    <span className="text-[#888] select-all flex-1 truncate">cr_live_51OzhF1HkY7zWqL0p9kR2</span>
                    <button
                      onClick={handleCopyApiKey}
                      className="border border-[#2e2e2e] hover:border-white px-3 py-1.5 text-[9px] font-normal uppercase tracking-[1.5px] text-[#888] hover:text-white transition-colors"
                    >
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="text-[10px] text-[#444] mt-2">
                    Never share your API keys in public repositories or client-side code.
                  </p>
                </div>

                <div>
                  <h3 className="text-white text-xs font-semibold uppercase tracking-wider mb-4">Integration Guide</h3>
                  <div className="overflow-hidden border border-[#1f1f1f] bg-[#111]">
                    <div className="flex items-center gap-2 border-b border-[#1f1f1f] bg-[#1a1a1a] px-4 py-[8px]">
                      <div className="h-2 w-2 rounded-full bg-[#3d3d3d]" />
                      <div className="h-2 w-2 rounded-full bg-[#3d3d3d]" />
                      <div className="h-2 w-2 rounded-full bg-[#3d3d3d]" />
                      <span className="ml-auto font-mono text-[9px] text-[#555]">cURL command</span>
                    </div>
                    <div className="p-4 font-mono text-xs leading-6 text-[#888] overflow-x-auto whitespace-nowrap">
                      <div><span className="text-[#555]">$ </span>curl -H <span className="text-white">&quot;Authorization: Bearer cr_live_...&quot;</span> \</div>
                      <div>  -X POST https://api.cronos-flow.onrender.com/v1/analyze \</div>
                      <div>  -d <span className="text-white">&apos;{`{"symbol": "NVDA"}`}&apos;</span></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column (Sidebar Summary Card) */}
          <div>
            <div className="border border-[#1f1f1f] bg-[#070707] p-6 sticky top-[90px]">
              <h3 className="font-serif text-lg text-white mb-4">Security Overview</h3>
              <div className="space-y-4">
                <div className="border-b border-[#1f1f1f] pb-3">
                  <div className="text-[8px] uppercase tracking-[1.5px] text-[#555] mb-1">Active Sessions</div>
                  <div className="text-xs text-white flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span>This browser · Chrome (Windows)</span>
                  </div>
                </div>
                <div className="border-b border-[#1f1f1f] pb-3">
                  <div className="text-[8px] uppercase tracking-[1.5px] text-[#555] mb-1">2FA Status</div>
                  <div className="text-xs text-[#888]">
                    Multi-factor authentication is configured via Clerk workspace credentials.
                  </div>
                </div>
                <div className="pb-1">
                  <div className="text-[8px] uppercase tracking-[1.5px] text-[#555] mb-1">System Health</div>
                  <div className="text-xs text-white">All channels nominal (100% SLA)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
