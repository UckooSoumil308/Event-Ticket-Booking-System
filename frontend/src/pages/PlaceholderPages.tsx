import { Calendar, ShieldCheck, Ticket } from 'lucide-react';

interface PlaceholderCardProps {
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  icon: typeof Calendar;
}

function PlaceholderCard({
  eyebrow,
  title,
  highlight,
  description,
  icon: Icon,
}: PlaceholderCardProps) {
  return (
    <section className="ticket-card p-8 sm:p-10 max-w-3xl mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="eyebrow-label">{eyebrow}</span>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold">
            {title} <span className="text-[#FF4D3D]">{highlight}</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-zinc-400 max-w-xl">
            {description}
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl gradient-accent flex items-center justify-center shrink-0 shadow-glow">
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </section>
  );
}

export function EventsDashboardPlaceholder() {
  return (
    <PlaceholderCard
      eyebrow="Upcoming Events"
      title="Get Ready for"
      highlight="the Next Show"
      description="Events discovery, search filters, and interactive seat selection will be wired here in Phase 7."
      icon={Calendar}
    />
  );
}

export function MyBookingsPlaceholder() {
  return (
    <PlaceholderCard
      eyebrow="Digital Passes"
      title="Your Booked"
      highlight="Tickets"
      description="Your upcoming passes, booking receipts, and cancellation controls will live here in Phase 7."
      icon={Ticket}
    />
  );
}

export function AdminStudioPlaceholder() {
  return (
    <PlaceholderCard
      eyebrow="Organizer Console"
      title="Admin"
      highlight="Event Studio"
      description="Create events, manage inventory, and add seats dynamically here in Phase 7."
      icon={ShieldCheck}
    />
  );
}
