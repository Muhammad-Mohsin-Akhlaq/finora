import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db, customers, portfolios, cashAccounts, eq, or } from "@finora/db";
import { signAuthToken, requireAuth, type AuthPayload } from "../lib/auth";

type AppEnv = { Variables: { user: AuthPayload } };
export const authRoutes = new Hono<AppEnv>();

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  cnic: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  baseCurrency: z.string().default("PKR"),
  taxJurisdiction: z.enum(["PK", "US", "AE", "UK", "NONE"]).default("PK"),
  isFiler: z.boolean().default(false),
  zakatExempt: z.boolean().default(false),
  primaryPortfolioName: z.string().default("Main Portfolio"),
});

authRoutes.post("/register", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const firstMsg = parsed.error.errors.map((e) => e.message).join(" • ");
    return c.json({ error: firstMsg || "Invalid registration details" }, 400);
  }
  const d = parsed.data;

  const existing = await db
    .select({ customerId: customers.customerId })
    .from(customers)
    .where(
      d.cnic
        ? or(eq(customers.email, d.email.toLowerCase()), eq(customers.cnic, d.cnic))
        : eq(customers.email, d.email.toLowerCase())
    )
    .limit(1);

  if (existing.length > 0) {
    return c.json({ error: "An account with this email or CNIC is already registered" }, 409);
  }

  const passwordHash = await bcrypt.hash(d.password, 10);

  // Guardrail: New registered real user starts strictly at 0.00 balance, isDemo = 0
  const result = await db.transaction(async (tx) => {
    const [customer] = await tx
      .insert(customers)
      .values({
        fullName: d.fullName,
        email: d.email.toLowerCase(),
        cnic: d.cnic ?? null,
        phone: d.phone ?? null,
        baseCurrency: d.baseCurrency,
        taxJurisdiction: d.taxJurisdiction,
        isFiler: d.isFiler ? 1 : 0,
        zakatExempt: d.zakatExempt ? 1 : 0,
        passwordHash,
        isDemo: 0,
      })
      .returning();

    if (!customer) throw new Error("Failed to create customer");

    const [portfolio] = await tx
      .insert(portfolios)
      .values({
        customerId: customer.customerId,
        portfolioName: d.primaryPortfolioName,
        portfolioType: "MULTI_ASSET",
        baseCurrency: d.baseCurrency,
      })
      .returning();

    if (portfolio) {
      await tx.insert(cashAccounts).values({
        portfolioId: portfolio.portfolioId,
        accountName: "Primary Cash Account",
        currency: d.baseCurrency,
        balance: "0.0000",
      });
    }

    return customer;
  });

  const token = await signAuthToken({
    customerId: result.customerId,
    email: result.email,
    isDemo: false,
  });

  return c.json({
    token,
    user: {
      customerId: result.customerId,
      fullName: result.fullName,
      email: result.email,
      baseCurrency: result.baseCurrency,
      taxJurisdiction: result.taxJurisdiction,
      isFiler: result.isFiler === 1,
      zakatExempt: result.zakatExempt === 1,
      isDemo: false,
    },
  }, 201);
});

authRoutes.post("/login", async (c) => {
  const body = await c.req.json();
  const identifier = String(body.identifier ?? body.email ?? "").trim();
  const password = String(body.password ?? "");

  if (!identifier || !password) {
    return c.json({ error: "Identifier and password are required" }, 400);
  }

  const [user] = await db
    .select()
    .from(customers)
    .where(or(eq(customers.email, identifier.toLowerCase()), eq(customers.cnic, identifier)))
    .limit(1);

  if (!user || !user.passwordHash) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const token = await signAuthToken({
    customerId: user.customerId,
    email: user.email,
    isDemo: user.isDemo === 1,
  });

  return c.json({
    token,
    user: {
      customerId: user.customerId,
      fullName: user.fullName,
      email: user.email,
      baseCurrency: user.baseCurrency,
      taxJurisdiction: user.taxJurisdiction,
      isFiler: user.isFiler === 1,
      zakatExempt: user.zakatExempt === 1,
      isDemo: user.isDemo === 1,
    },
  });
});

// Guardrail: Quick-demo strictly limited to isDemo = 1
authRoutes.post("/quick-demo", async (c) => {
  const [demoUser] = await db
    .select()
    .from(customers)
    .where(eq(customers.isDemo, 1))
    .limit(1);

  if (!demoUser) {
    return c.json({ error: "Demo sandbox account not seeded yet" }, 404);
  }

  const token = await signAuthToken({
    customerId: demoUser.customerId,
    email: demoUser.email,
    isDemo: true,
  });

  return c.json({
    token,
    user: {
      customerId: demoUser.customerId,
      fullName: demoUser.fullName,
      email: demoUser.email,
      baseCurrency: demoUser.baseCurrency,
      taxJurisdiction: demoUser.taxJurisdiction,
      isFiler: demoUser.isFiler === 1,
      zakatExempt: demoUser.zakatExempt === 1,
      isDemo: true,
    },
  });
});

authRoutes.get("/me", requireAuth, async (c) => {
  const authUser = c.get("user") as AuthPayload;
  const [user] = await db
    .select()
    .from(customers)
    .where(eq(customers.customerId, authUser.customerId))
    .limit(1);

  if (!user) return c.json({ error: "User not found" }, 404);

  return c.json({
    customerId: user.customerId,
    fullName: user.fullName,
    email: user.email,
    cnic: user.cnic,
    phone: user.phone,
    baseCurrency: user.baseCurrency,
    taxJurisdiction: user.taxJurisdiction,
    isFiler: user.isFiler === 1,
    zakatExempt: user.zakatExempt === 1,
    isDemo: user.isDemo === 1,
  });
});
