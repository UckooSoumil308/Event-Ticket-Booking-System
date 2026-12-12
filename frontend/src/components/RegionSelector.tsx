import { Check, ChevronDown, Globe } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useRegion } from '../context/RegionContext';

interface RegionSelectorProps {
  compact?: boolean;
}

export function RegionSelector({ compact = false }: RegionSelectorProps) {
  const { region, regions, setRegionByCode } = useRegion();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select region and currency"
        className={`inline-flex items-center gap-1.5 rounded-full bg-[#141419] hover:bg-[#1E1E26] border border-[#23232D] hover:border-[#FF4D3D]/50 text-xs font-semibold text-zinc-200 hover:text-white transition-colors ${
          compact ? 'w-full justify-between px-3.5 py-2.5' : 'px-3 py-1.5'
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-[#FF4D3D]" />
          <span className="font-mono text-[11px]">{region.flag}</span>
          <span className="text-zinc-500">·</span>
          <span>{region.currency}</span>
          {compact && (
            <span className="text-zinc-400 font-normal ml-1">
              ({region.name})
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available regions"
          className={`absolute z-50 mt-2 w-60 rounded-2xl bg-[#141419] border border-[#23232D] shadow-2xl p-1.5 max-h-80 overflow-y-auto ${
            compact ? 'left-0 right-0 w-full' : 'right-0'
          }`}
        >
          <p className="px-3 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
            Select Region &amp; Currency
          </p>
          {regions.map((item) => {
            const isSelected = item.code === region.code;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setRegionByCode(item.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#FF4D3D]/15 text-white border border-[#FF4D3D]/35'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-7 text-center font-mono text-[10px] font-bold px-1 py-0.5 rounded bg-[#0A0A0D] border border-[#23232D] text-[#FF8A7A]">
                    {item.flag}
                  </span>
                  <span className="text-left">
                    <span className="block font-medium">{item.name}</span>
                    <span className="block text-[10px] text-zinc-500">
                      {item.currency} ({item.symbol})
                    </span>
                  </span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#FF4D3D]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
