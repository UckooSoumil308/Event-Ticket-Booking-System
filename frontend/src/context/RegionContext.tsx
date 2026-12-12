import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setActiveCurrencyConfig } from '../utils/eventVisuals';

export interface RegionConfig {
  code: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  locale: string;
  /** Exchange rate relative to base USD price (1 USD = rate local currency) */
  rate: number;
  decimals: number;
  suggestedCities: readonly string[];
}

export const SUPPORTED_REGIONS: readonly RegionConfig[] = [
  {
    code: 'US',
    name: 'United States',
    flag: 'US',
    currency: 'USD',
    symbol: '$',
    locale: 'en-US',
    rate: 1,
    decimals: 0,
    suggestedCities: ['New York', 'Los Angeles', 'Austin'],
  },
  {
    code: 'IN',
    name: 'India',
    flag: 'IN',
    currency: 'INR',
    symbol: '₹',
    locale: 'en-IN',
    rate: 84,
    decimals: 0,
    suggestedCities: ['Hyderabad', 'Mumbai', 'Bengaluru'],
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    flag: 'UK',
    currency: 'GBP',
    symbol: '£',
    locale: 'en-GB',
    rate: 0.79,
    decimals: 0,
    suggestedCities: ['London', 'Manchester', 'Edinburgh'],
  },
  {
    code: 'EU',
    name: 'Europe',
    flag: 'EU',
    currency: 'EUR',
    symbol: '€',
    locale: 'de-DE',
    rate: 0.92,
    decimals: 0,
    suggestedCities: ['Berlin', 'Paris', 'Amsterdam'],
  },
  {
    code: 'AE',
    name: 'United Arab Emirates',
    flag: 'AE',
    currency: 'AED',
    symbol: 'AED',
    locale: 'en-AE',
    rate: 3.67,
    decimals: 0,
    suggestedCities: ['Dubai', 'Abu Dhabi', 'Sharjah'],
  },
  {
    code: 'SG',
    name: 'Singapore',
    flag: 'SG',
    currency: 'SGD',
    symbol: 'S$',
    locale: 'en-SG',
    rate: 1.34,
    decimals: 0,
    suggestedCities: ['Singapore', 'Marina Bay', 'Sentosa'],
  },
  {
    code: 'CA',
    name: 'Canada',
    flag: 'CA',
    currency: 'CAD',
    symbol: 'CA$',
    locale: 'en-CA',
    rate: 1.38,
    decimals: 0,
    suggestedCities: ['Toronto', 'Vancouver', 'Montreal'],
  },
  {
    code: 'AU',
    name: 'Australia',
    flag: 'AU',
    currency: 'AUD',
    symbol: 'A$',
    locale: 'en-AU',
    rate: 1.52,
    decimals: 0,
    suggestedCities: ['Sydney', 'Melbourne', 'Brisbane'],
  },
  {
    code: 'JP',
    name: 'Japan',
    flag: 'JP',
    currency: 'JPY',
    symbol: '¥',
    locale: 'ja-JP',
    rate: 152,
    decimals: 0,
    suggestedCities: ['Tokyo', 'Osaka', 'Kyoto'],
  },
];

export const REGION_STORAGE_KEY = 'quickets_region_code';

const getRegionByCode = (code: string | null): RegionConfig =>
  SUPPORTED_REGIONS.find((r) => r.code === code) ?? SUPPORTED_REGIONS[0];

export interface RegionContextValue {
  region: RegionConfig;
  regions: readonly RegionConfig[];
  setRegionByCode: (code: string) => void;
}

const RegionContext = createContext<RegionContextValue | undefined>(undefined);

export function RegionProvider({ children }: { children: ReactNode }) {
  const [regionCode, setRegionCode] = useState<string>(() => {
    const saved = localStorage.getItem(REGION_STORAGE_KEY);
    return getRegionByCode(saved).code;
  });

  const region = useMemo(() => getRegionByCode(regionCode), [regionCode]);

  // Synchronously update formatter config before children render with new region
  setActiveCurrencyConfig({
    currency: region.currency,
    locale: region.locale,
    rate: region.rate,
    decimals: region.decimals,
  });

  useEffect(() => {
    localStorage.setItem(REGION_STORAGE_KEY, region.code);
  }, [region.code]);

  const setRegionByCode = useCallback((code: string) => {
    const found = getRegionByCode(code);
    setActiveCurrencyConfig({
      currency: found.currency,
      locale: found.locale,
      rate: found.rate,
      decimals: found.decimals,
    });
    setRegionCode(found.code);
  }, []);

  const value = useMemo<RegionContextValue>(
    () => ({
      region,
      regions: SUPPORTED_REGIONS,
      setRegionByCode,
    }),
    [region, setRegionByCode]
  );

  return (
    <RegionContext.Provider value={value}>{children}</RegionContext.Provider>
  );
}

export const useRegion = (): RegionContextValue => {
  const ctx = useContext(RegionContext);
  if (!ctx) {
    return {
      region: SUPPORTED_REGIONS[0],
      regions: SUPPORTED_REGIONS,
      setRegionByCode: () => undefined,
    };
  }
  return ctx;
};
