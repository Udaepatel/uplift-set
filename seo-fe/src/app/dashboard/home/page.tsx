import PricingTableComponent from "@/components/pricing-table";
import { prisma } from "@/config/db.config";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import DashboardComponent from "../_component/page";

export const dynamic = 'force-dynamic';

export default async function DashboardHome() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      onboarding: true,

      Subscription: {
        select: {
          status: true,
          currentPeriodEnd: true,
          cancelAtPeriodEnd: true,
        },
      },
    },
  });

  if (!dbUser) {
    redirect("/sign-in");
  }

  if (dbUser.onboarding === false) {
    redirect("/dashboard/onboarding");
  }

  const sub = dbUser.Subscription;

  const isActive =
    sub &&
    (sub.status === "active" || sub.status === "trialing") &&
    (!sub.currentPeriodEnd || new Date(sub.currentPeriodEnd) > new Date());

  if (!isActive) {
    return <PricingTableComponent />;
  }

  return <DashboardComponent />;
}
