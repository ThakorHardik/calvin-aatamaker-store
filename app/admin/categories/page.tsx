"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import {
  Layers,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Upload,
  Package,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  ExternalLink,
  X,
  Search,
  ChevronRight,
  ChevronDown,
  FolderTree,
  GripVertical,
  FolderPlus,
  ArrowRightLeft,
  AlertTriangle,
  Archive,
  ChevronsDownUp,
  ChevronsUpDown,
} from "lucide-react";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminDialog } from "@/components/admin/admin-dialog";
import { AdminToast } from "@/components/admin/admin-toast";

type Category = {
  id: string;
  parent_id?: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  sort_order: number;
  is_active: boolean;
  seo_title?: string | null;
  seo_description?: string | null;
  created_at: string;
  product_count?: number;
  show_on_homepage?: boolean;
};

type RawProductImage = {
  storage_path: string;
  is_primary?: boolean | null;
};

type RawProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  price: number | string | null;
  stock_quantity: number | string | null;
  is_active: boolean;
  category_id: string | null;
  product_images?: RawProductImage[] | null;
};

type ProductSimple = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  price: number;
  stock_quantity: number;
  category_id: string | null;
  image?: string | null;
};

type CategoryFormState = {
  parent_id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  show_on_homepage: boolean;
  seo_title: string;
  seo_description: string;
};

const defaultForm: CategoryFormState = {
  parent_id: "",
  name: "",
  slug: "",
  description: "",
  sort_order: 1,
  is_active: true,
  show_on_homepage: true,
  seo_title: "",
  seo_description: "",
};

function getDescendantIds(rootId: string, list: Category[]): Set<string> {
  const result = new Set<string>();
  const queue = [rootId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const item of list) {
      if (item.parent_id === curr && !result.has(item.id)) {
        result.add(item.id);
        queue.push(item.id);
      }
    }
  }
  return result;
}

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function sortSiblingCategories(list: Category[]): Category[] {
  return [...list].sort((a, b) => {
    const orderDiff = (a.sort_order ?? 0) - (b.sort_order ?? 0);
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name);
  });
}

type FlatTreeOption = {
  category: Category;
  depth: number;
};

function buildParentSelectOptions(
  list: Category[],
  excludedIds: Set<string>
): FlatTreeOption[] {
  const byParent = new Map<string | null, Category[]>();
  for (const cat of list) {
    if (excludedIds.has(cat.id)) continue;
    const key = cat.parent_id || null;
    const arr = byParent.get(key) || [];
    arr.push(cat);
    byParent.set(key, arr);
  }

  const result: FlatTreeOption[] = [];
  function walk(parentId: string | null, depth: number) {
    const children = sortSiblingCategories(byParent.get(parentId) || []);
    for (const child of children) {
      result.push({ category: child, depth });
      walk(child.id, depth + 1);
    }
  }
  walk(null, 0);
  return result;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [allProducts, setAllProducts] = useState<ProductSimple[]>([]);
  const [hiddenFromHomepage, setHiddenFromHomepage] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{
    message: string;
    variant: "success" | "error" | "info";
  } | null>(null);

  // Drag & Drop State (scoped to siblings with matching parent_id)
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  // Category Create / Edit Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState<CategoryFormState>(defaultForm);
  const [showAdvancedSeo, setShowAdvancedSeo] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Manage Assigned Products Dialog State
  const [managingCategory, setManagingCategory] = useState<Category | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [updatingProduct, setUpdatingProduct] = useState<string | null>(null);

  // Move / Reassign Parent Dialog State
  const [moveModalCategory, setMoveModalCategory] = useState<Category | null>(null);
  const [moveTargetParentId, setMoveTargetParentId] = useState<string>("");
  const [movingCategory, setMovingCategory] = useState(false);

  // Delete Confirmation Dialog State
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, prodRes, secRes] = await Promise.all([
        supabase
          .from("categories")
          .select("*")
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
        supabase
          .from("products")
          .select(
            "id, name, slug, sku, price, stock_quantity, category_id, product_images(storage_path, is_primary)"
          ),
        supabase
          .from("homepage_sections")
          .select("content")
          .eq("section_key", "category_showcase")
          .maybeSingle(),
      ]);

      if (catRes.error) {
        setToast({
          message: `Could not load categories: ${catRes.error.message}`,
          variant: "error",
        });
        setLoading(false);
        return;
      }

      const hiddenIds: string[] = Array.isArray(
        secRes.data?.content?.hidden_category_ids
      )
        ? (secRes.data.content.hidden_category_ids as string[])
        : [];
      setHiddenFromHomepage(hiddenIds);

      const rawProducts = (prodRes.data || []) as unknown as RawProductRow[];
      const mappedProds: ProductSimple[] = rawProducts.map((p) => {
        const primaryImg =
          p.product_images?.find((img) => img.is_primary) ||
          p.product_images?.[0];
        const rawPath = primaryImg?.storage_path;
        let imgUrl = null;
        if (rawPath) {
          imgUrl = /^https?:\/\//i.test(rawPath)
            ? rawPath
            : supabase.storage
                .from("product-media")
                .getPublicUrl(rawPath.replace(/^product-media\//, "")).data
                .publicUrl;
        }
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          price: Number(p.price) || 0,
          stock_quantity: Number(p.stock_quantity) || 0,
          category_id: p.category_id,
          image: imgUrl,
        };
      });
      setAllProducts(mappedProds);

      const productCounts: Record<string, number> = {};
      mappedProds.forEach((p) => {
        if (p.category_id) {
          productCounts[p.category_id] =
            (productCounts[p.category_id] || 0) + 1;
        }
      });

      const enriched: Category[] = (catRes.data || []).map((c) => ({
        ...c,
        product_count: productCounts[c.id] || 0,
        show_on_homepage: !hiddenIds.includes(c.id),
      }));

      setCategories(enriched);

      // Default-expand main categories that have children on first load
      setExpandedIds((prev) => {
        if (prev.size > 0) return prev;
        const parentsWithKids = new Set<string>();
        for (const c of enriched) {
          if (c.parent_id) parentsWithKids.add(c.parent_id);
        }
        return parentsWithKids;
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Error loading categories";
      setToast({ message: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  // Group categories by parent_id
  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, Category[]>();
    const validIds = new Set(categories.map((c) => c.id));
    for (const cat of categories) {
      // If parent_id points to a missing row, treat as top-level so it's never hidden
      const key = cat.parent_id && validIds.has(cat.parent_id) ? cat.parent_id : null;
      const arr = map.get(key) || [];
      arr.push(cat);
      map.set(key, arr);
    }
    for (const [k, arr] of map.entries()) {
      map.set(k, sortSiblingCategories(arr));
    }
    return map;
  }, [categories]);

  const mainCategories = useMemo(
    () => childrenByParent.get(null) || [],
    [childrenByParent]
  );

  // Search filtering: keep matching categories AND their ancestors so hierarchy stays intact
  const visibleCategoryIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const byId = new Map(categories.map((c) => [c.id, c]));
    const visible = new Set<string>();
    for (const cat of categories) {
      if (
        cat.name.toLowerCase().includes(q) ||
        cat.slug.toLowerCase().includes(q)
      ) {
        visible.add(cat.id);
        let currParent = cat.parent_id;
        while (currParent && byId.has(currParent)) {
          visible.add(currParent);
          currParent = byId.get(currParent)?.parent_id;
        }
      }
    }
    return visible;
  }, [categories, search]);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function expandAll() {
    const allParents = new Set<string>();
    for (const c of categories) {
      if (c.parent_id) allParents.add(c.parent_id);
    }
    setExpandedIds(allParents);
  }

  function collapseAll() {
    setExpandedIds(new Set());
  }

  function handleOpenCreate(presetParentId = "") {
    setEditingCategory(null);
    const siblings = childrenByParent.get(presetParentId || null) || [];
    setFormData({
      ...defaultForm,
      parent_id: presetParentId,
      sort_order: siblings.length + 1,
    });
    setShowAdvancedSeo(false);
    setImageFile(null);
    setImagePreview(null);
    setIsDialogOpen(true);
  }

  function handleOpenEdit(cat: Category) {
    setEditingCategory(cat);
    setFormData({
      parent_id: cat.parent_id || "",
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      sort_order: cat.sort_order,
      is_active: cat.is_active,
      show_on_homepage: !hiddenFromHomepage.includes(cat.id),
      seo_title: cat.seo_title || "",
      seo_description: cat.seo_description || "",
    });
    setShowAdvancedSeo(Boolean(cat.seo_title || cat.seo_description));
    setImageFile(null);
    if (cat.image_path) {
      const cleanPath = cat.image_path.replace(/^product-media\//, "");
      const url = /^https?:\/\//i.test(cat.image_path)
        ? cat.image_path
        : supabase.storage.from("product-media").getPublicUrl(cleanPath).data
            .publicUrl;
      setImagePreview(url);
    } else {
      setImagePreview(null);
    }
    setIsDialogOpen(true);
  }

  function handleNameChange(name: string) {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: editingCategory ? prev.slug : slugify(name),
    }));
  }

  async function handleSaveCategory(e: FormEvent) {
    e.preventDefault();
    if (!formData.name.trim() || !formData.slug.trim()) {
      setToast({
        message: "Category name and URL slug are required.",
        variant: "error",
      });
      return;
    }

    const normalizedSlug = slugify(formData.slug);
    const duplicateSlug = categories.find(
      (c) =>
        c.slug.toLowerCase() === normalizedSlug &&
        (!editingCategory || c.id !== editingCategory.id)
    );
    if (duplicateSlug) {
      setToast({
        message: `Slug "/${normalizedSlug}" is already used by "${duplicateSlug.name}". Please choose a unique slug.`,
        variant: "error",
      });
      return;
    }

    if (editingCategory && formData.parent_id) {
      if (formData.parent_id === editingCategory.id) {
        setToast({
          message: "A category cannot be its own parent.",
          variant: "error",
        });
        return;
      }
      const descendants = getDescendantIds(editingCategory.id, categories);
      if (descendants.has(formData.parent_id)) {
        setToast({
          message: "Cannot assign a subcategory as the parent of its ancestor.",
          variant: "error",
        });
        return;
      }
    }

    setSubmitting(true);
    try {
      let imagePath = editingCategory?.image_path || null;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop() || "jpg";
        const fileName = `categories/${Date.now()}-${slugify(
          formData.name
        )}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("product-media")
          .upload(fileName, imageFile, { upsert: true });

        if (uploadError) throw uploadError;
        imagePath = fileName;
      }

      const payload = {
        parent_id: formData.parent_id || null,
        name: formData.name.trim(),
        slug: normalizedSlug,
        description: formData.description.trim() || null,
        sort_order: Number(formData.sort_order) || 0,
        is_active: formData.is_active,
        image_path: imagePath,
        seo_title: formData.seo_title.trim() || null,
        seo_description: formData.seo_description.trim() || null,
        updated_at: new Date().toISOString(),
      };

      let savedId = editingCategory?.id;

      if (editingCategory) {
        const { error } = await supabase
          .from("categories")
          .update(payload)
          .eq("id", editingCategory.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from("categories")
          .insert(payload)
          .select("id")
          .single();
        if (error) throw error;
        savedId = inserted.id;
      }

      // Sync homepage visibility
      if (savedId) {
        const isCurrentlyHidden = hiddenFromHomepage.includes(savedId);
        const shouldBeHidden = !formData.show_on_homepage;

        if (isCurrentlyHidden !== shouldBeHidden) {
          const nextHidden = shouldBeHidden
            ? [...hiddenFromHomepage, savedId]
            : hiddenFromHomepage.filter((id) => id !== savedId);

          const { data: existingSec } = await supabase
            .from("homepage_sections")
            .select("id, content")
            .eq("section_key", "category_showcase")
            .maybeSingle();

          const nextContent = {
            ...(existingSec?.content || {}),
            hidden_category_ids: nextHidden,
          };

          if (existingSec?.id) {
            await supabase
              .from("homepage_sections")
              .update({
                content: nextContent,
                updated_at: new Date().toISOString(),
              })
              .eq("id", existingSec.id);
          } else {
            await supabase.from("homepage_sections").insert({
              section_key: "category_showcase",
              content: nextContent,
            });
          }
        }
      }

      if (payload.parent_id) {
        setExpandedIds((prev) => new Set(prev).add(payload.parent_id!));
      }

      setToast({
        message: editingCategory
          ? `Category "${formData.name}" updated.`
          : `Category "${formData.name}" created.`,
        variant: "success",
      });
      setIsDialogOpen(false);
      await loadCategories();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save category";
      setToast({ message: msg, variant: "error" });
    } finally {
      setSubmitting(false);
    }
  }

  function handleOpenMoveModal(cat: Category) {
    setMoveModalCategory(cat);
    setMoveTargetParentId(cat.parent_id || "");
  }

  async function handleConfirmMoveParent(e: FormEvent) {
    e.preventDefault();
    if (!moveModalCategory) return;

    const targetId = moveTargetParentId || null;
    if (targetId === moveModalCategory.id) {
      setToast({
        message: "A category cannot be its own parent.",
        variant: "error",
      });
      return;
    }

    const descendants = getDescendantIds(moveModalCategory.id, categories);
    if (targetId && descendants.has(targetId)) {
      setToast({
        message: "Cannot move a category under one of its own subcategories.",
        variant: "error",
      });
      return;
    }

    setMovingCategory(true);
    try {
      const nextSiblings = childrenByParent.get(targetId) || [];
      const { error } = await supabase
        .from("categories")
        .update({
          parent_id: targetId,
          sort_order: nextSiblings.length + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", moveModalCategory.id);

      if (error) throw error;

      if (targetId) {
        setExpandedIds((prev) => new Set(prev).add(targetId));
      }

      const newParentName = targetId
        ? categories.find((c) => c.id === targetId)?.name || "new parent"
        : null;

      setToast({
        message: newParentName
          ? `"${moveModalCategory.name}" moved under "${newParentName}".`
          : `"${moveModalCategory.name}" is now a main category.`,
        variant: "success",
      });
      setMoveModalCategory(null);
      await loadCategories();
    } catch (err: unknown) {
      const supaErr = err as { message?: string } | null;
      setToast({
        message:
          err instanceof Error
            ? err.message
            : supaErr?.message || "Failed to move category.",
        variant: "error",
      });
    } finally {
      setMovingCategory(false);
    }
  }

  async function handleToggleActive(cat: Category) {
    const nextStatus = !cat.is_active;
    const { error } = await supabase
      .from("categories")
      .update({ is_active: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", cat.id);

    if (error) {
      setToast({
        message: `Failed to update status: ${error.message}`,
        variant: "error",
      });
    } else {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === cat.id ? { ...c, is_active: nextStatus } : c
        )
      );
      setToast({
        message: `Category "${cat.name}" is now ${
          nextStatus ? "active" : "archived"
        }.`,
        variant: "info",
      });
    }
  }

  // Persist sequential sort_order for a sibling group (same parent_id)
  async function persistSiblingOrder(orderedSiblings: Category[], label: string) {
    setReordering(true);
    try {
      const now = new Date().toISOString();
      await Promise.all(
        orderedSiblings.map((item, idx) =>
          supabase
            .from("categories")
            .update({ sort_order: idx + 1, updated_at: now })
            .eq("id", item.id)
        )
      );
      setCategories((prev) => {
        const orderMap = new Map(
          orderedSiblings.map((item, idx) => [item.id, idx + 1])
        );
        return prev.map((c) =>
          orderMap.has(c.id) ? { ...c, sort_order: orderMap.get(c.id)! } : c
        );
      });
      setToast({
        message: `${label} Display order saved.`,
        variant: "success",
      });
    } catch {
      setToast({ message: "Could not save display order.", variant: "error" });
    } finally {
      setReordering(false);
    }
  }

  async function handleMoveSibling(cat: Category, direction: "up" | "down") {
    const siblings = childrenByParent.get(cat.parent_id || null) || [];
    const index = siblings.findIndex((c) => c.id === cat.id);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || targetIndex < 0 || targetIndex >= siblings.length) return;

    const reordered = [...siblings];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    await persistSiblingOrder(reordered, `Moved "${cat.name}" ${direction}.`);
  }

  function handleDragStart(e: DragEvent<HTMLDivElement>, cat: Category) {
    setDraggedId(cat.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", cat.id);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, targetCat: Category) {
    if (!draggedId || draggedId === targetCat.id) return;
    const draggedCat = categories.find((c) => c.id === draggedId);
    if (!draggedCat) return;
    // Only allow dropping onto a sibling with the exact same parent_id
    if ((draggedCat.parent_id || null) !== (targetCat.parent_id || null)) {
      return;
    }
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverId(targetCat.id);
  }

  async function handleDrop(e: DragEvent<HTMLDivElement>, targetCat: Category) {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData("text/plain");
    setDraggedId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetCat.id) return;

    const sourceCat = categories.find((c) => c.id === sourceId);
    if (!sourceCat) return;
    if ((sourceCat.parent_id || null) !== (targetCat.parent_id || null)) {
      return;
    }

    const siblings = childrenByParent.get(sourceCat.parent_id || null) || [];
    const fromIdx = siblings.findIndex((c) => c.id === sourceId);
    const toIdx = siblings.findIndex((c) => c.id === targetCat.id);
    if (fromIdx < 0 || toIdx < 0) return;

    const reordered = [...siblings];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    await persistSiblingOrder(
      reordered,
      `Reordered "${sourceCat.name}".`
    );
  }

  function handleDragEnd() {
    setDraggedId(null);
    setDragOverId(null);
  }

  // Product Assignment: Assign or Unassign
  async function handleAssignProduct(
    productId: string,
    newCategoryId: string | null
  ) {
    setUpdatingProduct(productId);
    try {
      const { error } = await supabase
        .from("products")
        .update({
          category_id: newCategoryId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", productId);

      if (error) throw error;

      setAllProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, category_id: newCategoryId } : p
        )
      );
      await loadCategories();

      const prodName =
        allProducts.find((p) => p.id === productId)?.name || "Product";
      setToast({
        message: newCategoryId
          ? `Assigned "${prodName}" to category.`
          : `Removed "${prodName}" from category.`,
        variant: "success",
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to update product category";
      setToast({ message: msg, variant: "error" });
    } finally {
      setUpdatingProduct(null);
    }
  }

  async function handleDeleteCategory() {
    if (!deletingCategory) return;
    const childCount = (childrenByParent.get(deletingCategory.id) || []).length;
    const prodCount = deletingCategory.product_count || 0;

    if (childCount > 0 || prodCount > 0) {
      setToast({
        message:
          "Cannot permanently delete a category with subcategories or assigned products.",
        variant: "error",
      });
      return;
    }

    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/admin/categories/${deletingCategory.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || "Error deleting category");
      }

      setToast({
        message: json?.message || `Category "${deletingCategory.name}" deleted.`,
        variant: "success",
      });
      setDeletingCategory(null);
      await loadCategories();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Error deleting category";
      setToast({ message: msg, variant: "error" });
    } finally {
      setDeleteBusy(false);
    }
  }

  async function handleArchiveFromDeleteModal() {
    if (!deletingCategory) return;
    setDeleteBusy(true);
    try {
      const { error } = await supabase
        .from("categories")
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq("id", deletingCategory.id);
      if (error) throw error;

      setToast({
        message: `Category "${deletingCategory.name}" archived.`,
        variant: "info",
      });
      setDeletingCategory(null);
      await loadCategories();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to archive category";
      setToast({ message: msg, variant: "error" });
    } finally {
      setDeleteBusy(false);
    }
  }

  // Products belonging to the currently managed category
  const assignedProducts = managingCategory
    ? allProducts.filter((p) => p.category_id === managingCategory.id)
    : [];

  const unassignedProducts = managingCategory
    ? allProducts.filter(
        (p) =>
          p.category_id !== managingCategory.id &&
          (p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
            (p.sku &&
              p.sku.toLowerCase().includes(productSearch.toLowerCase())))
      )
    : [];

  const parentSelectOptions = useMemo(() => {
    const excluded = new Set<string>();
    if (editingCategory) {
      excluded.add(editingCategory.id);
      for (const id of getDescendantIds(editingCategory.id, categories)) {
        excluded.add(id);
      }
    }
    return buildParentSelectOptions(categories, excluded);
  }, [categories, editingCategory]);

  const moveParentSelectOptions = useMemo(() => {
    const excluded = new Set<string>();
    if (moveModalCategory) {
      excluded.add(moveModalCategory.id);
      for (const id of getDescendantIds(moveModalCategory.id, categories)) {
        excluded.add(id);
      }
    }
    return buildParentSelectOptions(categories, excluded);
  }, [categories, moveModalCategory]);

  function renderCategoryRow(
    cat: Category,
    depth: number,
    siblingIndex: number,
    siblingCount: number
  ) {
    if (visibleCategoryIds && !visibleCategoryIds.has(cat.id)) {
      return null;
    }

    const children = childrenByParent.get(cat.id) || [];
    const hasChildren = children.length > 0;
    const isExpanded =
      Boolean(visibleCategoryIds) || expandedIds.has(cat.id);
    const isDragging = draggedId === cat.id;
    const isDragOver = dragOverId === cat.id;

    const imageUrl = cat.image_path
      ? /^https?:\/\//i.test(cat.image_path)
        ? cat.image_path
        : supabase.storage
            .from("product-media")
            .getPublicUrl(cat.image_path.replace(/^product-media\//, "")).data
            .publicUrl
      : null;

    return (
      <div key={cat.id} className="select-none">
        <div
          draggable={!reordering && !search.trim()}
          onDragStart={(e) => handleDragStart(e, cat)}
          onDragOver={(e) => handleDragOver(e, cat)}
          onDrop={(e) => void handleDrop(e, cat)}
          onDragEnd={handleDragEnd}
          style={{ paddingLeft: `${depth * 28 + 16}px` }}
          className={`group flex flex-col gap-3 border-b border-stone-100 py-3.5 pr-4 transition sm:flex-row sm:items-center sm:justify-between ${
            isDragging
              ? "opacity-40 bg-stone-50"
              : isDragOver
                ? "bg-[#bf1e2e]/5 border-t-2 border-t-[#bf1e2e]"
                : depth === 0
                  ? "bg-white hover:bg-stone-50/70"
                  : "bg-stone-50/40 hover:bg-stone-100/60"
          }`}
        >
          {/* Left: Drag Handle, Expand/Collapse, Thumbnail, Name & Hierarchy Badge */}
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {!search.trim() && (
              <span
                className="cursor-grab active:cursor-grabbing text-stone-300 hover:text-stone-600 shrink-0"
                title="Drag to reorder within this level"
              >
                <GripVertical size={16} />
              </span>
            )}

            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(cat.id)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 transition"
                title={isExpanded ? "Collapse subcategories" : "Expand subcategories"}
              >
                {isExpanded ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
            ) : (
              <span className="w-7 shrink-0 text-center text-stone-300">
                {depth > 0 ? "↳" : ""}
              </span>
            )}

            <div className="relative h-10 w-10 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden shrink-0 flex items-center justify-center">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={cat.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <Layers size={16} className="text-stone-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-stone-900 truncate">
                  {cat.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    depth === 0
                      ? "bg-stone-900 text-white"
                      : "bg-stone-200/80 text-stone-700"
                  }`}
                >
                  {depth === 0 ? "Main" : "Subcategory"}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    cat.is_active
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-stone-100 text-stone-500 border border-stone-200"
                  }`}
                >
                  {cat.is_active ? "Active" : "Archived"}
                </span>
                <Link
                  href={`/categories/${cat.slug}`}
                  target="_blank"
                  className="text-stone-400 hover:text-[#bf1e2e] transition"
                  title="View live category page"
                >
                  <ExternalLink size={12} />
                </Link>
              </div>
              <p className="text-[11px] text-stone-400 font-mono truncate">
                /{cat.slug}
                {hasChildren &&
                  ` · ${children.length} ${
                    children.length === 1 ? "subcategory" : "subcategories"
                  }`}
              </p>
            </div>
          </div>

          {/* Right: Product Count, Order Controls, Actions */}
          <div className="flex flex-wrap items-center gap-2 pl-9 sm:pl-0 shrink-0">
            <button
              type="button"
              onClick={() => setManagingCategory(cat)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#bf1e2e] hover:text-[#bf1e2e] transition"
              title="View and assign products"
            >
              <Package size={13} className="text-stone-400" />
              <span>
                {cat.product_count ?? 0}{" "}
                {(cat.product_count ?? 0) === 1 ? "product" : "products"}
              </span>
            </button>

            <div className="flex items-center rounded-lg border border-stone-200 bg-white px-1 py-0.5">
              <span className="px-1.5 text-[11px] font-mono font-bold text-stone-600">
                #{cat.sort_order}
              </span>
              <button
                type="button"
                disabled={reordering || siblingIndex === 0}
                onClick={() => void handleMoveSibling(cat, "up")}
                className="p-1 text-stone-400 hover:text-stone-900 disabled:opacity-25 transition"
                title="Move up within this level"
              >
                <MoveUp size={12} />
              </button>
              <button
                type="button"
                disabled={reordering || siblingIndex === siblingCount - 1}
                onClick={() => void handleMoveSibling(cat, "down")}
                className="p-1 text-stone-400 hover:text-stone-900 disabled:opacity-25 transition"
                title="Move down within this level"
              >
                <MoveDown size={12} />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleOpenCreate(cat.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-stone-400 hover:bg-stone-50 transition"
                title="Add Subcategory"
              >
                <FolderPlus size={13} />
                <span className="hidden md:inline">Add Sub</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenEdit(cat)}
                className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:border-stone-400 hover:text-stone-900 transition"
                title="Edit Category"
              >
                <Pencil size={14} />
              </button>

              <button
                type="button"
                onClick={() => handleOpenMoveModal(cat)}
                className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:border-stone-400 hover:text-stone-900 transition"
                title="Change Parent"
              >
                <ArrowRightLeft size={14} />
              </button>

              <button
                type="button"
                onClick={() => void handleToggleActive(cat)}
                className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:border-stone-400 hover:text-stone-900 transition"
                title={cat.is_active ? "Archive Category" : "Activate Category"}
              >
                {cat.is_active ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>

              <button
                type="button"
                onClick={() => setDeletingCategory(cat)}
                className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition"
                title="Delete Category"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div>
            {children.map((child, idx) =>
              renderCategoryRow(child, depth + 1, idx, children.length)
            )}
          </div>
        )}
      </div>
    );
  }

  const deletingChildrenCount = deletingCategory
    ? (childrenByParent.get(deletingCategory.id) || []).length
    : 0;
  const deletingProductCount = deletingCategory?.product_count || 0;
  const canHardDelete = deletingChildrenCount === 0 && deletingProductCount === 0;

  return (
    <main className="flex-1 p-5 sm:p-7 lg:p-10 max-w-[1400px] mx-auto w-full">
      <AdminHeader
        title="Product Categories"
        subtitle="Organize main categories, nested subcategories, display order, and product assignments."
        breadcrumbs={[{ label: "Catalogue" }, { label: "Categories" }]}
        actions={
          <>
            <button
              onClick={() => void loadCategories()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-2xs hover:bg-stone-50 transition"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              onClick={() => handleOpenCreate("")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#bf1e2e] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-[#a01824] transition"
            >
              <Plus size={14} />
              Add Category
            </button>
          </>
        }
      />

      {toast && (
        <AdminToast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
          className="mb-5"
        />
      )}

      {/* Search & Tree Toolbar */}
      <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories by name or slug..."
            className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-9 pr-9 py-2 text-sm outline-none focus:border-[#bf1e2e] focus:bg-white transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition"
          >
            <ChevronsUpDown size={14} />
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition"
          >
            <ChevronsDownUp size={14} />
            Collapse All
          </button>
          <span className="text-xs text-stone-500 pl-1">
            {mainCategories.length} main · {categories.length} total
          </span>
        </div>
      </div>

      {/* Hierarchical Category Tree */}
      <div className="rounded-2xl border border-stone-200 bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-stone-500">
            Loading category hierarchy...
          </div>
        ) : mainCategories.length === 0 ? (
          <div className="p-12 text-center">
            <FolderTree size={32} className="mx-auto text-stone-300 mb-3" />
            <p className="text-sm font-semibold text-stone-700">
              No categories created yet.
            </p>
            <p className="text-xs text-stone-400 mt-1">
              Click &ldquo;Add Category&rdquo; to create your first main
              category.
            </p>
          </div>
        ) : (
          <div>
            {mainCategories.map((cat, idx) =>
              renderCategoryRow(cat, 0, idx, mainCategories.length)
            )}
          </div>
        )}
      </div>

      {/* Category Create / Edit Modal */}
      <AdminDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        title={
          editingCategory
            ? `Edit Category: ${editingCategory.name}`
            : formData.parent_id
              ? "Create New Subcategory"
              : "Create New Category"
        }
        description="Categories organize your products on the storefront, homepage discovery, and navigation menus."
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Compact Aatamaker"
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#bf1e2e] focus:ring-2 focus:ring-[#bf1e2e]/10 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Parent Category
            </label>
            <select
              value={formData.parent_id}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, parent_id: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#bf1e2e] focus:ring-2 focus:ring-[#bf1e2e]/10 transition"
            >
              <option value="">None (Main Category)</option>
              {parentSelectOptions.map(({ category, depth }) => (
                <option key={category.id} value={category.id}>
                  {`${"— ".repeat(depth)}${category.name}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={formData.slug}
              onChange={(e) =>
                setFormData((p) => ({ ...p, slug: slugify(e.target.value) }))
              }
              placeholder="compact-aatamaker"
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#bf1e2e] focus:ring-2 focus:ring-[#bf1e2e]/10 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              Description
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) =>
                setFormData((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Describe this category for customers..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#bf1e2e] focus:ring-2 focus:ring-[#bf1e2e]/10 transition"
            />
          </div>

          {/* Cover Image Upload */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Category Image
            </label>
            <div className="flex items-center gap-4">
              {imagePreview ? (
                <div className="relative h-14 w-14 rounded-xl border border-stone-200 overflow-hidden shrink-0 bg-stone-50">
                  <Image
                    src={imagePreview}
                    alt="Preview"
                    fill
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 text-stone-400">
                  <Layers size={18} />
                </div>
              )}
              <div className="flex-1">
                <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 px-3.5 py-2 text-xs font-semibold text-stone-700 transition">
                  <Upload size={14} />
                  <span>{imagePreview ? "Change Image" : "Upload Image"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setImageFile(file);
                        setImagePreview(URL.createObjectURL(file));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
                Display Order
              </label>
              <input
                type="number"
                value={formData.sort_order}
                onChange={(e) =>
                  setFormData((p) => ({
                    ...p,
                    sort_order: Number(e.target.value),
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#bf1e2e] focus:ring-2 focus:ring-[#bf1e2e]/10 transition"
              />
            </div>

            <div className="flex flex-col justify-end pb-1 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-700">
                <input
                  type="checkbox"
                  checked={formData.is_active}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, is_active: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#bf1e2e]"
                />
                Active on Storefront
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-700">
                <input
                  type="checkbox"
                  checked={formData.show_on_homepage}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      show_on_homepage: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded accent-[#bf1e2e]"
                />
                Show on Homepage
              </label>
            </div>
          </div>

          {/* Collapsible Advanced SEO */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70">
            <button
              type="button"
              onClick={() => setShowAdvancedSeo((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-600"
            >
              <span>Advanced SEO (Optional)</span>
              {showAdvancedSeo ? (
                <ChevronDown size={14} />
              ) : (
                <ChevronRight size={14} />
              )}
            </button>
            {showAdvancedSeo && (
              <div className="space-y-3 border-t border-stone-200 p-3.5">
                <div>
                  <label className="block text-xs font-semibold text-stone-600">
                    SEO Title
                  </label>
                  <input
                    type="text"
                    value={formData.seo_title}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, seo_title: e.target.value }))
                    }
                    placeholder="Optional meta title"
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#bf1e2e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600">
                    SEO Description
                  </label>
                  <textarea
                    rows={2}
                    value={formData.seo_description}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        seo_description: e.target.value,
                      }))
                    }
                    placeholder="Optional meta description"
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#bf1e2e]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsDialogOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#bf1e2e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#a01824] disabled:opacity-50 transition"
            >
              {submitting
                ? "Saving..."
                : editingCategory
                  ? "Save Changes"
                  : "Create Category"}
            </button>
          </div>
        </form>
      </AdminDialog>

      {/* Change Parent Modal */}
      <AdminDialog
        isOpen={Boolean(moveModalCategory)}
        onClose={() => setMoveModalCategory(null)}
        title={`Change Parent: ${moveModalCategory?.name || ""}`}
        description="Move this category under another parent or promote it to a main category."
      >
        <form onSubmit={handleConfirmMoveParent} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600">
              New Parent Category
            </label>
            <select
              value={moveTargetParentId}
              onChange={(e) => setMoveTargetParentId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#bf1e2e]"
            >
              <option value="">None (Main Category)</option>
              {moveParentSelectOptions.map(({ category, depth }) => (
                <option key={category.id} value={category.id}>
                  {`${"— ".repeat(depth)}${category.name}`}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setMoveModalCategory(null)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={movingCategory}
              className="rounded-xl bg-[#bf1e2e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a01824] disabled:opacity-50"
            >
              {movingCategory ? "Moving..." : "Save Parent"}
            </button>
          </div>
        </form>
      </AdminDialog>

      {/* Safe Delete Confirmation Modal */}
      <AdminDialog
        isOpen={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        title={`Delete Category: ${deletingCategory?.name || ""}`}
        description="Review dependencies before removing this category."
      >
        {deletingCategory && (
          <div className="space-y-4">
            {!canHardDelete ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle size={16} className="text-amber-600 shrink-0" />
                  <span>Cannot permanently delete yet</span>
                </div>
                <ul className="list-disc pl-5 text-xs space-y-1">
                  {deletingChildrenCount > 0 && (
                    <li>
                      This category has{" "}
                      <strong>{deletingChildrenCount}</strong>{" "}
                      {deletingChildrenCount === 1
                        ? "subcategory"
                        : "subcategories"}
                      . Move them to another parent first.
                    </li>
                  )}
                  {deletingProductCount > 0 && (
                    <li>
                      This category has{" "}
                      <strong>{deletingProductCount}</strong> assigned{" "}
                      {deletingProductCount === 1 ? "product" : "products"}.
                      Reassign or remove them first.
                    </li>
                  )}
                </ul>
                <div className="flex flex-wrap gap-2 pt-2">
                  {deletingProductCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = deletingCategory;
                        setDeletingCategory(null);
                        setManagingCategory(target);
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Manage Assigned Products
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={deleteBusy}
                    onClick={() => void handleArchiveFromDeleteModal()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                  >
                    <Archive size={13} />
                    Archive Instead
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-stone-600">
                This category has no subcategories and no assigned products.
                Deleting it is permanent and cannot be undone.
              </p>
            )}

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
                className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700"
              >
                Cancel
              </button>
              {canHardDelete && (
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => void handleDeleteCategory()}
                  className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deleteBusy ? "Deleting..." : "Delete Permanently"}
                </button>
              )}
            </div>
          </div>
        )}
      </AdminDialog>

      {/* Manage Assigned Products Modal */}
      <AdminDialog
        isOpen={Boolean(managingCategory)}
        onClose={() => setManagingCategory(null)}
        title={`Products in ${managingCategory?.name || ""}`}
        description="Assign or unassign products for this category."
      >
        {managingCategory && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Assigned ({assignedProducts.length})
              </h4>
              {assignedProducts.length === 0 ? (
                <p className="text-xs text-stone-400">
                  No products currently assigned.
                </p>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-stone-100 rounded-xl border border-stone-200">
                  {assignedProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-stone-800 truncate">
                        {p.name}
                      </span>
                      <button
                        type="button"
                        disabled={updatingProduct === p.id}
                        onClick={() => void handleAssignProduct(p.id, null)}
                        className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Add Products
              </h4>
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name or SKU..."
                className="mb-2 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#bf1e2e]"
              />
              <div className="max-h-48 overflow-y-auto divide-y divide-stone-100 rounded-xl border border-stone-200">
                {unassignedProducts.slice(0, 25).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <span className="text-stone-700 truncate">{p.name}</span>
                    <button
                      type="button"
                      disabled={updatingProduct === p.id}
                      onClick={() =>
                        void handleAssignProduct(p.id, managingCategory.id)
                      }
                      className="rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
                    >
                      Assign
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </AdminDialog>
    </main>
  );
}
