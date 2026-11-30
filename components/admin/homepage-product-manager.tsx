"use client";

import { useEffect, useState, type FormEvent } from "react";

import { AdminThumb } from "@/components/admin/admin-thumb";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type ManagerMode = "packages" | "top-sellers";
type Product = {
  id: string;
  name: string;
  category: string;
  image_src: string | null;
  is_top_seller: boolean;
  status: string;
};
type PackageDeal = {
  id: string;
  title: string;
  subtitle: string | null;
  image_src: string;
  image_alt: string | null;
  product_id: string | null;
  sort_order: number;
};
type PackageInclusion = {
  id: string;
  package_id: string;
  label: string;
  sort_order: number;
};

const categoryLabels: Record<string, string> = {
  espresso_machine: "Espresso Machine",
  grinder: "Grinder",
  coffee: "Coffee",
  flavour: "Flavour",
};

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

export function HomepageProductManager({ mode }: { mode: ManagerMode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [packages, setPackages] = useState<PackageDeal[]>([]);
  const [inclusions, setInclusions] = useState<PackageInclusion[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingItem, setSavingItem] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingPackage, setEditingPackage] = useState<PackageDeal | null>(null);
  const [newPackagePromo, setNewPackagePromo] = useState<PackageDeal | null>(null);
  const [deletePackagePromo, setDeletePackagePromo] = useState<PackageDeal | null>(null);
  const [expandedPackageId, setExpandedPackageId] = useState<string | null>(null);
  const [editingInclusion, setEditingInclusion] = useState<PackageInclusion | null>(null);
  const [newInclusionLabel, setNewInclusionLabel] = useState("");
  const [deleteInclusion, setDeleteInclusion] = useState<PackageInclusion | null>(null);
  const [pendingUploads, setPendingUploads] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadManagerData() {
      setLoading(true);
      setError("");
      setLoadError("");

      try {
        const supabase = createClient();
        if (mode === "packages") {
          const [productsResult, packagesResult, inclusionsResult] = await Promise.all([
            supabase
              .from("products")
              .select("id, name, category, image_src, is_top_seller, status")
              .order("name"),
            supabase
              .from("package_deals")
              .select("id, title, subtitle, image_src, image_alt, product_id, sort_order")
              .order("sort_order"),
            supabase
              .from("package_inclusions")
              .select("id, package_id, label, sort_order")
              .order("sort_order"),
          ]);

          if (productsResult.error) throw productsResult.error;
          if (packagesResult.error) throw packagesResult.error;
          if (inclusionsResult.error) throw inclusionsResult.error;
          if (active) {
            setProducts((productsResult.data ?? []) as Product[]);
            setPackages((packagesResult.data ?? []) as PackageDeal[]);
            setInclusions((inclusionsResult.data ?? []) as PackageInclusion[]);
          }
        } else {
          const { data, error: loadError } = await supabase
            .from("products")
            .select("id, name, category, image_src, is_top_seller, status")
            .eq("status", "published")
            .in("category", ["espresso_machine", "grinder"])
            .not("image_src", "is", null)
            .order("name");

          if (loadError) throw loadError;
          if (active) setProducts((data ?? []) as Product[]);
        }
      } catch (loadError) {
        if (active) {
          const message = getErrorMessage(loadError, "Unable to load homepage products.");
          setError(message);
          setLoadError(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadManagerData();
    return () => {
      active = false;
    };
  }, [mode]);

  async function assignPackageProduct(packageDeal: PackageDeal, productId: string) {
    if (savingItem) return;
    setSavingItem(packageDeal.id);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("package_deals")
        .update({ product_id: productId || null })
        .eq("id", packageDeal.id)
        .select("id, product_id")
        .single();

      if (saveError) throw saveError;
      setPackages((current) =>
        current.map((item) =>
          item.id === data.id ? { ...item, product_id: data.product_id } : item
        )
      );
      setNotice("Homepage package product saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save the homepage package product."));
    } finally {
      setSavingItem("");
    }
  }

  function startNewPackagePromo() {
    setEditingPackage(null);
    setError("");
    setNotice("");
    setNewPackagePromo({
      id: crypto.randomUUID(),
      title: "",
      subtitle: "",
      image_src: "",
      image_alt: "",
      product_id: null,
      sort_order: Math.max(0, ...packages.map((item) => item.sort_order)) + 1,
    });
  }

  async function addPackagePromo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newPackagePromo || savingItem || pendingUploads > 0) return;
    if (!newPackagePromo.title.trim()) {
      setError("Enter a promo title before adding it.");
      return;
    }
    if (!newPackagePromo.image_src.trim()) {
      setError("Upload or choose a promo image before adding it.");
      return;
    }

    setSavingItem("promo:add");
    setError("");
    setNotice("");

    try {
      const { data, error: insertError } = await createClient()
        .from("package_deals")
        .insert({
          id: newPackagePromo.id,
          title: newPackagePromo.title.trim(),
          subtitle: newPackagePromo.subtitle?.trim() || null,
          image_src: newPackagePromo.image_src.trim(),
          image_alt: newPackagePromo.image_alt?.trim() || newPackagePromo.title.trim(),
          product_id: newPackagePromo.product_id,
          sort_order: Number(newPackagePromo.sort_order),
        })
        .select("id, title, subtitle, image_src, image_alt, product_id, sort_order")
        .single();

      if (insertError) throw insertError;
      if (!data) throw new Error("Supabase did not return the new promo.");

      const created = data as PackageDeal;
      setPackages((current) =>
        [...current, created].sort((a, b) => a.sort_order - b.sort_order)
      );
      setNewPackagePromo(null);
      setNotice("Homepage promo added.");
    } catch (insertError) {
      setError(getErrorMessage(insertError, "Unable to add this homepage promo."));
    } finally {
      setSavingItem("");
    }
  }

  async function savePackagePromo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPackage || savingItem || pendingUploads > 0) return;
    if (!editingPackage.title.trim()) {
      setError("Enter a promo title before saving.");
      return;
    }
    if (!editingPackage.image_src.trim()) {
      setError("Upload or choose a promo image before saving.");
      return;
    }

    setSavingItem(`promo:${editingPackage.id}`);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("package_deals")
        .update({
          title: editingPackage.title.trim(),
          subtitle: editingPackage.subtitle?.trim() || null,
          image_src: editingPackage.image_src.trim(),
          image_alt: editingPackage.image_alt?.trim() || editingPackage.title.trim(),
          sort_order: Number(editingPackage.sort_order),
        })
        .eq("id", editingPackage.id)
        .select("id, title, subtitle, image_src, image_alt, product_id, sort_order")
        .maybeSingle();

      if (saveError) throw saveError;
      if (!data) throw new Error("No matching promo was updated in Supabase.");

      const updated = data as PackageDeal;
      setPackages((current) =>
        current
          .map((item) => (item.id === updated.id ? updated : item))
          .sort((a, b) => a.sort_order - b.sort_order)
      );
      setEditingPackage(null);
      setNotice("Promo details and image saved.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save the promo."));
    } finally {
      setSavingItem("");
    }
  }

  async function removePackagePromo() {
    if (!deletePackagePromo || savingItem) return;

    setSavingItem(`promo:delete:${deletePackagePromo.id}`);
    setError("");
    setNotice("");

    try {
      const { data, error: deleteError } = await createClient()
        .from("package_deals")
        .delete()
        .eq("id", deletePackagePromo.id)
        .select("id")
        .maybeSingle();

      if (deleteError) throw deleteError;
      if (!data) throw new Error("No matching promo was deleted from Supabase.");

      setPackages((current) =>
        current.filter((item) => item.id !== deletePackagePromo.id)
      );
      setInclusions((current) =>
        current.filter((item) => item.package_id !== deletePackagePromo.id)
      );
      if (editingPackage?.id === deletePackagePromo.id) setEditingPackage(null);
      if (editingInclusion?.package_id === deletePackagePromo.id) setEditingInclusion(null);
      if (deleteInclusion?.package_id === deletePackagePromo.id) setDeleteInclusion(null);
      if (expandedPackageId === deletePackagePromo.id) setExpandedPackageId(null);
      setDeletePackagePromo(null);
      setNotice("Promo deleted. Its package options and inclusions were also removed.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete this homepage promo."));
    } finally {
      setSavingItem("");
    }
  }

  async function addPackageInclusion(event: FormEvent<HTMLFormElement>, packageId: string) {
    event.preventDefault();
    const label = newInclusionLabel.trim();
    if (!label || savingItem) return;

    setSavingItem(`inclusion:add:${packageId}`);
    setError("");
    setNotice("");

    try {
      const sortOrder =
        Math.max(
          0,
          ...inclusions
            .filter((item) => item.package_id === packageId)
            .map((item) => item.sort_order)
        ) + 1;
      const { data, error: insertError } = await createClient()
        .from("package_inclusions")
        .insert({ package_id: packageId, label, sort_order: sortOrder })
        .select("id, package_id, label, sort_order")
        .single();

      if (insertError) throw insertError;
      if (!data) throw new Error("Supabase did not return the new package inclusion.");

      setInclusions((current) =>
        [...current, data as PackageInclusion].sort(
          (a, b) => a.sort_order - b.sort_order
        )
      );
      setNewInclusionLabel("");
      setNotice("Package inclusion added.");
    } catch (insertError) {
      setError(getErrorMessage(insertError, "Unable to add this package inclusion."));
    } finally {
      setSavingItem("");
    }
  }

  async function savePackageInclusion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingInclusion || savingItem) return;
    const label = editingInclusion.label.trim();
    if (!label) {
      setError("Package inclusion text cannot be empty.");
      return;
    }

    setSavingItem(`inclusion:edit:${editingInclusion.id}`);
    setError("");
    setNotice("");

    try {
      const { data, error: updateError } = await createClient()
        .from("package_inclusions")
        .update({ label })
        .eq("id", editingInclusion.id)
        .select("id, package_id, label, sort_order")
        .maybeSingle();

      if (updateError) throw updateError;
      if (!data) throw new Error("No matching package inclusion was updated in Supabase.");

      const updated = data as PackageInclusion;
      setInclusions((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setEditingInclusion(null);
      setNotice("Package inclusion updated.");
    } catch (updateError) {
      setError(getErrorMessage(updateError, "Unable to update this package inclusion."));
    } finally {
      setSavingItem("");
    }
  }

  async function removePackageInclusion() {
    if (!deleteInclusion || savingItem) return;

    setSavingItem(`inclusion:delete:${deleteInclusion.id}`);
    setError("");
    setNotice("");

    try {
      const { data, error: deleteError } = await createClient()
        .from("package_inclusions")
        .delete()
        .eq("id", deleteInclusion.id)
        .select("id")
        .maybeSingle();

      if (deleteError) throw deleteError;
      if (!data) throw new Error("No matching package inclusion was deleted from Supabase.");

      setInclusions((current) =>
        current.filter((item) => item.id !== deleteInclusion.id)
      );
      setDeleteInclusion(null);
      setNotice("Package inclusion deleted.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete this package inclusion."));
    } finally {
      setSavingItem("");
    }
  }

  async function setTopSeller(product: Product, selected: boolean) {
    if (savingItem) return;
    setSavingItem(product.id);
    setError("");
    setNotice("");

    try {
      const { data, error: saveError } = await createClient()
        .from("products")
        .update({ is_top_seller: selected })
        .eq("id", product.id)
        .select("id")
        .single();

      if (saveError) throw saveError;
      if (!data) throw new Error("The product selection was not saved.");

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_top_seller: selected } : item
        )
      );
      setNotice(`${product.name} ${selected ? "added to" : "removed from"} Top Sellers.`);
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to update the Top Sellers selection."));
    } finally {
      setSavingItem("");
    }
  }

  const isPackages = mode === "packages";
  const title = isPackages ? "Homepage Packages" : "Homepage Top Sellers";
  const selectableProducts = products.filter(
    (product) => product.status === "published" && product.image_src
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl text-[#2b2118]">{title}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isPackages
            ? "Edit promo images, choose homepage products, and manage each package’s inclusions."
            : "Select published espresso machines and grinders for the homepage Top Sellers section."}
        </p>
      </header>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
        </p>
      ) : null}
      {deletePackagePromo ? (
        <div
          role="alertdialog"
          aria-labelledby="delete-promo-title"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p id="delete-promo-title" className="min-w-[220px] flex-1 text-sm text-red-900">
            Delete “{deletePackagePromo.title}”? Its package options and inclusions will also be deleted.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={Boolean(savingItem)}
            onClick={() => setDeletePackagePromo(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={Boolean(savingItem)}
            onClick={() => void removePackagePromo()}
          >
            {savingItem === `promo:delete:${deletePackagePromo.id}` ? "Deleting…" : "Delete promo"}
          </Button>
        </div>
      ) : null}
      {deleteInclusion ? (
        <div
          role="alertdialog"
          aria-labelledby="delete-inclusion-title"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
        >
          <p id="delete-inclusion-title" className="min-w-[220px] flex-1 text-sm text-red-900">
            Delete “{deleteInclusion.label}” from this package?
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={Boolean(savingItem)}
            onClick={() => setDeleteInclusion(null)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={Boolean(savingItem)}
            onClick={() => void removePackageInclusion()}
          >
            {savingItem === `inclusion:delete:${deleteInclusion.id}` ? "Deleting…" : "Delete inclusion"}
          </Button>
        </div>
      ) : null}
      {!loading && !loadError && isPackages ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={
              Boolean(savingItem) ||
              pendingUploads > 0 ||
              Boolean(editingPackage) ||
              Boolean(deletePackagePromo)
            }
            onClick={() =>
              newPackagePromo ? setNewPackagePromo(null) : startNewPackagePromo()
            }
          >
            {newPackagePromo ? "Close add form" : "Add promo"}
          </Button>
        </div>
      ) : null}
      {!loading && !loadError && isPackages && newPackagePromo ? (
        <form
          className="grid gap-4 rounded-xl border border-[#eadfce] bg-white p-4 md:grid-cols-2"
          onSubmit={(event) => void addPackagePromo(event)}
        >
          <div className="space-y-2">
            <h2 className="font-semibold text-[#2b2118]">Add homepage promo</h2>
            <Label htmlFor="new-promo-title">Promo title</Label>
            <Input
              id="new-promo-title"
              required
              value={newPackagePromo.title}
              onChange={(event) =>
                setNewPackagePromo({ ...newPackagePromo, title: event.target.value })
              }
            />
            <Label htmlFor="new-promo-subtitle">Promo subtitle</Label>
            <Input
              id="new-promo-subtitle"
              value={newPackagePromo.subtitle ?? ""}
              onChange={(event) =>
                setNewPackagePromo({ ...newPackagePromo, subtitle: event.target.value })
              }
            />
            <Label htmlFor="new-promo-alt">Image description</Label>
            <Input
              id="new-promo-alt"
              value={newPackagePromo.image_alt ?? ""}
              onChange={(event) =>
                setNewPackagePromo({ ...newPackagePromo, image_alt: event.target.value })
              }
            />
            <Label htmlFor="new-promo-order">Display order</Label>
            <Input
              id="new-promo-order"
              type="number"
              min="0"
              step="1"
              value={newPackagePromo.sort_order}
              onChange={(event) =>
                setNewPackagePromo({
                  ...newPackagePromo,
                  sort_order: Number(event.target.value),
                })
              }
            />
            <Label htmlFor="new-promo-product">Homepage product (optional)</Label>
            <select
              id="new-promo-product"
              className="h-10 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm"
              value={newPackagePromo.product_id ?? ""}
              onChange={(event) =>
                setNewPackagePromo({
                  ...newPackagePromo,
                  product_id: event.target.value || null,
                })
              }
            >
              <option value="">Use promo image</option>
              {selectableProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — {categoryLabels[product.category] ?? product.category}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-3">
            <MediaPicker
              label="Promo image"
              value={newPackagePromo.image_src}
              assignedTo={`package:${newPackagePromo.id}`}
              bucketName="homepage-media"
              onBusyChange={(busy) =>
                setPendingUploads((current) => Math.max(0, current + (busy ? 1 : -1)))
              }
              onChange={(image_src) =>
                setNewPackagePromo({ ...newPackagePromo, image_src })
              }
            />
            <div className="flex gap-2">
              <Button type="submit" disabled={Boolean(savingItem) || pendingUploads > 0}>
                {savingItem === "promo:add" ? "Adding…" : "Add promo"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={Boolean(savingItem) || pendingUploads > 0}
                onClick={() => setNewPackagePromo(null)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </form>
      ) : null}

      {loading ? (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          Loading products…
        </p>
      ) : loadError ? null : isPackages ? (
        packages.length ? (
          <div className="space-y-3">
            {packages.map((packageDeal) => {
              const selectedProduct = products.find(
                (product) => product.id === packageDeal.product_id
              );
              const selectedProductIsAvailable = Boolean(
                selectedProduct?.status === "published" && selectedProduct.image_src
              );
              const isEditingPromo = editingPackage?.id === packageDeal.id;
              const isManagingInclusions = expandedPackageId === packageDeal.id;
              const packageInclusions = inclusions
                .filter((item) => item.package_id === packageDeal.id)
                .sort((a, b) => a.sort_order - b.sort_order);
              const displayImage = selectedProductIsAvailable
                ? selectedProduct?.image_src
                : packageDeal.image_src;

              return (
                <section
                  key={packageDeal.id}
                  className="space-y-4 rounded-xl border border-[#eadfce] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <AdminThumb
                      src={displayImage}
                      alt={selectedProductIsAvailable
                        ? selectedProduct?.name ?? packageDeal.title
                        : packageDeal.image_alt ?? packageDeal.title}
                    />
                    <div className="min-w-[150px] flex-1">
                      <h2 className="font-semibold text-[#2b2118]">{packageDeal.title}</h2>
                      <p className="mt-1 text-xs text-zinc-500">
                        {selectedProduct && selectedProductIsAvailable
                          ? `Showing ${selectedProduct.name} on the homepage.`
                          : selectedProduct
                            ? `${selectedProduct.name} is not displayed; the promo image is used instead.`
                            : "The promo image is shown on the homepage until a product is selected."}
                      </p>
                    </div>
                    <label className="w-full space-y-1.5 sm:w-80">
                      <span className="text-sm font-medium">Homepage product</span>
                      <select
                        aria-label={`Homepage product for ${packageDeal.title}`}
                        className="h-10 w-full rounded-lg border border-[#eadfce] bg-white px-3 text-sm"
                        value={packageDeal.product_id ?? ""}
                        disabled={Boolean(savingItem)}
                        onChange={(event) =>
                          void assignPackageProduct(packageDeal, event.currentTarget.value)
                        }
                      >
                        <option value="">Use promo image</option>
                        {packageDeal.product_id && !selectedProductIsAvailable ? (
                          <option value={packageDeal.product_id} disabled>
                            {selectedProduct
                              ? `${selectedProduct.name} — not available for display`
                              : "Previously selected product — unavailable"}
                          </option>
                        ) : null}
                        {selectableProducts.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} — {categoryLabels[product.category] ?? product.category}
                          </option>
                        ))}
                      </select>
                    </label>
                    {savingItem === packageDeal.id ? (
                      <span role="status" className="text-xs text-zinc-500">Saving…</span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={
                        Boolean(savingItem) ||
                        pendingUploads > 0 ||
                        Boolean(newPackagePromo) ||
                        Boolean(editingPackage && !isEditingPromo)
                      }
                      onClick={() => {
                        setNewPackagePromo(null);
                        setEditingPackage(isEditingPromo ? null : { ...packageDeal });
                      }}
                    >
                      {isEditingPromo ? "Close promo editor" : "Edit promo"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(savingItem)}
                      onClick={() => {
                        setExpandedPackageId(isManagingInclusions ? null : packageDeal.id);
                        setEditingInclusion(null);
                        setNewInclusionLabel("");
                      }}
                    >
                      {isManagingInclusions ? "Hide inclusions" : "Manage inclusions"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={Boolean(savingItem) || pendingUploads > 0}
                      onClick={() => {
                        setDeleteInclusion(null);
                        setDeletePackagePromo(packageDeal);
                      }}
                    >
                      Delete promo
                    </Button>
                  </div>

                  {isEditingPromo && editingPackage ? (
                    <form
                      className="grid gap-4 rounded-lg bg-[#faf6ef] p-4 md:grid-cols-2"
                      onSubmit={(event) => void savePackagePromo(event)}
                    >
                      <div className="space-y-2">
                        <Label htmlFor={`promo-title-${packageDeal.id}`}>Promo title</Label>
                        <Input
                          id={`promo-title-${packageDeal.id}`}
                          value={editingPackage.title}
                          onChange={(event) =>
                            setEditingPackage({ ...editingPackage, title: event.target.value })
                          }
                        />
                        <Label htmlFor={`promo-subtitle-${packageDeal.id}`}>Promo subtitle</Label>
                        <Input
                          id={`promo-subtitle-${packageDeal.id}`}
                          value={editingPackage.subtitle ?? ""}
                          onChange={(event) =>
                            setEditingPackage({ ...editingPackage, subtitle: event.target.value })
                          }
                        />
                        <Label htmlFor={`promo-alt-${packageDeal.id}`}>Image description</Label>
                        <Input
                          id={`promo-alt-${packageDeal.id}`}
                          value={editingPackage.image_alt ?? ""}
                          onChange={(event) =>
                            setEditingPackage({ ...editingPackage, image_alt: event.target.value })
                          }
                        />
                        <Label htmlFor={`promo-order-${packageDeal.id}`}>Display order</Label>
                        <Input
                          id={`promo-order-${packageDeal.id}`}
                          type="number"
                          min="0"
                          step="1"
                          value={editingPackage.sort_order}
                          onChange={(event) =>
                            setEditingPackage({
                              ...editingPackage,
                              sort_order: Number(event.target.value),
                            })
                          }
                        />
                      </div>
                      <div className="space-y-3">
                        <MediaPicker
                          label="Promo image"
                          value={editingPackage.image_src}
                          assignedTo={`package:${packageDeal.id}`}
                          bucketName="homepage-media"
                          onBusyChange={(busy) =>
                            setPendingUploads((current) =>
                              Math.max(0, current + (busy ? 1 : -1))
                            )
                          }
                          onChange={(image_src) =>
                            setEditingPackage({ ...editingPackage, image_src })
                          }
                        />
                        <Button
                          type="submit"
                          disabled={Boolean(savingItem) || pendingUploads > 0}
                        >
                          {savingItem === `promo:${packageDeal.id}` ? "Saving…" : "Save promo"}
                        </Button>
                      </div>
                    </form>
                  ) : null}

                  {isManagingInclusions ? (
                    <div className="space-y-3 rounded-lg bg-[#faf6ef] p-4">
                      <h3 className="font-semibold text-[#2b2118]">Package inclusions</h3>
                      {packageInclusions.length ? (
                        <ul className="space-y-2">
                          {packageInclusions.map((inclusion) => (
                            <li key={inclusion.id} className="flex flex-wrap items-center gap-2">
                              {editingInclusion?.id === inclusion.id ? (
                                <form
                                  className="flex min-w-[240px] flex-1 gap-2"
                                  onSubmit={(event) => void savePackageInclusion(event)}
                                >
                                  <Input
                                    aria-label="Inclusion label"
                                    value={editingInclusion.label}
                                    onChange={(event) =>
                                      setEditingInclusion({
                                        ...editingInclusion,
                                        label: event.target.value,
                                      })
                                    }
                                  />
                                  <Button
                                    type="submit"
                                    size="sm"
                                    disabled={Boolean(savingItem)}
                                  >
                                    Save
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={Boolean(savingItem)}
                                    onClick={() => setEditingInclusion(null)}
                                  >
                                    Cancel
                                  </Button>
                                </form>
                              ) : (
                                <>
                                  <span className="min-w-[240px] flex-1 text-sm text-[#2b2118]">
                                    {inclusion.label}
                                  </span>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={Boolean(savingItem)}
                                    onClick={() => setEditingInclusion({ ...inclusion })}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={Boolean(savingItem)}
                                    onClick={() => {
                                      setDeletePackagePromo(null);
                                      setDeleteInclusion(inclusion);
                                    }}
                                  >
                                    Delete
                                  </Button>
                                </>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-zinc-500">No inclusions have been added.</p>
                      )}
                      <form
                        className="flex flex-wrap gap-2 border-t border-[#eadfce] pt-3"
                        onSubmit={(event) => void addPackageInclusion(event, packageDeal.id)}
                      >
                        <Input
                          className="min-w-[240px] flex-1"
                          aria-label={`New inclusion for ${packageDeal.title}`}
                          placeholder="Add an inclusion"
                          value={newInclusionLabel}
                          onChange={(event) => setNewInclusionLabel(event.target.value)}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={!newInclusionLabel.trim() || Boolean(savingItem)}
                        >
                          {savingItem === `inclusion:add:${packageDeal.id}` ? "Adding…" : "Add inclusion"}
                        </Button>
                      </form>
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        ) : (
          <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
            No package entries are available to configure.
          </p>
        )
      ) : products.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {products.map((product) => (
            <label
              key={product.id}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#eadfce] bg-white p-4"
            >
              <input
                type="checkbox"
                checked={product.is_top_seller}
                disabled={Boolean(savingItem)}
                onChange={(event) =>
                  void setTopSeller(product, event.currentTarget.checked)
                }
              />
              <AdminThumb src={product.image_src} alt={product.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-[#2b2118]">
                  {product.name}
                </span>
                <span className="mt-1 block text-xs text-zinc-500">
                  {categoryLabels[product.category] ?? product.category}
                </span>
              </span>
              {savingItem === product.id ? (
                <span role="status" className="text-xs text-zinc-500">Saving…</span>
              ) : null}
            </label>
          ))}
        </div>
      ) : (
        <p role="status" className="rounded-xl border border-[#eadfce] bg-white p-5 text-sm text-zinc-500">
          No published products with images are available.
        </p>
      )}
    </div>
  );
}
