import { prisma } from "@/config/db.config";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const evt = await verifyWebhook(req);
    const { type, data } = evt;

    console.log(`📦 Clerk Webhook Event: ${type}`);

    if (type === "user.created") {
      const { id, email_addresses, first_name, last_name } = data;
      await prisma.user.upsert({
        where: { id },
        update: {},
        create: {
          id,
          email: email_addresses?.[0]?.email_address || "",
          username: `${first_name || ""} ${last_name || ""}`.trim(),
          clerkId: id,
        },
      });
    }

    if (type.startsWith("subscription.")) {
      const subscription = data as any;
      const userId = subscription.payer?.user_id;
      const plan = subscription.items?.[0]?.plan;

      if (!userId || !plan) {
        console.warn(
          "🚫 Missing user or plan in subscription payload",
          subscription
        );
        return new Response("Missing required fields", { status: 400 });
      }

      await prisma.subscription.upsert({
        where: { userId },
        update: {
          planId: plan.id,
          planName: plan.name,
          status: subscription.status,
          startDate: new Date(subscription.created_at),
          currentPeriodEnd: subscription.items?.[0]?.period_end
            ? new Date(subscription.items[0].period_end)
            : null,
          cancelAtPeriodEnd: false,
          canceledAt: subscription.canceled_at
            ? new Date(subscription.canceled_at)
            : null,
        },
        create: {
          userId,
          planId: plan.id,
          planName: plan.name,
          status: subscription.status,
          startDate: new Date(subscription.created_at),
          currentPeriodEnd: subscription.items?.[0]?.period_end
            ? new Date(subscription.items[0].period_end)
            : null,
          cancelAtPeriodEnd: false,
          canceledAt: subscription.canceled_at
            ? new Date(subscription.canceled_at)
            : null,
        },
      });
    }

    return new Response("✅ Webhook processed", { status: 200 });
  } catch (err) {
    console.error("❌ Webhook verification failed:", err);
    return new Response("Webhook verification failed", { status: 400 });
  }
}
