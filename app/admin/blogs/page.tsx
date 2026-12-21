"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bold,
  BookOpen,
  Edit3,
  ExternalLink,
  Eye,
  FolderPlus,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Plus,
  Quote,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ImageFieldWithUpload } from "@/components/admin/hero-studio-utils";
import {
  estimateReadingTime,
  formatBlogDate,
  slugifyBlog,
  type BlogCategory,
  type BlogPost,
} from "@/lib/blogs";

type PostFormState = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url: string;
  cover_image_alt: string;
  author_name: string;
  category_id: string;
  status: "draft" | "published" | "archived";
  is_featured: boolean;
  published_at: string;
  seo_title: string;
  seo_description: string;
  og_image_url: string;
  tagsInput: string;
};

const EMPTY_FORM: PostFormState = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image_url: "",
  cover_image_alt: "",
  author_name: "CALVIN Editorial",
  category_id: "",
  status: "draft",
  is_featured: false,
  published_at: "",
  seo_title: "",
  seo_description: "",
  og_image_url: "",
  tagsInput: "",
};

export default function AdminBlogsPage() {
  const supabase = useMemo(() => createClient(), []);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"latest" | "oldest">("latest");

  // Editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setRawForm] = useState<PostFormState>(EMPTY_FORM);
  const setForm: typeof setRawForm = (updater) => {
    setIsDirty(true);
    setRawForm(updater);
  };

  // Category modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState<{
    id?: string;
    name: string;
    slug: string;
    description: string;
  }>({ name: "", slug: "", description: "" });
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!editorOpen || !isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editorOpen, isDirty]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [{ data: catData, error: catErr }, { data: postData, error: postErr }] =
        await Promise.all([
          supabase
            .from("blog_categories")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true }),
          supabase
            .from("blog_posts")
            .select("*, category:blog_categories(id, name, slug)")
            .order("created_at", { ascending: false }),
        ]);

      if (catErr) throw catErr;
      if (postErr) throw postErr;

      setCategories((catData as BlogCategory[]) || []);
      setPosts((postData as BlogPost[]) || []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to load blog data. Ensure the blog_posts migration has been applied."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const total = posts.length;
    const published = posts.filter((p) => p.status === "published").length;
    const drafts = total - published;
    const featured = posts.filter((p) => p.is_featured).length;
    return { total, published, drafts, featured };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.slug} ${p.author_name} ${
          p.category?.name || ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortOrder === "oldest") {
      return [...list].reverse();
    }
    return list;
  }, [posts, statusFilter, categoryFilter, searchQuery, sortOrder]);

  const handleCloseEditor = () => {
    if (
      isDirty &&
      !window.confirm(
        "You have unsaved changes. Discard them and close the editor?"
      )
    ) {
      return;
    }
    setIsDirty(false);
    setEditorOpen(false);
  };

  const openNewPost = () => {
    setRawForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || "",
      published_at: new Date().toISOString().slice(0, 16),
    });
    setIsDirty(false);
    setSlugTouched(false);
    setPreviewMode(false);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditPost = (post: BlogPost) => {
    setRawForm({
      id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt || "",
      content: post.content || "",
      cover_image_url: post.cover_image_url || "",
      cover_image_alt: post.cover_image_alt || "",
      author_name: post.author_name || "CALVIN Editorial",
      category_id: post.category_id || "",
      status: post.status,
      is_featured: post.is_featured,
      published_at: post.published_at
        ? new Date(post.published_at).toISOString().slice(0, 16)
        : "",
      seo_title: post.seo_title || "",
      seo_description: post.seo_description || "",
      og_image_url: post.og_image_url || "",
      tagsInput: Array.isArray(post.tags) ? post.tags.join(", ") : "",
    });
    setSlugTouched(true);
    setPreviewMode(false);
    setFormError(null);
    setEditorOpen(true);
  };

  const insertFormatting = (prefix: string, suffix = "", placeholder = "text") => {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = form.content.slice(start, end) || placeholder;
    const next =
      form.content.slice(0, start) +
      prefix +
      selected +
      suffix +
      form.content.slice(end);
    setForm((prev) => ({ ...prev, content: next }));
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const revalidateBlogPaths = async (slug?: string) => {
    try {
      const paths = ["/blogs"];
      if (slug) paths.push(`/blogs/${slug}`);
      await fetch("/api/admin/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paths }),
      });
    } catch {
      // Non-blocking revalidation
    }
  };

  const handleSavePost = async (targetStatus?: "draft" | "published" | "archived") => {
    setFormError(null);
    const title = form.title.trim();
    const slug = slugifyBlog(form.slug || title);
    if (!title) {
      setFormError("Blog title is required.");
      return;
    }
    if (!slug) {
      setFormError("A valid URL slug is required.");
      return;
    }
    const duplicate = posts.find((p) => p.slug === slug && p.id !== form.id);
    if (duplicate) {
      setFormError(`Slug "${slug}" is already in use by another article.`);
      return;
    }

    const finalStatus = targetStatus || form.status;
    const readingTime = estimateReadingTime(form.content);
    const publishedAt =
      finalStatus === "published"
        ? form.published_at
          ? new Date(form.published_at).toISOString()
          : new Date().toISOString()
        : form.published_at
          ? new Date(form.published_at).toISOString()
          : null;

    const payload = {
      title,
      slug,
      excerpt: form.excerpt.trim() || null,
      content: form.content,
      cover_image_url: form.cover_image_url.trim() || null,
      cover_image_alt: form.cover_image_alt.trim() || null,
      author_name: form.author_name.trim() || "CALVIN Editorial",
      category_id: form.category_id || null,
      status: finalStatus,
      is_featured: form.is_featured,
      published_at: publishedAt,
      reading_time_minutes: readingTime,
      seo_title: form.seo_title.trim() || null,
      seo_description: form.seo_description.trim() || null,
      og_image_url: form.og_image_url.trim() || null,
      tags: form.tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      updated_at: new Date().toISOString(),
    };

    if (saving) return;
    setSaving(true);
    try {
      if (form.id) {
        const { error } = await supabase
          .from("blog_posts")
          .update(payload)
          .eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blog_posts").insert(payload);
        if (error) throw error;
      }
      setIsDirty(false);
      setEditorOpen(false);
      await revalidateBlogPaths(slug);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save article."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = async (post: BlogPost) => {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    try {
      const { error } = await supabase.from("blog_posts").delete().eq("id", post.id);
      if (error) throw error;
      await revalidateBlogPaths(post.slug);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete article.");
    }
  };

  const handleQuickStatusChange = async (
    post: BlogPost,
    nextStatus: "draft" | "published" | "archived"
  ) => {
    try {
      const { error } = await supabase
        .from("blog_posts")
        .update({
          status: nextStatus,
          published_at:
            nextStatus === "published"
              ? post.published_at || new Date().toISOString()
              : post.published_at,
          updated_at: new Date().toISOString(),
        })
        .eq("id", post.id);
      if (error) throw error;
      await revalidateBlogPaths(post.slug);
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleDuplicatePost = async (post: BlogPost) => {
    try {
      const copySlug = `${post.slug}-copy-${Date.now().toString().slice(-4)}`;
      const { error } = await supabase.from("blog_posts").insert({
        title: `${post.title} (Copy)`,
        slug: copySlug,
        excerpt: post.excerpt,
        content: post.content,
        cover_image_url: post.cover_image_url,
        cover_image_alt: post.cover_image_alt,
        author_name: post.author_name,
        category_id: post.category_id,
        status: "draft",
        is_featured: false,
        published_at: null,
        reading_time_minutes: post.reading_time_minutes,
        seo_title: post.seo_title,
        seo_description: post.seo_description,
        og_image_url: post.og_image_url,
        tags: Array.isArray(post.tags) ? post.tags : [],
      });
      if (error) throw error;
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to duplicate article.");
    }
  };

  const handleSaveCategory = async () => {
    setCatError(null);
    const name = catForm.name.trim();
    const slug = slugifyBlog(catForm.slug || name);
    if (!name || !slug) {
      setCatError("Category name and slug are required.");
      return;
    }
    setCatSaving(true);
    try {
      if (catForm.id) {
        const { error } = await supabase
          .from("blog_categories")
          .update({
            name,
            slug,
            description: catForm.description.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", catForm.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("blog_categories").insert({
          name,
          slug,
          description: catForm.description.trim() || null,
        });
        if (error) throw error;
      }
      setCatForm({ name: "", slug: "", description: "" });
      await loadData();
    } catch (err) {
      setCatError(err instanceof Error ? err.message : "Failed to save category.");
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: BlogCategory) => {
    const usedCount = posts.filter((p) => p.category_id === cat.id).length;
    if (usedCount > 0) {
      alert(
        `Cannot delete "${cat.name}" because ${usedCount} article(s) use it. Reassign those articles first.`
      );
      return;
    }
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const { error } = await supabase
        .from("blog_categories")
        .delete()
        .eq("id", cat.id);
      if (error) throw error;
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete category.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Blog Management</h1>
          <p className="text-sm text-slate-500">
            Create, edit, publish, and organize CALVIN Journal articles and categories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setCatForm({ name: "", slug: "", description: "" });
              setCatError(null);
              setCatModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <FolderPlus className="h-4 w-4" />
            Manage Categories
          </button>
          <button
            type="button"
            onClick={openNewPost}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Create New Blog
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {errorMsg}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Articles", value: stats.total },
          { label: "Published", value: stats.published },
          { label: "Drafts", value: stats.drafts },
          { label: "Featured", value: stats.featured },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {s.label}
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles by title, slug, or author..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | "published" | "draft")}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "latest" | "oldest")}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="latest">Latest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Articles List */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading articles...
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="p-10 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              No blog articles found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Create your first article to publish on CALVIN Journal.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredPosts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 hover:bg-slate-50/70"
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  {post.cover_image_url ? (
                    <img
                      src={post.cover_image_url}
                      alt={post.title}
                      className="h-14 w-20 rounded-lg object-cover bg-slate-100 shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-20 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <BookOpen className="h-5 w-5 text-slate-400" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          post.status === "published"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {post.status === "published" ? "Published" : "Draft"}
                      </span>
                      {post.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
                          <Sparkles className="h-3 w-3" />
                          Featured
                        </span>
                      )}
                      {post.category?.name && (
                        <span className="text-xs text-slate-500">
                          {post.category.name}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-slate-900 truncate">
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      /{post.slug} · {post.author_name}
                      {post.published_at ? ` · ${formatBlogDate(post.published_at)}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {post.status === "published" && (
                    <Link
                      href={`/blogs/${post.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </Link>
                  )}
                  {post.status !== "published" ? (
                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange(post, "published")}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                    >
                      Publish
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange(post, "draft")}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50"
                    >
                      Unpublish
                    </button>
                  )}
                  {post.status !== "archived" && (
                    <button
                      type="button"
                      onClick={() => handleQuickStatusChange(post, "archived")}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Archive
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDuplicatePost(post)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditPost(post)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(post)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Blog Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900">
                {form.id ? "Edit Article" : "Create New Article"}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {previewMode ? "Back to Editor" : "Preview"}
                </button>
                <button
                  type="button"
                  onClick={handleCloseEditor}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-y-auto p-6 space-y-6">
              {formError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  {formError}
                </div>
              )}

              {previewMode ? (
                <div className="space-y-4">
                  {form.cover_image_url && (
                    <img
                      src={form.cover_image_url}
                      alt={form.cover_image_alt || form.title}
                      className="w-full max-h-80 object-cover rounded-xl"
                    />
                  )}
                  <h1 className="text-3xl font-bold text-slate-900">
                    {form.title || "Untitled Article"}
                  </h1>
                  {form.excerpt && (
                    <p className="text-base text-slate-600">{form.excerpt}</p>
                  )}
                  <div
                    className="prose max-w-none text-slate-800 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-red-600 [&_blockquote]:pl-4 [&_blockquote]:italic"
                    dangerouslySetInnerHTML={{ __html: form.content }}
                  />
                </div>
              ) : (
                <>
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) => {
                          const title = e.target.value;
                          setForm((prev) => ({
                            ...prev,
                            title,
                            slug: slugTouched ? prev.slug : slugifyBlog(title),
                          }));
                        }}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        placeholder="e.g. How to Choose the Right Domestic Flour Mill"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        URL Slug *
                      </label>
                      <input
                        type="text"
                        value={form.slug}
                        onChange={(e) => {
                          setSlugTouched(true);
                          setForm((prev) => ({
                            ...prev,
                            slug: slugifyBlog(e.target.value),
                          }));
                        }}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        placeholder="choose-right-domestic-flour-mill"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={form.category_id}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, category_id: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="">Uncategorized</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Author
                      </label>
                      <input
                        type="text"
                        value={form.author_name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, author_name: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Publication Date
                      </label>
                      <input
                        type="datetime-local"
                        value={form.published_at}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, published_at: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Short Excerpt
                      </label>
                      <textarea
                        rows={2}
                        value={form.excerpt}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        placeholder="Brief summary shown on the Blogs listing page..."
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <ImageFieldWithUpload
                        label="Featured Cover Image"
                        value={form.cover_image_url}
                        onChange={(url) =>
                          setForm((prev) => ({ ...prev, cover_image_url: url }))
                        }
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Cover Image Alt Text
                      </label>
                      <input
                        type="text"
                        value={form.cover_image_alt}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, cover_image_alt: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* Rich Text Content */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label className="text-xs font-semibold text-slate-700">
                        Article Content (HTML / Rich Formatting)
                      </label>
                      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                        <button
                          type="button"
                          onClick={() => insertFormatting("<h2>", "</h2>", "Heading")}
                          title="Heading 2"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <Heading2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting("<h3>", "</h3>", "Subheading")}
                          title="Heading 3"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <Heading3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting("<strong>", "</strong>", "bold")}
                          title="Bold"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <Bold className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => insertFormatting("<em>", "</em>", "italic")}
                          title="Italic"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <Italic className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertFormatting("<ul>\n  <li>", "</li>\n</ul>", "List item")
                          }
                          title="Bullet List"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <List className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertFormatting("<ol>\n  <li>", "</li>\n</ol>", "Step 1")
                          }
                          title="Numbered List"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <ListOrdered className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertFormatting("<blockquote>", "</blockquote>", "Quote")
                          }
                          title="Blockquote"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <Quote className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertFormatting('<a href="https://">', "</a>", "link text")
                          }
                          title="Link"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertFormatting('<img src="', '" alt="Article image" />', "https://")
                          }
                          title="Inline Image"
                          className="rounded p-1.5 hover:bg-white"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <textarea
                      ref={contentRef}
                      rows={10}
                      value={form.content}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, content: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                      placeholder="<p>Write your article content here...</p>"
                    />
                  </div>

                  {/* Featured & SEO */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="sm:col-span-2 flex items-center justify-between">
                      <label className="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.is_featured}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              is_featured: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-slate-300"
                        />
                        Mark as Featured Article
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tags (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={form.tagsInput}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, tagsInput: e.target.value }))
                        }
                        placeholder="e.g. flour mill, nutrition, recipes"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        SEO Title
                      </label>
                      <input
                        type="text"
                        value={form.seo_title}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, seo_title: e.target.value }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        SEO Description
                      </label>
                      <input
                        type="text"
                        value={form.seo_description}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            seo_description: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSavePost("draft")}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {form.status === "published" ? "Unpublish (Save Draft)" : "Save Draft"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSavePost("published")}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Publish Article"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Categories Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900">
                Manage Blog Categories
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {catError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {catError}
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  {catForm.id ? "Edit Category" : "Add Category"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Category name"
                    value={catForm.name}
                    onChange={(e) =>
                      setCatForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                        slug: prev.id ? prev.slug : slugifyBlog(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="category-slug"
                    value={catForm.slug}
                    onChange={(e) =>
                      setCatForm((prev) => ({
                        ...prev,
                        slug: slugifyBlog(e.target.value),
                      }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  {catForm.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setCatForm({ name: "", slug: "", description: "" })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={catSaving}
                    onClick={handleSaveCategory}
                    className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {catSaving ? "Saving..." : catForm.id ? "Update Category" : "Add Category"}
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                {categories.length === 0 ? (
                  <p className="p-4 text-xs text-slate-500 text-center">
                    No categories yet.
                  </p>
                ) : (
                  categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between px-4 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {cat.name}
                        </p>
                        <p className="text-xs text-slate-500">/{cat.slug}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCatForm({
                              id: cat.id,
                              name: cat.name,
                              slug: cat.slug,
                              description: cat.description || "",
                            })
                          }
                          className="text-xs font-medium text-slate-700 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
