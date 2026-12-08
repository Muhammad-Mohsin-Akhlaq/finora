import { Hono } from "hono";
import {
  calculateROI,
  calculateSIP,
  calculatePSXTradeDeductions,
  calculateZakat,
  calculateCapitalGainsTax,
} from "@finora/finance";

export const calculatorRoutes = new Hono();

calculatorRoutes.post("/roi", async (c) => {
  const { initialInvestment, finalValue, years } = await c.req.json();
  return c.json(calculateROI(Number(initialInvestment), Number(finalValue), years ? Number(years) : undefined));
});

calculatorRoutes.post("/sip", async (c) => {
  const { monthlyContribution, annualReturnPercent, years } = await c.req.json();
  return c.json(calculateSIP(Number(monthlyContribution), Number(annualReturnPercent), Number(years)));
});

calculatorRoutes.post("/deductions", async (c) => {
  const { quantity, pricePerShare, commissionPercent } = await c.req.json();
  return c.json(calculatePSXTradeDeductions(Number(quantity), Number(pricePerShare), commissionPercent ? Number(commissionPercent) : undefined));
});

calculatorRoutes.post("/zakat", async (c) => {
  const { totalZakatableWealth, zakatExempt } = await c.req.json();
  return c.json(calculateZakat(Number(totalZakatableWealth), Boolean(zakatExempt)));
});

calculatorRoutes.post("/cgt", async (c) => {
  const { realizedGain, holdingDays, isFiler } = await c.req.json();
  return c.json(
    calculateCapitalGainsTax(Number(realizedGain), Number(holdingDays), {
      jurisdiction: "PK",
      isFiler: Boolean(isFiler),
      zakatExempt: false,
    })
  );
});
