import { serve } from "inngest/express";
import { functions, inngest } from "./src/inngest/client";

export default serve({
  client: inngest,
  functions: functions,
  signingKey: process.env.INNGEST_SIGNING_KEY || "signkey-dev-local",
});
