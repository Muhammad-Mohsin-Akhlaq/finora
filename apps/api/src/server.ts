import { serve } from "@hono/node-server";
import { app } from "./index";

const port = Number(process.env.API_PORT ?? 4000);

console.log(`Finora API listening on http://localhost:${port}`);
serve({ fetch: app.fetch, port });
