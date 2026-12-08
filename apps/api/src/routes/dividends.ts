import { Hono } from "hono";
import {
  db,
  portfolios,
  cashAccounts,
  dividendApprovalQueue,
  eq,
  and,
  inArray,
} from "@finora/db";
import { requireAuth, type AuthPayload } from "../lib/auth";

type AppEnv = { Variables: { user: AuthPayload } };
export const dividendRoutes = new Hono<AppEnv>();
dividendRoutes.use("*", requireAuth);

dividendRoutes.get("/inbox", async (c) => {
  const user = c.get("user");
  const userPortfolios = await db
    .select({ portfolioId: portfolios.portfolioId })
    .from(portfolios)
    .where(and(eq(portfolios.customerId, user.customerId), eq(portfolios.isActive, 1)));

  const ids = userPortfolios.map((p) => p.portfolioId);
  if (ids.length === 0) return c.json({ items: [] });

  const items = await db
    .select()
    .from(dividendApprovalQueue)
    .where(inArray(dividendApprovalQueue.portfolioId, ids));

  return c.json({ items });
});

dividendRoutes.post("/:queueId/approve", async (c) => {
  const user = c.get("user");
  const queueId = Number(c.req.param("queueId"));

  const [item] = await db
    .select()
    .from(dividendApprovalQueue)
    .where(eq(dividendApprovalQueue.queueId, queueId))
    .limit(1);

  if (!item) return c.json({ error: "Dividend item not found" }, 404);
  if (item.status !== "PENDING_APPROVAL") {
    return c.json({ error: `Item already ${item.status}` }, 400);
  }

  const [owned] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.portfolioId, item.portfolioId), eq(portfolios.customerId, user.customerId)))
    .limit(1);

  if (!owned) return c.json({ error: "Forbidden" }, 403);

  const [cash] = await db
    .select()
    .from(cashAccounts)
    .where(and(eq(cashAccounts.portfolioId, item.portfolioId), eq(cashAccounts.isActive, 1)))
    .limit(1);

  if (!cash) return c.json({ error: "Linked cash account not found" }, 404);

  const updated = await db.transaction(async (tx) => {
    const newBalance = (Number(cash.balance) + Number(item.netAmount)).toFixed(4);
    await tx
      .update(cashAccounts)
      .set({ balance: newBalance, updatedAt: new Date() })
      .where(eq(cashAccounts.cashAccountId, cash.cashAccountId));

    const [approved] = await tx
      .update(dividendApprovalQueue)
      .set({
        status: "APPROVED_AND_CREDITED",
        approvedAt: new Date(),
        creditedCashAccountId: cash.cashAccountId,
      })
      .where(eq(dividendApprovalQueue.queueId, queueId))
      .returning();

    return { approved, newBalance };
  });

  return c.json(updated);
});

dividendRoutes.post("/:queueId/dismiss", async (c) => {
  const user = c.get("user");
  const queueId = Number(c.req.param("queueId"));

  const [item] = await db
    .select()
    .from(dividendApprovalQueue)
    .where(eq(dividendApprovalQueue.queueId, queueId))
    .limit(1);

  if (!item) return c.json({ error: "Dividend item not found" }, 404);

  const [owned] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.portfolioId, item.portfolioId), eq(portfolios.customerId, user.customerId)))
    .limit(1);

  if (!owned) return c.json({ error: "Forbidden" }, 403);

  const [dismissed] = await db
    .update(dividendApprovalQueue)
    .set({ status: "DISMISSED" })
    .where(eq(dividendApprovalQueue.queueId, queueId))
    .returning();

  return c.json({ dismissed });
});
