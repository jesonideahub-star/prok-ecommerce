"use client";

import { useState } from "react";

import Image from "@/components/media-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mediaPublicPath } from "@/lib/admin/utils";
import { createClient } from "@/lib/supabase/client";

export function MediaPicker({
  label,
  value,
  onChange,
  assignedTo,
  onBusyChange,
  bucketName = "images",
}: {
  label: string;
  value?: string | null;
  onChange: (src: string) => void;
  assignedTo?: string;
  onBusyChange?: (busy: boolean) => void;
  bucketName?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    onBusyChange?.(true);
    setError("");
    try {
      const supabase = createClient();
      const safe = file.name.replace(/[^\w.\-]+/g, "-").toLowerCase();
      const path = `cms/${Date.now()}-${safe}`;
      const bucket = supabase.storage.from(bucketName);
      const upload = await bucket.upload(path, file, {
        cacheControl: "31536000",
        upsert: false,
      });
      if (upload.error) {
        setError(upload.error.message);
        return;
      }
      const src =
        bucketName === "images"
          ? mediaPublicPath(path)
          : bucket.getPublicUrl(path).data.publicUrl;

      if (bucketName === "images") {
        const mediaInsert = await supabase.from("media").insert({
          file_name: file.name,
          storage_path: path,
          assigned_to: assignedTo ?? null,
          alt: file.name.replace(/\.[^.]+$/, ""),
        });
        if (mediaInsert.error) {
          const cleanup = await bucket.remove([path]);
          setError(
            cleanup.error
              ? `${mediaInsert.error.message} Uploaded file cleanup failed: ${cleanup.error.message}`
              : mediaInsert.error.message
          );
          return;
        }
      }

      onChange(src);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Unable to upload this image.");
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {value ? (
        <div className="overflow-hidden rounded-lg border border-[#eadfce] bg-[#faf6ef]">
          <Image
            src={value}
            alt=""
            width={640}
            height={288}
            className="h-36 w-full object-contain"
            sizes="(min-width: 1280px) 25vw, 100vw"
          />
        </div>
      ) : null}
      <Input type="text" value={value ?? ""} onChange={(event) => onChange(event.target.value)} placeholder="/images/..." />
      <Input type="file" accept="image/*" disabled={busy} onChange={(event) => void onFile(event.target.files?.[0])} />
      {busy ? <p className="text-xs text-zinc-500">Uploading…</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange("")}>
        Clear image
      </Button>
    </div>
  );
}
