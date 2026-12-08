import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./src/migrations",
  dialect: "postgresql",
  schemaFilter: ["common", "stocks", "mutualfunds", "fixedincome", "commodities", "analytics"],
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://finora:finora_dev@localhost:5432/finora",
  },
});
