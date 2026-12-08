/**
 * Smart Financial Calculators (Sarmaaya / Zar parity + Global):
 * ROI, SIP Compounding, PSX Brokerage/Deduction, Retirement, Zakat.
 */

export function calculateROI(
  initialInvestment: number,
  finalValue: number,
  years?: number
) {
  const netProfit = finalValue - initialInvestment;
  const roiPercent =
    initialInvestment > 0 ? (netProfit / initialInvestment) * 100 : 0;
  const cagrPercent =
    years && years > 0 && initialInvestment > 0 && finalValue > 0
      ? (Math.pow(finalValue / initialInvestment, 1 / years) - 1) * 100
      : null;

  return {
    netProfit: Number(netProfit.toFixed(2)),
    roiPercent: Number(roiPercent.toFixed(2)),
    cagrPercent: cagrPercent !== null ? Number(cagrPercent.toFixed(2)) : null,
  };
}

export function calculateSIP(
  monthlyContribution: number,
  annualReturnPercent: number,
  years: number
) {
  const months = Math.max(1, Math.round(years * 12));
  const monthlyRate = annualReturnPercent / 100 / 12;
  const totalInvested = monthlyContribution * months;

  const futureValue =
    monthlyRate === 0
      ? totalInvested
      : monthlyContribution *
        ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) *
        (1 + monthlyRate);

  const estimatedGain = futureValue - totalInvested;

  return {
    totalInvested: Number(totalInvested.toFixed(2)),
    estimatedGain: Number(estimatedGain.toFixed(2)),
    futureValue: Number(futureValue.toFixed(2)),
  };
}

export function calculatePSXTradeDeductions(
  quantity: number,
  pricePerShare: number,
  commissionPercent = 0.15,
  sstPercent = 13.0,
  cdcFeePerShare = 0.005
) {
  const grossValue = quantity * pricePerShare;
  const brokerage = Math.max(quantity * 0.03, (grossValue * commissionPercent) / 100);
  const sstOnBrokerage = (brokerage * sstPercent) / 100;
  const cdcFee = quantity * cdcFeePerShare;
  const totalCharges = brokerage + sstOnBrokerage + cdcFee;

  return {
    grossValue: Number(grossValue.toFixed(2)),
    brokerage: Number(brokerage.toFixed(2)),
    sstOnBrokerage: Number(sstOnBrokerage.toFixed(2)),
    cdcFee: Number(cdcFee.toFixed(2)),
    totalCharges: Number(totalCharges.toFixed(2)),
    effectiveCostWithFees: Number((grossValue + totalCharges).toFixed(2)),
  };
}

export function calculateZakat(totalZakatableWealth: number, zakatExempt = false) {
  if (zakatExempt || totalZakatableWealth <= 0) {
    return { zakatDue: 0, ratePercent: 0 };
  }
  return {
    zakatDue: Number((totalZakatableWealth * 0.025).toFixed(2)),
    ratePercent: 2.5,
  };
}
