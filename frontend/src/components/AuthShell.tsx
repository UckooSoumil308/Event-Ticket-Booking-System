import { Sparkles, Ticket } from 'lucide-react';
import type { ReactNode } from 'react';

interface AuthShellProps {
  eyebrow: string;
  cardTitle: string;
  cardSubtitle: string;
  children: ReactNode;
}

export function AuthShell({
  eyebrow,
  cardTitle,
  cardSubtitle,
  children,
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen bg-[#0A0A0D] text-white overflow-hidden flex flex-col justify-center">
      {/* Atmospheric Concert Stage Spotlight Glows (Reference Image 1) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full opacity-35 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, #8A2387 0%, #E94057 45%, transparent 75%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-44 -right-24 w-[500px] h-[500px] rounded-full opacity-30 blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, #FF4D3D 0%, #E94057 40%, transparent 75%)',
        }}
      />

      {/* Top minimal brand bar */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 pt-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl gradient-accent flex items-center justify-center shadow-glow">
            <Ticket className="w-4 h-4 text-white" />
          </span>
          <span className="font-display font-extrabold tracking-[0.18em] text-base">
            QUICKETS
          </span>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-zinc-400">
          <Sparkles className="w-3.5 h-3.5 text-[#FF4D3D]" />
          Live Concert &amp; Arena Pass
        </span>
      </div>

      {/* Main Split Hero + Ticket-Stub Form */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 space-y-6">
          <span className="eyebrow-label">Eternal Beats &amp; Stages</span>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.06] tracking-tight">
            The True Magic of{' '}
            <span className="text-[#FF4D3D]">Live Events</span>
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-lg leading-relaxed">
            Discover upcoming concerts, conferences, sports finals, and theatre
            nights — reserve guaranteed seats in seconds with instant digital
            ticket passes.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
            <div className="rounded-xl bg-[#141419]/90 border border-[#23232D] p-3.5">
              <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Seat Lock
              </p>
              <p className="mt-1 font-display font-bold text-sm text-white">
                Atomic Safe
              </p>
            </div>
            <div className="rounded-xl bg-[#141419]/90 border border-[#23232D] p-3.5">
              <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Passes
              </p>
              <p className="mt-1 font-display font-bold text-sm text-white">
                Instant Issue
              </p>
            </div>
            <div className="rounded-xl bg-[#141419]/90 border border-[#23232D] p-3.5">
              <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Cancel
              </p>
              <p className="mt-1 font-display font-bold text-sm text-white">
                Pre-Show Flex
              </p>
            </div>
          </div>
        </div>

        {/* Right Ticket-Stub Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:ml-auto">
          <div className="ticket-card overflow-hidden">
            {/* Ticket Header */}
            <div className="px-7 pt-7 pb-5">
              <span className="eyebrow-label">{eyebrow}</span>
              <h2 className="mt-2 font-display text-2xl font-bold text-white">
                {cardTitle}
              </h2>
              <p className="mt-1 text-sm text-zinc-400">{cardSubtitle}</p>
            </div>

            {/* Perforated Stub Divider */}
            <div className="ticket-perforation" />

            {/* Ticket Body */}
            <div className="px-7 pt-6 pb-7">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
