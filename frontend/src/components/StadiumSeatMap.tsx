import { Minus, Plus, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatPrice } from '../utils/eventVisuals';

export interface StadiumSection {
  id: string;
  label: string;
  shortCode: string;
  rInner: number;
  rOuter: number;
  startAngle: number;
  endAngle: number;
  capacity: number;
}

const STADIUM_SECTIONS: StadiumSection[] = [
  {
    id: 'vip-pit',
    label: 'VIP Pit',
    shortCode: 'VIP',
    rInner: 84,
    rOuter: 130,
    startAngle: -150,
    endAngle: -30,
    capacity: 12,
  },
  {
    id: 'lower-left',
    label: 'Lower Left',
    shortCode: 'LL',
    rInner: 142,
    rOuter: 202,
    startAngle: -168,
    endAngle: -124,
    capacity: 16,
  },
  {
    id: 'lower-center',
    label: 'Lower Center',
    shortCode: 'LC',
    rInner: 142,
    rOuter: 202,
    startAngle: -120,
    endAngle: -60,
    capacity: 18,
  },
  {
    id: 'lower-right',
    label: 'Lower Right',
    shortCode: 'LR',
    rInner: 142,
    rOuter: 202,
    startAngle: -56,
    endAngle: -12,
    capacity: 16,
  },
  {
    id: 'upper-left',
    label: 'Upper Left',
    shortCode: 'UL',
    rInner: 214,
    rOuter: 274,
    startAngle: -174,
    endAngle: -125,
    capacity: 18,
  },
  {
    id: 'upper-center',
    label: 'Upper Center',
    shortCode: 'UC',
    rInner: 214,
    rOuter: 274,
    startAngle: -121,
    endAngle: -59,
    capacity: 20,
  },
  {
    id: 'upper-right',
    label: 'Upper Right',
    shortCode: 'UR',
    rInner: 214,
    rOuter: 274,
    startAngle: -55,
    endAngle: -6,
    capacity: 18,
  },
];

const CX = 300;
const CY = 320;

const polarToCartesian = (
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
) => {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
};

const describeArcSector = (
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngle: number,
  endAngle: number
): string => {
  const outerStart = polarToCartesian(cx, cy, rOuter, startAngle);
  const outerEnd = polarToCartesian(cx, cy, rOuter, endAngle);
  const innerEnd = polarToCartesian(cx, cy, rInner, endAngle);
  const innerStart = polarToCartesian(cx, cy, rInner, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
};

const buildSeatListForSection = (section: StadiumSection): string[] => {
  const seats: string[] = [];
  const cols = 6;
  const rows = Math.ceil(section.capacity / cols);
  for (let r = 0; r < rows; r++) {
    const rowLetter = String.fromCharCode(65 + r);
    for (let c = 1; c <= cols && seats.length < section.capacity; c++) {
      seats.push(`${section.shortCode}-${rowLetter}${c}`);
    }
  }
  return seats;
};

const ALL_STADIUM_SEATS = STADIUM_SECTIONS.flatMap(buildSeatListForSection);

interface StadiumSeatMapProps {
  ticketPrice: number;
  seatsAvailable: number;
  isPast: boolean;
  tickets: number;
  selectedSeats: string[];
  onTicketsAndSeatsChange: (tickets: number, seats: string[]) => void;
  onContinue: () => void;
}

export function StadiumSeatMap({
  ticketPrice,
  seatsAvailable,
  isPast,
  tickets,
  selectedSeats,
  onTicketsAndSeatsChange,
  onContinue,
}: StadiumSeatMapProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>('vip-pit');

  const activeSection = useMemo(
    () =>
      STADIUM_SECTIONS.find((s) => s.id === activeSectionId) ??
      STADIUM_SECTIONS[0],
    [activeSectionId]
  );

  const sectionSeats = useMemo(
    () => buildSeatListForSection(activeSection),
    [activeSection]
  );

  // Determine how many seats in the current section are clickable based on event inventory
  const availableCountInSection = Math.min(sectionSeats.length, seatsAvailable);
  const soldOut = seatsAvailable === 0;
  const isDisabled = soldOut || isPast;

  const syncQuantityToSeats = (nextQuantity: number) => {
    if (isDisabled) return;
    const clamped = Math.max(0, Math.min(nextQuantity, seatsAvailable));
    if (clamped === 0) {
      onTicketsAndSeatsChange(0, []);
      return;
    }

    // Preserve currently chosen seats first, then top up from active section & stadium pool
    const pool = Array.from(new Set([...sectionSeats, ...ALL_STADIUM_SEATS]));
    const nextSeats = [...selectedSeats];

    if (nextSeats.length > clamped) {
      nextSeats.length = clamped;
    } else {
      for (const seat of pool) {
        if (nextSeats.length >= clamped) break;
        if (!nextSeats.includes(seat)) {
          nextSeats.push(seat);
        }
      }
    }

    onTicketsAndSeatsChange(clamped, nextSeats);
  };

  const handleToggleSeat = (seatId: string, isSeatAvailable: boolean) => {
    if (isDisabled || !isSeatAvailable) return;

    if (selectedSeats.includes(seatId)) {
      const nextSeats = selectedSeats.filter((s) => s !== seatId);
      onTicketsAndSeatsChange(nextSeats.length, nextSeats);
      return;
    }

    if (selectedSeats.length >= seatsAvailable) {
      // Replace the oldest selected seat so quantity stays within seatsAvailable
      const nextSeats = [...selectedSeats.slice(1), seatId];
      onTicketsAndSeatsChange(nextSeats.length, nextSeats);
      return;
    }

    const nextSeats = [...selectedSeats, seatId];
    onTicketsAndSeatsChange(nextSeats.length, nextSeats);
  };

  const totalCost = Math.max(0, tickets) * ticketPrice;
  const canContinue = !isDisabled && tickets >= 1 && tickets <= seatsAvailable;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Curved Stadium SVG + Section Seat Picker */}
      <div className="lg:col-span-7 ticket-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="eyebrow-label">Interactive Arena Map</span>
            <h2 className="mt-1 font-display text-lg font-bold text-white">
              Tap a Zone &amp; Pick Your Seats
            </h2>
          </div>

          {/* Map Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF4D3D] shadow-glow" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#272732]" />
              Taken
            </span>
          </div>
        </div>

        {/* Curved Amphitheatre SVG (Reference Image 2 geometry in dark obsidian/coral theme) */}
        <div className="rounded-2xl bg-[#0A0A0D] border border-[#23232D] p-3 sm:p-4">
          <svg
            viewBox="0 0 600 350"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Interactive stadium seating map"
          >
            <defs>
              <linearGradient id="stageGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#8A2387" />
                <stop offset="50%" stopColor="#E94057" />
                <stop offset="100%" stopColor="#FF4D3D" />
              </linearGradient>
              <linearGradient
                id="selectedSector"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#E94057" />
                <stop offset="100%" stopColor="#FF4D3D" />
              </linearGradient>
            </defs>

            {STADIUM_SECTIONS.map((section) => {
              const path = describeArcSector(
                CX,
                CY,
                section.rInner,
                section.rOuter,
                section.startAngle,
                section.endAngle
              );
              const midAngle = (section.startAngle + section.endAngle) / 2;
              const midRadius = (section.rInner + section.rOuter) / 2;
              const labelPos = polarToCartesian(CX, CY, midRadius, midAngle);

              const sectionSelectedCount = selectedSeats.filter((seat) =>
                seat.startsWith(`${section.shortCode}-`)
              ).length;
              const isActive = section.id === activeSectionId;

              let fill = '#27264A';
              let stroke = '#4F46E5';
              if (isDisabled) {
                fill = '#181820';
                stroke = '#272732';
              } else if (sectionSelectedCount > 0) {
                fill = 'url(#selectedSector)';
                stroke = '#FF8A7A';
              } else if (isActive) {
                fill = '#3B2558';
                stroke = '#FF4D3D';
              }

              return (
                <g
                  key={section.id}
                  onClick={() => setActiveSectionId(section.id)}
                  className={isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'}
                >
                  <path
                    d={path}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isActive ? 2.2 : 1.2}
                    className="transition-all duration-200 hover:opacity-90"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y - 4}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#FFFFFF"
                    fontSize="10"
                    fontWeight="700"
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {section.shortCode}
                  </text>
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 9}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={sectionSelectedCount > 0 ? '#FFFFFF' : '#CBD5E1'}
                    fontSize="9"
                    fontWeight="600"
                  >
                    {formatPrice(ticketPrice)}
                  </text>
                </g>
              );
            })}

            {/* Glowing Curved Stage */}
            <path
              d={describeArcSector(CX, CY, 16, 68, -162, -18)}
              fill="#141419"
              stroke="url(#stageGlow)"
              strokeWidth="2.5"
            />
            <text
              x={CX}
              y={CY - 30}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              letterSpacing="4"
              style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
            >
              STAGE
            </text>
          </svg>
        </div>

        {/* Clickable Seat Nodes for Active Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">
              Zone: <span className="text-[#FF4D3D]">{activeSection.label}</span>
            </span>
            <span className="text-zinc-400">
              {soldOut
                ? 'No seats available'
                : `${availableCountInSection} seats open in view`}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {sectionSeats.map((seatId, index) => {
              const isSeatAvailable = !isDisabled && index < availableCountInSection;
              const isSelected = selectedSeats.includes(seatId);

              return (
                <button
                  key={seatId}
                  type="button"
                  disabled={!isSeatAvailable}
                  onClick={() => handleToggleSeat(seatId, isSeatAvailable)}
                  aria-pressed={isSelected}
                  className={`py-2 px-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                    !isSeatAvailable
                      ? 'bg-[#181820] text-zinc-600 border border-[#23232D] cursor-not-allowed'
                      : isSelected
                        ? 'gradient-accent text-white shadow-glow border border-[#FF8A7A]'
                        : 'bg-[#0A0A0D] text-zinc-300 border border-[#2E2E42] hover:border-[#FF4D3D] hover:text-white'
                  }`}
                >
                  {seatId.split('-')[1]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Synchronized Ticket Quantity & Price Summary */}
      <div className="lg:col-span-5 ticket-card overflow-hidden">
        <div className="p-6 space-y-5">
          <div>
            <span className="eyebrow-label">Ticket Quantity</span>
            <h3 className="mt-1 font-display text-xl font-bold text-white">
              Reserve Your Seats
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              Syncs live with your selected seats on the stadium map.
            </p>
          </div>

          {/* Synchronized Stepper + Numeric Input */}
          <div className="rounded-2xl bg-[#0A0A0D] border border-[#23232D] p-4 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={isDisabled || tickets <= 1}
              onClick={() => syncQuantityToSeats(tickets - 1)}
              aria-label="Decrease ticket count"
              className="w-10 h-10 rounded-xl bg-[#141419] border border-[#23232D] flex items-center justify-center text-white hover:border-[#FF4D3D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="text-center">
              <input
                type="number"
                aria-label="Number of tickets"
                min={1}
                max={Math.max(1, seatsAvailable)}
                disabled={isDisabled}
                value={tickets === 0 ? '' : tickets}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') {
                    syncQuantityToSeats(0);
                    return;
                  }
                  const parsed = parseInt(raw, 10);
                  if (!Number.isNaN(parsed)) {
                    syncQuantityToSeats(parsed);
                  }
                }}
                className="w-20 text-center bg-transparent font-display text-3xl font-extrabold text-white focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <p className="text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                Max {seatsAvailable} available
              </p>
            </div>

            <button
              type="button"
              disabled={isDisabled || tickets >= seatsAvailable}
              onClick={() => syncQuantityToSeats(tickets + 1)}
              aria-label="Increase ticket count"
              className="w-10 h-10 rounded-xl bg-[#141419] border border-[#23232D] flex items-center justify-center text-white hover:border-[#FF4D3D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Selected Seats Chips */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Selected Seats ({selectedSeats.length})
            </p>
            {selectedSeats.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {selectedSeats.map((seat) => (
                  <span
                    key={seat}
                    className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-[#FF4D3D]/15 text-[#FF8A7A] border border-[#FF4D3D]/35"
                  >
                    {seat}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">
                Select seats on the map or enter ticket quantity above.
              </p>
            )}
          </div>
        </div>

        {/* Perforation */}
        <div className="ticket-perforation" />

        {/* Price Breakdown & Continue */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-sm text-zinc-300">
            <span>
              {tickets} &times; {formatPrice(ticketPrice)}
            </span>
            <span className="font-mono font-semibold text-white">
              {formatPrice(totalCost)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#23232D]">
            <span className="text-xs uppercase tracking-[0.14em] text-zinc-400">
              Total Due
            </span>
            <span className="font-display text-2xl font-extrabold text-white">
              {formatPrice(totalCost)}
            </span>
          </div>

          <button
            type="button"
            disabled={!canContinue}
            onClick={onContinue}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full gradient-accent px-6 py-3.5 text-xs font-bold uppercase tracking-[0.14em] text-white shadow-glow hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all"
          >
            <Sparkles className="w-4 h-4" />
            {isPast
              ? 'Event Started'
              : soldOut
                ? 'Sold Out'
                : 'Continue to Review'}
          </button>
        </div>
      </div>
    </div>
  );
}
