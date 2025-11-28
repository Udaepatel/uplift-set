"use client";

import Link from "next/link";

export interface Blog {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  categories: string[];
  tags: string[];
  slug: string;
  status: string;
  seoScore?: number | null;
  analytics?: {
    contentQualityScore?: number;
    rankingPotential?: "HIGH" | "MEDIUM" | "LOW";
    conversionPotential?: "HIGH" | "MEDIUM" | "LOW";
    externalLinksCount?: number;
  } | null;
  meta: {
    seo_title: string;
    seo_description: string;
    focus_keyword: string;
    keywords: string[];
  } | null;
  customField: {
    reading_time: string;
    rating: number;
  } | null;
  featured_media: string;
  blogPublishTime: string;
  blogPublishDate: string;
  createdAt: Date;
  updatedAt: Date;
}

interface BlogTableProps {
  blogs: Blog[];
}

export default function BlogTable({ blogs }: BlogTableProps) {
  return (
    <div className="flex flex-col max-w-7xl mx-auto px-4 py-10">
      <div className="-m-1.5 overflow-x-auto">
        <div className="p-1.5 min-w-full inline-block align-middle">
          <div className="overflow-hidden border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 table-fixed">
              <thead className="bg-gray-50">
                <tr>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    Title
                  </th>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    Content
                  </th>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    Reading Time
                  </th>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    Rating
                  </th>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    Categories
                  </th>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    Tags
                  </th>
                  <th className="w-1/6 px-6 py-3 text-start text-xs font-medium text-gray-500 uppercase">
                    SEO Score
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {blogs && blogs.length > 0 ? (
                  blogs.map((blog, idx) => (
                    <tr key={idx} className="hover:bg-gray-100">
                      <td className="px-6 py-4 text-sm text-gray-800 truncate max-w-[300px]">
                        <Link
                          href={`/dashboard/project/all-content/${blog.id}`}
                          className="hover:underline"
                        >
                          {blog.title}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 break-words max-w-[400px]">
                        <div
                          dangerouslySetInnerHTML={{ __html: blog.content }}
                          className="line-clamp-2"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 max-w-[100px]">
                        {blog?.customField?.reading_time || "N/A"}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 max-w-[100px]">
                        ⭐ {blog?.customField?.rating || 0}/10
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 truncate max-w-[100px]">
                        {blog.categories.join(", ")}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 truncate max-w-[100px] capitalize">
                        {blog.tags.slice(0, 3).join(", ")}
                        {blog.tags.length > 3 ? ", ..." : ""}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800 max-w-[100px]">
                        {blog.seoScore !== null && blog.seoScore !== undefined ? (
                          <span
                            className={`font-semibold ${
                              blog.seoScore >= 80
                                ? "text-green-600"
                                : blog.seoScore >= 60
                                ? "text-yellow-600"
                                : "text-red-600"
                            }`}
                          >
                            {blog.seoScore}/100
                          </span>
                        ) : (
                          <span className="text-gray-400">N/A</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-6 py-4 text-center text-gray-500"
                    >
                      No blogs found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
