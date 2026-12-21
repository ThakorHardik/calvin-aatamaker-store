import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, ChevronRight, Clock, User } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import StorefrontHeader from "@/components/storefront-header";
import StorefrontFooter from "@/components/storefront-footer";
import { formatBlogDate, type BlogPost } from "@/lib/blogs";
import {
  ReadingProgressBar,
  ShareArticleButtons,
} from "@/components/storefront/blog-article-actions";

export const dynamic = "force-dynamic";

async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("blog_posts")
      .select("*, category:blog_categories(id, name, slug)")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    return (data as BlogPost | null) || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) {
    return {
      title: "Article Not Found | CALVIN AATAMAKER",
    };
  }
  const title = post.seo_title?.trim() || `${post.title} | CALVIN Journal`;
  const description =
    post.seo_description?.trim() ||
    post.excerpt?.trim() ||
    "Read the latest flour mill guide and kitchen story from CALVIN AATAMAKER.";
  const ogImage = post.og_image_url || post.cover_image_url || undefined;

  return {
    title,
    description,
    alternates: {
      canonical: `/blogs/${post.slug}`,
    },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: post.published_at || undefined,
      authors: [post.author_name],
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

function sanitizeArticleHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/on\w+="[^"]*"/gi, "")
    .replace(/on\w+='[^']*'/gi, "")
    .replace(/javascript:/gi, "");
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);

  if (!post) {
    notFound();
  }

  let relatedPosts: BlogPost[] = [];
  let prevPost: { slug: string; title: string } | null = null;
  let nextPost: { slug: string; title: string } | null = null;
  try {
    const supabase = await createClient();
    const [{ data }, { data: allPublished }] = await Promise.all([
      supabase
        .from("blog_posts")
        .select("*, category:blog_categories(id, name, slug)")
        .eq("status", "published")
        .neq("id", post.id)
        .order("published_at", { ascending: false })
        .limit(3),
      supabase
        .from("blog_posts")
        .select("id, slug, title, published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false }),
    ]);
    if (Array.isArray(data)) relatedPosts = data as BlogPost[];
    if (Array.isArray(allPublished)) {
      const idx = allPublished.findIndex((p) => p.id === post.id);
      if (idx > 0) nextPost = allPublished[idx - 1];
      if (idx >= 0 && idx < allPublished.length - 1) prevPost = allPublished[idx + 1];
    }
  } catch {
    // ignore
  }

  const safeHtml = sanitizeArticleHtml(post.content || "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt || post.seo_description || "",
    image: post.cover_image_url ? [post.cover_image_url] : undefined,
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at,
    author: {
      "@type": "Person",
      name: post.author_name,
    },
  };

  return (
    <div className="bg-[#FAF8F4] min-h-screen flex flex-col">
      <StorefrontHeader />
      <ReadingProgressBar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#6D746F] mb-6"
        >
          <Link href="/" className="hover:text-[#1E2420]">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/blogs" className="hover:text-[#1E2420]">
            Blogs
          </Link>
          {post.category?.name && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-[#8E6F4E] font-medium">
                {post.category.name}
              </span>
            </>
          )}
        </nav>

        {/* Header */}
        <header>
          {post.category?.name && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C82026]">
              {post.category.name}
            </p>
          )}
          <h1 className="mt-2.5 text-3xl sm:text-5xl font-semibold tracking-tight text-[#1E2420] leading-[1.15]">
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mt-4 text-lg sm:text-xl text-[#5A625C] leading-relaxed">
              {post.excerpt}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[#E5E0D8] py-4">
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#5A625C]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1E2420]">
                <User className="h-4 w-4 text-[#8E6F4E]" />
                {post.author_name}
              </span>
              {post.published_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#8E6F4E]" />
                  {formatBlogDate(post.published_at)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#8E6F4E]" />
                {post.reading_time_minutes} min read
              </span>
            </div>

            <ShareArticleButtons title={post.title} />
          </div>
        </header>

        {/* Featured Image */}
        {post.cover_image_url && (
          <figure className="mt-8 overflow-hidden rounded-2xl border border-[#E5E0D8] bg-[#EFECE4]">
            <img
              src={post.cover_image_url}
              alt={post.cover_image_alt || post.title}
              className="w-full max-h-[520px] object-cover"
            />
          </figure>
        )}

        {/* Article Content */}
        <div
          className="mt-10 text-[#2A302C] text-base sm:text-lg leading-[1.8] space-y-6
            [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:sm:text-3xl [&_h2]:font-semibold [&_h2]:text-[#1E2420]
            [&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#1E2420]
            [&_p]:leading-[1.8]
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2
            [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2
            [&_blockquote]:border-l-4 [&_blockquote]:border-[#C82026] [&_blockquote]:bg-white [&_blockquote]:px-5 [&_blockquote]:py-3 [&_blockquote]:italic [&_blockquote]:text-[#424944]
            [&_a]:text-[#C82026] [&_a]:underline [&_a]:underline-offset-2
            [&_img]:rounded-xl [&_img]:border [&_img]:border-[#E5E0D8] [&_img]:my-6"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />

        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#E5E0D8] bg-white px-3 py-1 text-xs font-medium text-[#5A5A5A]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Back to Blogs */}
        <div className="mt-12 pt-8 border-t border-[#E5E0D8] flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 rounded-full border border-[#1E2420] px-5 py-2.5 text-sm font-medium text-[#1E2420] transition hover:bg-[#1E2420] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Blogs
          </Link>
          <ShareArticleButtons title={post.title} />
        </div>

        {(prevPost || nextPost) && (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prevPost ? (
              <Link
                href={`/blogs/${prevPost.slug}`}
                className="group rounded-2xl border border-[#E5E0D8] bg-white p-4 transition hover:border-[#C82026]/40"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D746F]">
                  ← Previous Article
                </span>
                <p className="mt-1 text-sm font-semibold text-[#1E2420] group-hover:text-[#C82026] line-clamp-1">
                  {prevPost.title}
                </p>
              </Link>
            ) : (
              <div />
            )}
            {nextPost && (
              <Link
                href={`/blogs/${nextPost.slug}`}
                className="group rounded-2xl border border-[#E5E0D8] bg-white p-4 text-right transition hover:border-[#C82026]/40"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6D746F]">
                  Next Article →
                </span>
                <p className="mt-1 text-sm font-semibold text-[#1E2420] group-hover:text-[#C82026] line-clamp-1">
                  {nextPost.title}
                </p>
              </Link>
            )}
          </div>
        )}
      </article>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section className="border-t border-[#E5E0D8] bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-semibold text-[#1E2420] mb-8">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/blogs/${rel.slug}`}
                  className="group flex flex-col rounded-2xl border border-[#E5E0D8] bg-[#FAF8F4] overflow-hidden transition hover:border-[#C82026]/40 hover:shadow-md"
                >
                  <div className="aspect-[16/10] bg-[#EFECE4] overflow-hidden">
                    {rel.cover_image_url ? (
                      <img
                        src={rel.cover_image_url}
                        alt={rel.cover_image_alt || rel.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#8E6F4E]">
                        <BookOpen className="h-8 w-8 opacity-40" />
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E6F4E]">
                        {rel.category?.name || "Journal"}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold text-[#1E2420] group-hover:text-[#C82026] line-clamp-2">
                        {rel.title}
                      </h3>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1E2420]">
                      Read Article
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <StorefrontFooter />
    </div>
  );
}
