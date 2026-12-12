import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import { useState } from 'react';

interface FaqItem {
  number: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: ReadonlyArray<FaqItem> = [
  {
    number: '01',
    question: 'How do I receive my e-tickets and QR passes?',
    answer:
      'Immediately after confirming your booking, your digital E-Ticket with a unique scannable QR code is issued on screen and stored in My Bookings. You can download a high-resolution PNG pass anytime.',
  },
  {
    number: '02',
    question: 'What is the cancellation and seat refund policy?',
    answer:
      'Confirmed bookings can be cancelled anytime before the event start time from My Bookings. Once cancelled, your reserved seats are instantly released back to event availability.',
  },
  {
    number: '03',
    question: 'Are seat counts updated in real time?',
    answer:
      'Yes. Every ticket reservation and cancellation uses atomic database updates so seat counts stay accurate under concurrent demand and prevent overbooking.',
  },
  {
    number: '04',
    question: 'Can I add booked events to my calendar?',
    answer:
      'Yes — every confirmed pass includes a one-click Add to Calendar (.ics) export compatible with Google Calendar, Apple Calendar, and Outlook.',
  },
  {
    number: '05',
    question: 'How do organizers manage events and live schedules?',
    answer:
      'Authorized admins can create, edit, and remove shows, boost seat inventory atomically, or sync upcoming real-world events directly from the Admin Studio.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number>(1);

  const apiDocsUrl = `${
    (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(
      /\/api\/?$/,
      ''
    )
  }/api-docs`;

  return (
    <section
      aria-label="Frequently Asked Questions"
      className="pt-6 pb-4 max-w-3xl mx-auto space-y-8"
    >
      <div className="text-center space-y-2.5">
        <span className="eyebrow-label justify-center">FAQ</span>
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold">
          Plan Your Night <span className="text-[#FF4D3D]">with Confidence</span>
        </h2>
      </div>

      <div className="divide-y divide-[#23232D] border-y border-[#23232D]">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.number} className="py-4">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-4 text-left py-1 group"
              >
                <div className="flex items-center gap-4 sm:gap-6">
                  <span className="font-mono text-xs text-zinc-500">
                    {item.number}
                  </span>
                  <span
                    className={`font-display text-sm sm:text-base font-bold transition-colors ${
                      isOpen
                        ? 'text-[#FF4D3D]'
                        : 'text-white group-hover:text-zinc-200'
                    }`}
                  >
                    {item.question}
                  </span>
                </div>

                <span className="w-7 h-7 rounded-full bg-[#141419] border border-[#23232D] flex items-center justify-center shrink-0 text-zinc-400 group-hover:text-white transition-colors">
                  {isOpen ? (
                    <Minus className="w-3.5 h-3.5 text-[#FF4D3D]" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>

              {isOpen && (
                <p className="mt-2.5 pl-9 sm:pl-11 pr-8 text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {item.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Reference Image 1 Bottom Gradient Banner */}
      <div className="rounded-2xl gradient-accent p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-glow-magenta">
        <div>
          <h3 className="font-display text-lg font-extrabold text-white">
            Still Have Questions?
          </h3>
          <p className="text-xs sm:text-sm text-white/85 mt-0.5">
            Explore our interactive API docs or jump back up to browse tonight&apos;s
            lineup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={apiDocsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0A0A0D] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.12em] hover:bg-zinc-100 transition-colors"
          >
            API Docs
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center rounded-full bg-black/25 hover:bg-black/40 border border-white/25 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
          >
            Back to Top
          </button>
        </div>
      </div>
    </section>
  );
}
