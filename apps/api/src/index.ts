import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authRoutes } from "./routes/auth";
import { portfolioRoutes } from "./routes/portfolios";
import { marketRoutes } from "./routes/markets";
import { scanRoutes } from "./routes/scan";
import { compareRoutes } from "./routes/compare";
import { calculatorRoutes } from "./routes/calculators";
import { holdingsRoutes } from "./routes/holdings";
import { dividendRoutes } from "./routes/dividends";
import { analyticsRoutes } from "./routes/analytics";

export const app = new Hono();

app.use("*", logger());
app.use("*", cors());

app.get("/api/v1/health", (c) => {
  return c.json({
    service: "finora-api",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.route("/api/v1/auth", authRoutes);
app.route("/api/v1/portfolios", portfolioRoutes);
app.route("/api/v1/markets", marketRoutes);
app.route("/api/v1/scan", scanRoutes);
app.route("/api/v1/compare", compareRoutes);
app.route("/api/v1/calculators", calculatorRoutes);
app.route("/api/v1/dividends", dividendRoutes);
app.route("/api/v1/analytics", analyticsRoutes);
app.route("/api/v1", holdingsRoutes);

export default app;
