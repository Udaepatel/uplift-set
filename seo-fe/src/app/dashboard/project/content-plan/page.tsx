import ContentCalendar from "@/components/calendar-component";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import SidebarLayout from "../../page";

export const dynamic = 'force-dynamic';

export default async function ContentPlan() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return (
    <SidebarLayout breadcrumbPage="Project / Content Plan">
      <ContentCalendar />
    </SidebarLayout>
  );
}
