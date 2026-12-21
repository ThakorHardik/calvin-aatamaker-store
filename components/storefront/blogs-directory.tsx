"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Calendar, Clock, Search } from "lucide-react";
import { formatBlogDate, type BlogCategory, type BlogPost } from "@/lib/blogs";

const PAGE_SIZE = 6;

export default function BlogsDirectory({
  posts,
  categories,
}: {
  posts: BlogPost[];
  categories: BlogCategory[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const featuredPosts = useMemo(
    () => posts.filter((p) => p.is_featured),
    [posts]
  );

  const heroPost = featuredPosts[0] || posts[0] || null;
  const secondaryFeatured = featuredPosts.slice(1, 3);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== "all" && post.category?.slug !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${post.title} ${post.excerpt || ""} ${post.author_name} ${
          post.category?.name || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, selectedCategory, searchQuery]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredPosts.length;

  return (
    <div className="bg-[#FAF8F4] min-h-screen">
      {/* Editorial Hero */}
      <section className="border-b border-[#E8E2D9] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C82026]">
              CALVIN JOURNAL
            </p>
            <h1 className="mt-2.5 text-3xl sm:text-5xl font-semibold tracking-tight text-[#1E2420]">
              Stories, Guides &amp; Kitchen Wisdom
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[#5A625C] leading-relaxed">
              Explore practical flour mill guides, fresh-milling nutrition, and
              thoughtful home-kitchen insights from the CALVIN team.
            </p>
          </div>

          {heroPost && (
            <article className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl border border-[#E5E0D8] bg-[#FAF8F4] overflow-hidden">
              <div className="lg:col-span-7 bg-[#EFECE4] aspect-[16/10] w-full overflow-hidden">
                {heroPost.cover_image_url ? (
                  <img
                    src={heroPost.cover_image_url}
                    alt={heroPost.cover_image_alt || heroPost.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#8E6F4E]">
                    <BookOpen className="h-12 w-12 opacity-40" />
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E6F4E]">
                    <span>{heroPost.category?.name || "Featured Story"}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {heroPost.reading_time_minutes} min read
                    </span>
                  </div>

                  <h2 className="mt-3 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E2420] leading-snug">
                    {heroPost.title}
                  </h2>

                  {heroPost.excerpt && (
                    <p className="mt-3 text-sm sm:text-base text-[#5A625C] leading-relaxed line-clamp-3">
                      {heroPost.excerpt}
                    </p>
                  )}

                  {heroPost.published_at && (
                    <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#6D746F]">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatBlogDate(heroPost.published_at)}
                    </p>
                  )}
                </div>

                <div>
                  <Link
                    href={`/blogs/${heroPost.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1E2420] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#C82026]"
                  >
                    Read Article
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          )}
        </div>
      </section>

      {/* Secondary Featured Articles */}
      {secondaryFeatured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8E6F4E] mb-5">
            Featured Reads
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {secondaryFeatured.map((post) => (
              <Link
                key={post.id}
                href={`/blogs/${post.slug}`}
                className="group grid grid-cols-1 sm:grid-cols-12 rounded-2xl border border-[#E5E0D8] bg-white overflow-hidden transition hover:border-[#C82026]/40 hover:shadow-md"
              >
                <div className="sm:col-span-5 bg-[#EFECE4] aspect-[4/3] sm:aspect-auto overflow-hidden">
                  {post.cover_image_url ? (
                    <img
                      src={post.cover_image_url}
                      alt={post.cover_image_alt || post.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full min-h-[160px] w-full items-center justify-center text-[#8E6F4E]">
                      <BookOpen className="h-8 w-8 opacity-40" />
                    </div>
                  )}
                </div>
                <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E6F4E]">
                      {post.category?.name || "Journal"}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold text-[#1E2420] group-hover:text-[#C82026] transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    {post.excerpt && (
                      <p className="mt-2 text-sm text-[#5A625C] line-clamp-2">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-xs text-[#6D746F]">
                    <span>{formatBlogDate(post.published_at)}</span>
                    <span>•</span>
                    <span>{post.reading_time_minutes} min read</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar & All Articles */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-8 border-b border-[#E5E0D8]">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                selectedCategory === "all"
                  ? "bg-[#1E2420] text-white"
                  : "bg-white border border-[#DCD5CA] text-[#424944] hover:border-[#1E2420]"
              }`}
            >
              All Articles
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat.slug
                    ? "bg-[#1E2420] text-white"
                    : "bg-white border border-[#DCD5CA] text-[#424944] hover:border-[#1E2420]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A817C]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search articles..."
              aria-label="Search articles"
              className="w-full rounded-full border border-[#DCD5CA] bg-white pl-10 pr-4 py-2 text-sm text-[#1E2420] placeholder:text-[#8A918C] focus:border-[#1E2420] focus:outline-none"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {visiblePosts.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#E5E0D8] bg-white p-10 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-[#8E6F4E]/60" />
            <h3 className="mt-3 text-lg font-semibold text-[#1E2420]">
              No articles found
            </h3>
            <p className="mt-1.5 text-sm text-[#5A625C]">
              {posts.length === 0
                ? "New editorial stories and flour mill guides are coming soon."
                : "Try adjusting your category filter or search query."}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {visiblePosts.map((post) => (
                <article
                  key={post.id}
                  className="group flex flex-col rounded-2xl border border-[#E5E0D8] bg-white overflow-hidden transition hover:border-[#C82026]/40 hover:shadow-md"
                >
                  <Link
                    href={`/blogs/${post.slug}`}
                    className="block aspect-[16/10] bg-[#EFECE4] overflow-hidden"
                  >
                    {post.cover_image_url ? (
                      <img
                        src={post.cover_image_url}
                        alt={post.cover_image_alt || post.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#8E6F4E]">
                        <BookOpen className="h-9 w-9 opacity-40" />
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E6F4E]">
                        <span>{post.category?.name || "Journal"}</span>
                        <span>{post.reading_time_minutes} min read</span>
                      </div>
                      <Link href={`/blogs/${post.slug}`}>
                        <h3 className="mt-2.5 text-xl font-semibold text-[#1E2420] group-hover:text-[#C82026] transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                      </Link>
                      {post.excerpt && (
                        <p className="mt-2.5 text-sm text-[#5A625C] leading-relaxed line-clamp-3">
                          {post.excerpt}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#F0ECE4] flex items-center justify-between text-xs text-[#6D746F]">
                      <span>
                        {post.author_name}
                        {post.published_at ? ` · ${formatBlogDate(post.published_at)}` : ""}
                      </span>
                      <Link
                        href={`/blogs/${post.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#1E2420] group-hover:text-[#C82026]"
                      >
                        Read More
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {hasMore && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#1E2420] bg-white px-7 py-3 text-sm font-medium text-[#1E2420] transition hover:bg-[#1E2420] hover:text-white"
                >
                  Load More Articles
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
