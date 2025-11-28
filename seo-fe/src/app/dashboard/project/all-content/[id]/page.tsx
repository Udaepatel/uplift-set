"use client";

import { getBlogById } from "@/actions/content.action";
import SidebarLayout from "@/app/dashboard/page";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import BlogInfo from "../components/blogInfo";

export default function BlogDetails() {
  const params = useParams<{ id: string }>();

  const [blog, setBlog] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        const blogData = await getBlogById(params.id);
        setBlog(blogData);
      } catch (err) {
        console.error("Failed to fetch blog info:", err);
        setError("Failed to load blog details");
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchBlog();
    }
  }, [params.id]);

  // Update meta tags when blog data is loaded
  useEffect(() => {
    if (!blog) return;

    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const blogUrl = `${baseUrl}/dashboard/project/all-content/${blog.id}`;
    const title = blog.meta?.seo_title || blog.title;
    const description = blog.meta?.seo_description || blog.excerpt || "";
    const image = blog.featured_media || "";

    // Update or create meta tags
    const updateMetaTag = (property: string, content: string) => {
      let meta = document.querySelector(`meta[property="${property}"]`) || 
                 document.querySelector(`meta[name="${property}"]`);
      
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("property", property);
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", content);
    };

    // Open Graph tags
    updateMetaTag("og:title", title);
    updateMetaTag("og:description", description);
    updateMetaTag("og:url", blogUrl);
    updateMetaTag("og:type", "article");
    if (image) {
      updateMetaTag("og:image", image);
    }

    // Twitter Card tags
    updateMetaTag("twitter:card", "summary_large_image");
    updateMetaTag("twitter:title", title);
    updateMetaTag("twitter:description", description);
    if (image) {
      updateMetaTag("twitter:image", image);
    }

    // Standard meta tags
    const titleElement = document.querySelector("title");
    if (titleElement) {
      titleElement.textContent = title;
    }

    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement("meta");
      metaDescription.setAttribute("name", "description");
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute("content", description);

    // Cleanup function
    return () => {
      // Optionally reset meta tags on unmount
    };
  }, [blog]);

  return (
    <SidebarLayout breadcrumbPage={`Project / All Content / Blog Info`}>
      <div className="max-w-7xl m-auto">
        {loading && <p>Loading blog details...</p>}
        {error && <h1 className="text-red-600">{error}</h1>}

        {blog && <BlogInfo blog={blog} />}
      </div>
    </SidebarLayout>
  );
}
