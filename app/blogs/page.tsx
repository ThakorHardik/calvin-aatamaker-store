import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import BlogsDirectory from "@/components/storefront/blogs-directory";
import type { BlogCategory, BlogPost } from "@/lib/blogs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blogs & Kitchen Guides | CALVIN AATAMAKER",
  description:
    "Explore flour mill guides, fresh-milling nutrition, recipes, and home kitchen insights from CALVIN AATAMAKER.",
};

export default async function BlogsPage() {
  let posts: BlogPost[] = [];
  let categories: BlogCategory[] = [];

  try {
    const supabase = await createClient();
    const [{ data: catData }, { data: postData }] = await Promise.all([
      supabase
        .from("blog_categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("blog_posts")
        .select("*, category:blog_categories(id, name, slug)")
        .eq("status", "published")
        .order("is_featured", { ascending: false })
        .order("published_at", { ascending: false }),
    ]);

    if (Array.isArray(catData)) categories = catData as BlogCategory[];
    if (Array.isArray(postData)) posts = postData as BlogPost[];
  } catch {
    // Gracefully render empty state if blog tables are not yet migrated
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <StorefrontHeader />
      <main className="flex-1">
        <BlogsDirectory posts={posts} categories={categories} />
      </main>
      <StorefrontFooter />
    </div>
  );
}
