import { getAllBlogs } from "@/actions/content.action";
import AddBlog from "@/components/add-blog";
import BlogTable from "@/components/blog-table";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import SidebarLayout from "../../page";

export const dynamic = 'force-dynamic';

export default async function AllContent() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const userId = user.id;

  const blogs = await getAllBlogs(userId!);

  return (
    <SidebarLayout breadcrumbPage="Project / All Content">
      <AddBlog />
      <BlogTable blogs={blogs} />
    </SidebarLayout>
  );
}
