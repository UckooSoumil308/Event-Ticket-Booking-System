import {
  Box,
  Compass,
  Drama,
  Eye,
  Layers,
  Mic2,
  Minus,
  Music2,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { formatPrice } from '../utils/eventVisuals';

export type VenueLayoutType = 'concert' | 'sports' | 'theatre' | 'conference';

export interface StadiumSection {
  id: string;
  label: string;
  shortCode: string;
  tier: string;
  sightline: string;
  distanceLabel: string;
  rInner: number;
  rOuter: number;
  startAngle: number;
  endAngle: number;
  capacity: number;
}

interface VenueTheme {
  type: VenueLayoutType;
  label: string;
  icon: LucideIcon;
  primaryColor: string;
  secondaryColor: string;
  glowRgba: string;
  beamLeftRgba: string;
  beamRightRgba: string;
  seatIdleFill: string;
  seatIdleStroke: string;
  sections: StadiumSection[];
}

type CameraMode = '3d' | 'pov' | 'top';

const CX = 300;
const CY = 322;
const SPORTS_CX = 300;
const SPORTS_CY = 182;

const VENUE_THEMES: Record<VenueLayoutType, VenueTheme> = {
  concert: {
    type: 'concert',
    label: 'Concert Arena',
    icon: Music2,
    primaryColor: '#FF4D3D',
    secondaryColor: '#8A2387',
    glowRgba: 'rgba(255,77,61,0.42)',
    beamLeftRgba: 'rgba(255,77,61,0.45)',
    beamRightRgba: 'rgba(138,35,135,0.52)',
    seatIdleFill: '#20203A',
    seatIdleStroke: '#4338CA',
    sections: [
      {
        id: 'vip-pit',
        label: 'VIP Pit',
        shortCode: 'VIP',
        tier: 'Floor Pit',
        sightline: 'Front-Row Stage Immersion',
        distanceLabel: '10m from stage',
        rInner: 86,
        rOuter: 132,
        startAngle: -150,
        endAngle: -30,
        capacity: 12,
      },
      {
        id: 'lower-left',
        label: 'Lower Left',
        shortCode: 'LL',
        tier: 'Lower Bowl',
        sightline: 'Angled Stage & Acoustic Sweet Spot',
        distanceLabel: '24m from stage',
        rInner: 144,
        rOuter: 204,
        startAngle: -168,
        endAngle: -124,
        capacity: 16,
      },
      {
        id: 'lower-center',
        label: 'Lower Center',
        shortCode: 'LC',
        tier: 'Lower Bowl',
        sightline: 'Direct Centerline Soundboard View',
        distanceLabel: '22m from stage',
        rInner: 144,
        rOuter: 204,
        startAngle: -120,
        endAngle: -60,
        capacity: 18,
      },
      {
        id: 'lower-right',
        label: 'Lower Right',
        shortCode: 'LR',
        tier: 'Lower Bowl',
        sightline: 'Angled Stage & Light Show View',
        distanceLabel: '24m from stage',
        rInner: 144,
        rOuter: 204,
        startAngle: -56,
        endAngle: -12,
        capacity: 16,
      },
      {
        id: 'upper-left',
        label: 'Upper Left',
        shortCode: 'UL',
        tier: 'Upper Deck',
        sightline: 'Elevated Panoramic Left',
        distanceLabel: '42m from stage',
        rInner: 216,
        rOuter: 274,
        startAngle: -174,
        endAngle: -125,
        capacity: 18,
      },
      {
        id: 'upper-center',
        label: 'Upper Center',
        shortCode: 'UC',
        tier: 'Upper Deck',
        sightline: 'Full Arena Horizon Center',
        distanceLabel: '40m from stage',
        rInner: 216,
        rOuter: 274,
        startAngle: -121,
        endAngle: -59,
        capacity: 20,
      },
      {
        id: 'upper-right',
        label: 'Upper Right',
        shortCode: 'UR',
        tier: 'Upper Deck',
        sightline: 'Elevated Panoramic Right',
        distanceLabel: '42m from stage',
        rInner: 216,
        rOuter: 274,
        startAngle: -55,
        endAngle: -6,
        capacity: 18,
      },
    ],
  },
  sports: {
    type: 'sports',
    label: 'Sports Stadium',
    icon: Trophy,
    primaryColor: '#10B981',
    secondaryColor: '#0EA5E9',
    glowRgba: 'rgba(16,185,129,0.36)',
    beamLeftRgba: 'rgba(226,232,240,0.32)',
    beamRightRgba: 'rgba(14,165,233,0.35)',
    seatIdleFill: '#132A2E',
    seatIdleStroke: '#0EA5E9',
    sections: [
      {
        id: 'dugout-vip',
        label: 'Dugout Sideline',
        shortCode: 'DUG',
        tier: 'Pitchside VIP',
        sightline: 'Touchline & Player Tunnel Access',
        distanceLabel: '5m from pitch',
        rInner: 96,
        rOuter: 136,
        startAngle: 35,
        endAngle: 145,
        capacity: 12,
      },
      {
        id: 'north-stand',
        label: 'North Stand',
        shortCode: 'NTH',
        tier: 'Lower Ring',
        sightline: 'Centerline Tactical Broadcast View',
        distanceLabel: '18m from pitch',
        rInner: 96,
        rOuter: 136,
        startAngle: -145,
        endAngle: -35,
        capacity: 18,
      },
      {
        id: 'east-pavilion',
        label: 'East Goal End',
        shortCode: 'EST',
        tier: 'Lower Ring',
        sightline: 'Behind-the-Goal Electric Atmosphere',
        distanceLabel: '16m from pitch',
        rInner: 96,
        rOuter: 136,
        startAngle: -28,
        endAngle: 28,
        capacity: 14,
      },
      {
        id: 'west-pavilion',
        label: 'West Goal End',
        shortCode: 'WST',
        tier: 'Lower Ring',
        sightline: 'Home Supporters Curve',
        distanceLabel: '16m from pitch',
        rInner: 96,
        rOuter: 136,
        startAngle: 152,
        endAngle: 208,
        capacity: 14,
      },
      {
        id: 'upper-north',
        label: 'Upper North Deck',
        shortCode: 'UND',
        tier: 'Upper Tier',
        sightline: 'Elevated Full-Pitch Panorama',
        distanceLabel: '36m from pitch',
        rInner: 144,
        rOuter: 174,
        startAngle: -155,
        endAngle: -25,
        capacity: 20,
      },
      {
        id: 'upper-south',
        label: 'Upper South Deck',
        shortCode: 'USD',
        tier: 'Upper Tier',
        sightline: 'High Stadium Bowl Panorama',
        distanceLabel: '36m from pitch',
        rInner: 144,
        rOuter: 174,
        startAngle: 25,
        endAngle: 155,
        capacity: 20,
      },
    ],
  },
  theatre: {
    type: 'theatre',
    label: 'Theatre Hall',
    icon: Drama,
    primaryColor: '#F59E0B',
    secondaryColor: '#9F1239',
    glowRgba: 'rgba(245,158,11,0.34)',
    beamLeftRgba: 'rgba(245,158,11,0.42)',
    beamRightRgba: 'rgba(225,29,72,0.42)',
    seatIdleFill: '#2C1420',
    seatIdleStroke: '#D97706',
    sections: [
      {
        id: 'orchestra-pit',
        label: 'Orchestra Front',
        shortCode: 'ORC',
        tier: 'Orchestra',
        sightline: 'Front Footlight & Acoustic Clarity',
        distanceLabel: '8m from curtain',
        rInner: 86,
        rOuter: 134,
        startAngle: -148,
        endAngle: -32,
        capacity: 12,
      },
      {
        id: 'royal-box-left',
        label: 'Royal Box Left',
        shortCode: 'RBL',
        tier: 'Grand Tier',
        sightline: 'Private Velvet Balcony Left',
        distanceLabel: '18m from curtain',
        rInner: 146,
        rOuter: 202,
        startAngle: -168,
        endAngle: -128,
        capacity: 12,
      },
      {
        id: 'dress-circle',
        label: 'Dress Circle',
        shortCode: 'DRC',
        tier: 'Grand Tier',
        sightline: 'Centerline Royal Mezzanine',
        distanceLabel: '20m from curtain',
        rInner: 146,
        rOuter: 202,
        startAngle: -122,
        endAngle: -58,
        capacity: 18,
      },
      {
        id: 'royal-box-right',
        label: 'Royal Box Right',
        shortCode: 'RBR',
        tier: 'Grand Tier',
        sightline: 'Private Velvet Balcony Right',
        distanceLabel: '18m from curtain',
        rInner: 146,
        rOuter: 202,
        startAngle: -52,
        endAngle: -12,
        capacity: 12,
      },
      {
        id: 'upper-gallery',
        label: 'Grand Balcony',
        shortCode: 'BAL',
        tier: 'Upper Gallery',
        sightline: 'Sweeping Proscenium Overview',
        distanceLabel: '34m from curtain',
        rInner: 214,
        rOuter: 268,
        startAngle: -155,
        endAngle: -25,
        capacity: 20,
      },
    ],
  },
  conference: {
    type: 'conference',
    label: 'Summit Hall',
    icon: Mic2,
    primaryColor: '#38BDF8',
    secondaryColor: '#7C3AED',
    glowRgba: 'rgba(56,189,248,0.36)',
    beamLeftRgba: 'rgba(56,189,248,0.42)',
    beamRightRgba: 'rgba(124,58,237,0.45)',
    seatIdleFill: '#171C34',
    seatIdleStroke: '#38BDF8',
    sections: [
      {
        id: 'exec-front',
        label: 'Executive Front',
        shortCode: 'EXE',
        tier: 'Keynote Row',
        sightline: 'Direct Speaker & Demo Stage Access',
        distanceLabel: '9m from podium',
        rInner: 86,
        rOuter: 132,
        startAngle: -145,
        endAngle: -35,
        capacity: 12,
      },
      {
        id: 'wing-left',
        label: 'Left Wing',
        shortCode: 'LWG',
        tier: 'Main Floor',
        sightline: 'Side Screen & Q&A Mic Row',
        distanceLabel: '20m from podium',
        rInner: 144,
        rOuter: 202,
        startAngle: -162,
        endAngle: -120,
        capacity: 16,
      },
      {
        id: 'main-auditorium',
        label: 'Main Auditorium',
        shortCode: 'AUD',
        tier: 'Main Floor',
        sightline: 'Centerline Panoramic LED Wall',
        distanceLabel: '21m from podium',
        rInner: 144,
        rOuter: 202,
        startAngle: -116,
        endAngle: -64,
        capacity: 18,
      },
      {
        id: 'wing-right',
        label: 'Right Wing',
        shortCode: 'RWG',
        tier: 'Main Floor',
        sightline: 'Press & Networking Aisle',
        distanceLabel: '20m from podium',
        rInner: 144,
        rOuter: 202,
        startAngle: -60,
        endAngle: -18,
        capacity: 16,
      },
      {
        id: 'summit-balcony',
        label: 'Upper Gallery',
        shortCode: 'GAL',
        tier: 'Upper Tier',
        sightline: 'Full Summit Hall & Lounge View',
        distanceLabel: '35m from podium',
        rInner: 214,
        rOuter: 266,
        startAngle: -152,
        endAngle: -28,
        capacity: 20,
      },
    ],
  },
};

export const resolveVenueLayoutType = (category?: string): VenueLayoutType => {
  const normalized = (category ?? '').trim().toLowerCase();
  if (normalized === 'sports') return 'sports';
  if (normalized === 'theatre' || normalized === 'theater') return 'theatre';
  if (normalized === 'conference') return 'conference';
  return 'concert';
};

export const getDefaultFirstSeatForCategory = (category?: string): string => {
  const layout = resolveVenueLayoutType(category);
  const firstSection = VENUE_THEMES[layout].sections[0];
  return `${firstSection.shortCode}-A1`;
};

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

const CAMERA_PRESETS: Record<
  CameraMode,
  { label: string; rotateX: number; baseScale: number }
> = {
  '3d': { label: '3D Bowl', rotateX: 34, baseScale: 1 },
  pov: { label: 'Stage POV', rotateX: 48, baseScale: 1.07 },
  top: { label: 'Top-Down', rotateX: 0, baseScale: 0.96 },
};

interface StadiumSeatMapProps {
  category?: string;
  ticketPrice: number;
  seatsAvailable: number;
  isPast: boolean;
  tickets: number;
  selectedSeats: string[];
  onTicketsAndSeatsChange: (tickets: number, seats: string[]) => void;
  onContinue: () => void;
}

export function StadiumSeatMap({
  category,
  ticketPrice,
  seatsAvailable,
  isPast,
  tickets,
  selectedSeats,
  onTicketsAndSeatsChange,
  onContinue,
}: StadiumSeatMapProps) {
  const initialLayout = resolveVenueLayoutType(category);
  const [venueLayout, setVenueLayout] = useState<VenueLayoutType>(initialLayout);

  const theme = VENUE_THEMES[venueLayout];
  const sections = theme.sections;

  const [activeSectionId, setActiveSectionId] = useState<string>(
    sections[0].id
  );
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);

  const [cameraMode, setCameraMode] = useState<CameraMode>('3d');
  const [zoom, setZoom] = useState<number>(1);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({
    rx: 0,
    ry: 0,
  });

  // Sync venue layout if event category changes dynamically
  useEffect(() => {
    const resolved = resolveVenueLayoutType(category);
    setVenueLayout(resolved);
    setActiveSectionId(VENUE_THEMES[resolved].sections[0].id);
  }, [category]);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSectionId) ?? sections[0],
    [sections, activeSectionId]
  );

  const previewSection = useMemo(
    () => sections.find((s) => s.id === hoveredSectionId) ?? activeSection,
    [sections, hoveredSectionId, activeSection]
  );

  const sectionSeats = useMemo(
    () => buildSeatListForSection(activeSection),
    [activeSection]
  );

  const allVenueSeats = useMemo(
    () => sections.flatMap(buildSeatListForSection),
    [sections]
  );

  const seatRows = useMemo(() => {
    const rows: Array<{
      rowLabel: string;
      seats: Array<{ id: string; index: number }>;
    }> = [];
    const cols = 6;
    sectionSeats.forEach((seatId, index) => {
      const rowIndex = Math.floor(index / cols);
      const rowLabel = String.fromCharCode(65 + rowIndex);
      if (!rows[rowIndex]) {
        rows[rowIndex] = { rowLabel, seats: [] };
      }
      rows[rowIndex].seats.push({ id: seatId, index });
    });
    return rows;
  }, [sectionSeats]);

  const availableCountInSection = Math.min(sectionSeats.length, seatsAvailable);
  const soldOut = seatsAvailable === 0;
  const isDisabled = soldOut || isPast;

  const handleLayoutSwitch = (nextLayout: VenueLayoutType) => {
    setVenueLayout(nextLayout);
    const nextSections = VENUE_THEMES[nextLayout].sections;
    const firstSection = nextSections[0];
    setActiveSectionId(firstSection.id);

    // Remap selected seat labels cleanly to the new venue layout while preserving ticket count
    if (!isDisabled && tickets > 0) {
      const pool = nextSections.flatMap(buildSeatListForSection);
      const remapped = pool.slice(0, Math.min(tickets, seatsAvailable));
      onTicketsAndSeatsChange(remapped.length, remapped);
    }
  };

  const syncQuantityToSeats = (nextQuantity: number) => {
    if (isDisabled) return;
    const clamped = Math.max(0, Math.min(nextQuantity, seatsAvailable));
    if (clamped === 0) {
      onTicketsAndSeatsChange(0, []);
      return;
    }

    const pool = Array.from(new Set([...sectionSeats, ...allVenueSeats]));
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
      const nextSeats = [...selectedSeats.slice(1), seatId];
      onTicketsAndSeatsChange(nextSeats.length, nextSeats);
      return;
    }

    const nextSeats = [...selectedSeats, seatId];
    onTicketsAndSeatsChange(nextSeats.length, nextSeats);
  };

  const handleArenaMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (cameraMode === 'top') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 10,
      ry: nx * 14,
    });
  };

  const handleArenaMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const preset = CAMERA_PRESETS[cameraMode];
  const effectiveRotateX = preset.rotateX + tilt.rx;
  const effectiveRotateY = tilt.ry;
  const effectiveScale = preset.baseScale * zoom;

  const totalCost = Math.max(0, tickets) * ticketPrice;
  const canContinue = !isDisabled && tickets >= 1 && tickets <= seatsAvailable;
  const isSports = venueLayout === 'sports';
  const centerX = isSports ? SPORTS_CX : CX;
  const centerY = isSports ? SPORTS_CY : CY;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Dynamic Multi-Event 3D Venue + Curved Interactive Seat Chairs */}
      <div className="lg:col-span-7 ticket-card p-5 sm:p-6 space-y-5 overflow-hidden">
        {/* Header + Dynamic Venue Switcher + Camera Controls */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="eyebrow-label">3D Interactive Venue</span>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                {theme.label} &bull; Pick Your Seats
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['3d', 'pov', 'top'] as const).map((mode) => {
                const active = cameraMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setCameraMode(mode);
                      if (mode === 'top') setTilt({ rx: 0, ry: 0 });
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                      active
                        ? 'gradient-accent text-white shadow-glow'
                        : 'bg-[#0A0A0D] text-zinc-400 border border-[#23232D] hover:text-white'
                    }`}
                  >
                    {mode === '3d' ? (
                      <Box className="w-3 h-3" />
                    ) : mode === 'pov' ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <Compass className="w-3 h-3" />
                    )}
                    {CAMERA_PRESETS[mode].label}
                  </button>
                );
              })}

              <div className="flex items-center gap-1 ml-1 bg-[#0A0A0D] border border-[#23232D] rounded-full p-0.5">
                <button
                  type="button"
                  aria-label="Zoom out arena"
                  onClick={() =>
                    setZoom((z) => Math.max(0.85, +(z - 0.1).toFixed(2)))
                  }
                  className="p-1 text-zinc-400 hover:text-white rounded-full"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom in arena"
                  onClick={() =>
                    setZoom((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))
                  }
                  className="p-1 text-zinc-400 hover:text-white rounded-full"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Reset camera view"
                  onClick={() => {
                    setCameraMode('3d');
                    setZoom(1);
                    setTilt({ rx: 0, ry: 0 });
                  }}
                  className="p-1 text-zinc-400 hover:text-[#FF4D3D] rounded-full"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Dynamic Event Venue Switcher Pills */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Switch 3D venue architecture"
          >
            {(['concert', 'sports', 'theatre', 'conference'] as const).map(
              (layoutKey) => {
                const item = VENUE_THEMES[layoutKey];
                const Icon = item.icon;
                const active = venueLayout === layoutKey;
                return (
                  <button
                    key={layoutKey}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleLayoutSwitch(layoutKey)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all ${
                      active
                        ? 'text-white border shadow-glow'
                        : 'bg-[#0A0A0D] text-zinc-400 border border-[#23232D] hover:text-white'
                    }`}
                    style={
                      active
                        ? {
                            background: `linear-gradient(135deg, ${item.secondaryColor}, ${item.primaryColor})`,
                            borderColor: item.primaryColor,
                          }
                        : undefined
                    }
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* 3D Perspective Stage & Stadium Viewport */}
        <div
          onMouseMove={handleArenaMouseMove}
          onMouseLeave={handleArenaMouseLeave}
          className="relative rounded-2xl bg-[#07070B] border border-[#23232D] p-3 sm:p-5 overflow-hidden"
          style={{ perspective: '1050px' }}
        >
          {/* Perspective Architectural Floor Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
              maskImage:
                'radial-gradient(ellipse at center, black 40%, transparent 80%)',
            }}
          />

          {/* Ambient Venue Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-0 h-44 opacity-60 blur-3xl transition-colors duration-500"
            style={{
              background: `radial-gradient(ellipse at center, ${theme.glowRgba} 0%, transparent 78%)`,
            }}
          />

          {/* Live Camera + Sightline HUD Overlay */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 mb-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#141419]/90 border border-[#23232D] text-zinc-200 backdrop-blur-md">
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ backgroundColor: theme.primaryColor }}
              />
              {previewSection.tier} &bull; {previewSection.label}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#141419]/90 border border-[#23232D] text-zinc-400 backdrop-blur-md">
              {previewSection.sightline} ({previewSection.distanceLabel})
            </span>
          </div>

          {/* Animated Sweeping Spotlights / Floodlights */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden z-0"
          >
            <div
              className="animate-spotlight-left absolute bottom-8 left-1/3 w-24 h-72 blur-2xl"
              style={{
                background: `linear-gradient(to top, ${theme.beamLeftRgba}, transparent)`,
              }}
            />
            <div
              className="animate-spotlight-right absolute bottom-8 right-1/3 w-24 h-72 blur-2xl"
              style={{
                background: `linear-gradient(to top, ${theme.beamRightRgba}, transparent)`,
              }}
            />
          </div>

          {/* 3D Transformed Stadium SVG */}
          <div
            className="relative z-10 transition-transform duration-300 ease-out"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateX(${effectiveRotateX}deg) rotateY(${effectiveRotateY}deg) scale(${effectiveScale})`,
            }}
          >
            <svg
              viewBox="0 0 600 360"
              className="w-full h-auto select-none drop-shadow-[0_24px_30px_rgba(0,0,0,0.85)]"
              role="img"
              aria-label={`Interactive 3D ${theme.label} seating map`}
            >
              <defs>
                <linearGradient id="stageGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={theme.secondaryColor} />
                  <stop offset="100%" stopColor={theme.primaryColor} />
                </linearGradient>
                <linearGradient
                  id="selectedSector"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={theme.secondaryColor} />
                  <stop offset="100%" stopColor={theme.primaryColor} />
                </linearGradient>
                <linearGradient
                  id="activeSector"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={theme.seatIdleStroke} />
                  <stop offset="100%" stopColor={theme.secondaryColor} />
                </linearGradient>
              </defs>

              {/* Outer Arena Rim */}
              {isSports ? (
                <ellipse
                  cx={SPORTS_CX}
                  cy={SPORTS_CY}
                  rx="210"
                  ry="176"
                  fill="none"
                  stroke="#2D2D42"
                  strokeWidth="1.5"
                />
              ) : (
                <path
                  d={describeArcSector(CX, CY, 276, 284, -178, -2)}
                  fill="#181824"
                  stroke="#2D2D42"
                  strokeWidth="1"
                />
              )}

              {/* Interactive Curved Seating Zones */}
              {sections.map((section) => {
                const path = describeArcSector(
                  centerX,
                  centerY,
                  section.rInner,
                  section.rOuter,
                  section.startAngle,
                  section.endAngle
                );
                const midAngle = (section.startAngle + section.endAngle) / 2;
                const midRadius = (section.rInner + section.rOuter) / 2;
                const labelPos = polarToCartesian(
                  centerX,
                  centerY,
                  midRadius,
                  midAngle
                );

                const sectionSelectedCount = selectedSeats.filter((seat) =>
                  seat.startsWith(`${section.shortCode}-`)
                ).length;
                const isActive = section.id === activeSectionId;
                const isHovered = section.id === hoveredSectionId;

                let fill = theme.seatIdleFill;
                let stroke = theme.seatIdleStroke;
                if (isDisabled) {
                  fill = '#16161E';
                  stroke = '#252530';
                } else if (sectionSelectedCount > 0) {
                  fill = 'url(#selectedSector)';
                  stroke = '#FFFFFF';
                } else if (isActive) {
                  fill = 'url(#activeSector)';
                  stroke = theme.primaryColor;
                } else if (isHovered) {
                  fill = '#2B2B4B';
                  stroke = theme.primaryColor;
                }

                const tierLiftY = isActive || isHovered ? -4 : 0;

                return (
                  <g
                    key={section.id}
                    onClick={() => setActiveSectionId(section.id)}
                    onMouseEnter={() => setHoveredSectionId(section.id)}
                    onMouseLeave={() => setHoveredSectionId(null)}
                    transform={`translate(0, ${tierLiftY})`}
                    className={`transition-transform duration-200 ${
                      isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <path
                      d={path}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isActive ? 2.4 : 1.2}
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y - 5}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="800"
                      style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                    >
                      {section.shortCode}
                    </text>
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 8}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={
                        sectionSelectedCount > 0 ? '#FFFFFF' : '#CBD5E1'
                      }
                      fontSize="8.5"
                      fontWeight="600"
                    >
                      {sectionSelectedCount > 0
                        ? `${sectionSelectedCount} picked`
                        : formatPrice(ticketPrice)}
                    </text>
                  </g>
                );
              })}

              {/* Dynamic Venue Centerpiece */}
              {venueLayout === 'sports' && (
                <g>
                  {/* Emerald Stadium Turf Pitch */}
                  <rect
                    x={SPORTS_CX - 70}
                    y={SPORTS_CY - 44}
                    width="140"
                    height="88"
                    rx="10"
                    fill="#064E3B"
                    stroke="#10B981"
                    strokeWidth="2"
                  />
                  {/* Pitch Markings */}
                  <line
                    x1={SPORTS_CX}
                    y1={SPORTS_CY - 44}
                    x2={SPORTS_CX}
                    y2={SPORTS_CY + 44}
                    stroke="#A7F3D0"
                    strokeWidth="1.2"
                    opacity="0.7"
                  />
                  <circle
                    cx={SPORTS_CX}
                    cy={SPORTS_CY}
                    r="16"
                    fill="none"
                    stroke="#A7F3D0"
                    strokeWidth="1.2"
                    opacity="0.7"
                  />
                  <rect
                    x={SPORTS_CX - 70}
                    y={SPORTS_CY - 22}
                    width="18"
                    height="44"
                    fill="none"
                    stroke="#A7F3D0"
                    strokeWidth="1.2"
                    opacity="0.65"
                  />
                  <rect
                    x={SPORTS_CX + 52}
                    y={SPORTS_CY - 22}
                    width="18"
                    height="44"
                    fill="none"
                    stroke="#A7F3D0"
                    strokeWidth="1.2"
                    opacity="0.65"
                  />
                  <text
                    x={SPORTS_CX}
                    y={SPORTS_CY + 3}
                    textAnchor="middle"
                    fill="#ECFDF5"
                    fontSize="10"
                    fontWeight="800"
                    letterSpacing="3"
                  >
                    PITCH
                  </text>
                </g>
              )}

              {venueLayout === 'concert' && (
                <g>
                  {/* Elevated Concert Stage + Catwalk */}
                  <path
                    d={describeArcSector(CX, CY + 4, 14, 72, -162, -18)}
                    fill="#0D0D14"
                    stroke="#2E1A36"
                    strokeWidth="1.5"
                  />
                  <path
                    d={describeArcSector(CX, CY, 16, 68, -162, -18)}
                    fill="#161622"
                    stroke="url(#stageGlow)"
                    strokeWidth="2.8"
                  />
                  <rect
                    x={CX - 11}
                    y={CY - 86}
                    width="22"
                    height="30"
                    rx="6"
                    fill="#1B1626"
                    stroke="#FF4D3D"
                    strokeWidth="1.5"
                  />
                  {[-28, -14, 0, 14, 28].map((offsetX, i) => (
                    <rect
                      key={offsetX}
                      x={CX + offsetX - 2}
                      y={CY - 50 - (i % 2 === 0 ? 6 : 2)}
                      width="4"
                      height={i % 2 === 0 ? 12 : 8}
                      rx="2"
                      fill="#FF4D3D"
                      opacity="0.85"
                    />
                  ))}
                  <text
                    x={CX}
                    y={CY - 22}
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
                </g>
              )}

              {venueLayout === 'theatre' && (
                <g>
                  {/* Proscenium Stage & Velvet Curtains */}
                  <path
                    d={describeArcSector(CX, CY, 16, 70, -162, -18)}
                    fill="#2A0F18"
                    stroke="#F59E0B"
                    strokeWidth="2.4"
                  />
                  <path
                    d={describeArcSector(CX, CY, 58, 70, -160, -110)}
                    fill="#9F1239"
                  />
                  <path
                    d={describeArcSector(CX, CY, 58, 70, -70, -20)}
                    fill="#9F1239"
                  />
                  <text
                    x={CX}
                    y={CY - 26}
                    textAnchor="middle"
                    fill="#FEF3C7"
                    fontSize="11"
                    fontWeight="800"
                    letterSpacing="3"
                  >
                    PROSCENIUM
                  </text>
                </g>
              )}

              {venueLayout === 'conference' && (
                <g>
                  {/* Wide Keynote LED Screen Wall & Speaker Podium */}
                  <rect
                    x={CX - 82}
                    y={CY - 64}
                    width="164"
                    height="36"
                    rx="8"
                    fill="#0F172A"
                    stroke="url(#stageGlow)"
                    strokeWidth="2.5"
                  />
                  <rect
                    x={CX - 14}
                    y={CY - 80}
                    width="28"
                    height="12"
                    rx="4"
                    fill="#38BDF8"
                    opacity="0.85"
                  />
                  <text
                    x={CX}
                    y={CY - 42}
                    textAnchor="middle"
                    fill="#E0F2FE"
                    fontSize="10.5"
                    fontWeight="800"
                    letterSpacing="3"
                  >
                    KEYNOTE LED
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Map Legend */}
          <div className="relative z-20 mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: theme.seatIdleStroke }}
                />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shadow-glow"
                  style={{ backgroundColor: theme.primaryColor }}
                />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#272732]" />
                Taken
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-zinc-500">
              <Layers className="w-3 h-3" style={{ color: theme.primaryColor }} />
              Move cursor to tilt 3D view
            </span>
          </div>
        </div>

        {/* Curved 3D Arena Chair Grid for Active Section */}
        <div className="rounded-2xl bg-[#0A0A0D] border border-[#23232D] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-white">
                Zone:{' '}
                <span style={{ color: theme.primaryColor }}>
                  {activeSection.label}
                </span>
              </span>
              <span className="ml-2 text-[11px] text-zinc-500">
                ({activeSection.tier})
              </span>
            </div>
            <span className="text-zinc-400">
              {hoveredSeatId
                ? `Seat ${hoveredSeatId} • ${formatPrice(ticketPrice)}`
                : soldOut
                  ? 'No seats available'
                  : `${availableCountInSection} seats open in view`}
            </span>
          </div>

          {/* Stage / Pitch Direction Arc Indicator */}
          <div
            className="w-3/4 mx-auto h-1.5 rounded-full opacity-80"
            style={{
              background: `linear-gradient(90deg, ${theme.secondaryColor}, ${theme.primaryColor})`,
            }}
          />
          <p className="text-center text-[10px] uppercase tracking-[0.22em] text-zinc-500 -mt-2">
            {isSports ? 'Facing Pitch' : 'Facing Stage'}
          </p>

          <div className="space-y-2.5 pt-1">
            {seatRows.map((row) => (
              <div
                key={row.rowLabel}
                className="flex items-center justify-center gap-2 sm:gap-2.5"
              >
                <span className="w-5 text-[10px] font-mono text-zinc-500 text-right">
                  {row.rowLabel}
                </span>

                <div className="grid grid-cols-6 gap-2 sm:gap-2.5 flex-1 max-w-md">
                  {row.seats.map(({ id: seatId, index }, colIdx) => {
                    const isSeatAvailable =
                      !isDisabled && index < availableCountInSection;
                    const isSelected = selectedSeats.includes(seatId);
                    const arcOffset =
                      colIdx === 0 || colIdx === 5
                        ? '-translate-y-1'
                        : colIdx === 1 || colIdx === 4
                          ? '-translate-y-0.5'
                          : '';

                    return (
                      <button
                        key={seatId}
                        type="button"
                        disabled={!isSeatAvailable}
                        onClick={() =>
                          handleToggleSeat(seatId, isSeatAvailable)
                        }
                        onMouseEnter={() => setHoveredSeatId(seatId)}
                        onMouseLeave={() => setHoveredSeatId(null)}
                        aria-pressed={isSelected}
                        style={
                          isSelected
                            ? {
                                background: `linear-gradient(135deg, ${theme.secondaryColor}, ${theme.primaryColor})`,
                                borderColor: '#FFFFFF',
                              }
                            : undefined
                        }
                        className={`relative group pt-2 pb-1.5 px-1 rounded-t-xl rounded-b-md text-[11px] font-mono font-semibold transition-all duration-200 ${arcOffset} ${
                          !isSeatAvailable
                            ? 'bg-[#16161E] text-zinc-600 border border-[#23232D] cursor-not-allowed'
                            : isSelected
                              ? 'text-white shadow-glow border animate-seat-select'
                              : 'bg-[#14141F] text-zinc-300 border border-[#2E2E48] hover:border-white/60 hover:text-white hover:-translate-y-1'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="block w-4/5 h-1 mx-auto mb-1 rounded-full"
                          style={{
                            backgroundColor: !isSeatAvailable
                              ? '#23232D'
                              : isSelected
                                ? 'rgba(255,255,255,0.8)'
                                : theme.seatIdleStroke,
                          }}
                        />
                        {seatId.split('-')[1]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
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
              Syncs live with your selected seats on the 3D arena map.
            </p>
          </div>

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
                Select seats on the 3D map or enter ticket quantity above.
              </p>
            )}
          </div>
        </div>

        <div className="ticket-perforation" />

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
