import { serve } from "inngest/express";
import { functions, inngest } from "./client";

export const inngestHandler = serve({
  client: inngest,
  functions: functions,
  signingKey: process.env.INNGEST_SIGNING_KEY || "signkey-dev-local",
});
