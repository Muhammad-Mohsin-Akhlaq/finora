import { Hono } from "hono";
import { z } from "zod";
import { db, portfolios, cashAccounts, eq, and } from "@finora/db";
import { requireAuth, type AuthPayload } from "../lib/auth";

type AppEnv = { Variables: { user: AuthPayload } };
export const portfolioRoutes = new Hono<AppEnv>();
portfolioRoutes.use("*", requireAuth);

portfolioRoutes.get("/", async (c) => {
  const user = c.get("user") as AuthPayload;
  const list = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.customerId, user.customerId), eq(portfolios.isActive, 1)));

  const withCash = await Promise.all(
    list.map(async (p) => {
      const accounts = await db
        .select()
        .from(cashAccounts)
        .where(and(eq(cashAccounts.portfolioId, p.portfolioId), eq(cashAccounts.isActive, 1)));
      return { ...p, cashAccounts: accounts };
    })
  );

  return c.json({ portfolios: withCash });
});

const createPortfolioSchema = z.object({
  portfolioName: z.string().min(2),
  portfolioType: z
    .enum([
      "EQUITIES",
      "MUTUAL_FUNDS",
      "FIXED_INCOME",
      "COMMODITIES",
      "BANK_SAVINGS",
      "MULTI_ASSET",
    ])
    .default("MULTI_ASSET"),
  institutionName: z.string().optional(),
  accountNumber: z.string().optional(),
  baseCurrency: z.string().default("PKR"),
  initialCash: z.number().nonnegative().default(0),
});

portfolioRoutes.post("/", async (c) => {
  const user = c.get("user") as AuthPayload;
  const parsed = createPortfolioSchema.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);
  const d = parsed.data;

  const created = await db.transaction(async (tx) => {
    const [portfolio] = await tx
      .insert(portfolios)
      .values({
        customerId: user.customerId,
        portfolioName: d.portfolioName,
        portfolioType: d.portfolioType,
        institutionName: d.institutionName ?? null,
        accountNumber: d.accountNumber ?? null,
        baseCurrency: d.baseCurrency,
      })
      .returning();

    if (!portfolio) throw new Error("Failed to create portfolio");

    const [cash] = await tx
      .insert(cashAccounts)
      .values({
        portfolioId: portfolio.portfolioId,
        accountName: `${d.portfolioName} Cash`,
        currency: d.baseCurrency,
        balance: d.initialCash.toFixed(4),
      })
      .returning();

    return { ...portfolio, cashAccounts: cash ? [cash] : [] };
  });

  return c.json({ portfolio: created }, 201);
});

portfolioRoutes.post("/:id/cash-adjust", async (c) => {
  const user = c.get("user") as AuthPayload;
  const portfolioId = Number(c.req.param("id"));
  const body = await c.req.json();
  const amount = Number(body.amount);
  const action = String(body.action ?? "DEPOSIT"); // DEPOSIT | WITHDRAW

  if (!Number.isFinite(amount) || amount <= 0) {
    return c.json({ error: "Positive numeric amount is required" }, 400);
  }

  const [owned] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.portfolioId, portfolioId), eq(portfolios.customerId, user.customerId)))
    .limit(1);

  if (!owned) return c.json({ error: "Portfolio not found" }, 404);

  const [cash] = await db
    .select()
    .from(cashAccounts)
    .where(and(eq(cashAccounts.portfolioId, portfolioId), eq(cashAccounts.isActive, 1)))
    .limit(1);

  if (!cash) return c.json({ error: "Cash account not found" }, 404);

  const current = Number(cash.balance);
  const next = action === "WITHDRAW" ? current - amount : current + amount;
  if (next < 0) {
    return c.json({ error: "Insufficient cash balance" }, 400);
  }

  const [updated] = await db
    .update(cashAccounts)
    .set({ balance: next.toFixed(4), updatedAt: new Date() })
    .where(eq(cashAccounts.cashAccountId, cash.cashAccountId))
    .returning();

  return c.json({ cashAccount: updated });
});
