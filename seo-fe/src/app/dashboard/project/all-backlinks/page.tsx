import { getBacklinks } from "@/actions/content.action";
import { Switch } from "@/components/ui/switch";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import SidebarLayout from "../../page";

export const dynamic = 'force-dynamic';

type Backlink = {
  id: string;
  sourceBlogUrl: string;
  sourceBusinessId: string;
  referredBlogUrl: string;
  referredBusinessId: string;
  createdAt: Date;
  updatedAt: Date;
};

export default async function AllBacklinks() {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const userId = user?.id;

  const backlinks = await getBacklinks(userId as string);

  return (
    <SidebarLayout breadcrumbPage="Project / Backlinks">
      <div className="border max-w-4xl m-auto rounded-sm bg-white shadow-sm">
        <h1 className="custom-h1 border-b font-semibold p-4">Backlinks</h1>

        <div className="p-4">
          <div className="border p-4 mx-4 space-y-6 rounded-sm bg-slate-50/50">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="font-semibold custom-h2">Earn Backlinks</h2>
                <p className="text-md text-gray-500">
                  Automatically gain backlinks from other users' articles for
                  free with cross-linking.
                </p>
              </div>
              <Switch checked={true} />
            </div>
          </div>

          {/* Backlink list */}
          <div className="p-4 mx-4 mt-6">
            <h2 className="custom-h2 font-semibold border-b pb-2 mb-4">
              Your Earned Backlinks
            </h2>

            {backlinks && backlinks.length === 0 ? (
              <div className="text-center text-gray-500 p-8 border-2 border-dashed rounded-md">
                <p className="font-medium">
                  You haven't earned any backlinks yet.
                </p>
                <p className="text-sm mt-1">
                  Keep creating great content to get noticed!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Your Page That Received the Link
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Linked From (Source Page)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {backlinks.map((backlink) => (
                      <tr key={backlink.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">
                          <a
                            href={backlink.referredBlogUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                            title={backlink.referredBlogUrl}
                          >
                            {backlink.referredBlogUrl.length > 50
                              ? `${backlink.referredBlogUrl.substring(
                                  0,
                                  50
                                )}...`
                              : backlink.referredBlogUrl}
                          </a>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                          <a
                            href={backlink.sourceBlogUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                            title={backlink.sourceBlogUrl}
                          >
                            {backlink.sourceBlogUrl.length > 50
                              ? `${backlink.sourceBlogUrl.substring(0, 50)}...`
                              : backlink.sourceBlogUrl}
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}
