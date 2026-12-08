import type { TaxJurisdiction } from "@finora/types";

export interface TaxProfile {
  jurisdiction: TaxJurisdiction;
  isFiler: boolean;
  zakatExempt: boolean;
}

export interface DividendTaxBreakdown {
  grossAmount: number;
  whtRatePercent: number;
  whtAmount: number;
  zakatRatePercent: number;
  zakatAmount: number;
  netAmount: number;
}

export interface CapitalGainsTaxBreakdown {
  realizedGain: number;
  holdingDays: number;
  isLongTerm: boolean;
  cgtRatePercent: number;
  taxAmount: number;
  netGainAfterTax: number;
}

export function calculateDividendTax(
  grossAmount: number,
  profile: TaxProfile
): DividendTaxBreakdown {
  if (profile.jurisdiction !== "PK") {
    return {
      grossAmount,
      whtRatePercent: 0,
      whtAmount: 0,
      zakatRatePercent: 0,
      zakatAmount: 0,
      netAmount: grossAmount,
    };
  }

  const whtRatePercent = profile.isFiler ? 15.0 : 30.0;
  const whtAmount = (grossAmount * whtRatePercent) / 100;
  const zakatRatePercent = profile.zakatExempt ? 0 : 2.5;
  const zakatAmount = (grossAmount * zakatRatePercent) / 100;

  return {
    grossAmount,
    whtRatePercent,
    whtAmount,
    zakatRatePercent,
    zakatAmount,
    netAmount: Math.max(0, grossAmount - whtAmount - zakatAmount),
  };
}

/**
 * Pakistan FBR Section 37A Capital Gains Tax:
 * - < 365 days: 15% Filer / 30% Non-Filer
 * - >= 365 days: 12.5% Filer / 25% Non-Filer
 */
export function calculateCapitalGainsTax(
  realizedGain: number,
  holdingDays: number,
  profile: TaxProfile
): CapitalGainsTaxBreakdown {
  const isLongTerm = holdingDays >= 365;
  if (profile.jurisdiction !== "PK" || realizedGain <= 0) {
    return {
      realizedGain,
      holdingDays,
      isLongTerm,
      cgtRatePercent: 0,
      taxAmount: 0,
      netGainAfterTax: realizedGain,
    };
  }

  const cgtRatePercent = isLongTerm
    ? profile.isFiler
      ? 12.5
      : 25.0
    : profile.isFiler
      ? 15.0
      : 30.0;

  const taxAmount = (realizedGain * cgtRatePercent) / 100;
  return {
    realizedGain,
    holdingDays,
    isLongTerm,
    cgtRatePercent,
    taxAmount,
    netGainAfterTax: realizedGain - taxAmount,
  };
}
