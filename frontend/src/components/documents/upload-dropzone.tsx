"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/cn";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"];

export function UploadDropzone({
  busy,
  onFile,
}: {
  busy: boolean;
  onFile: (file: File) => Promise<void>;
}) {
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState("");

  async function handleFile(file?: File) {
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!ALLOWED_MIME_TYPES.includes(file.type) && !hasAllowedExt) {
      setLocalError("Only PDF, JPG, JPEG, and PNG files are accepted.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError("The file is larger than 10 MB.");
      return;
    }
    setLocalError("");
    await onFile(file);
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-stone-strong bg-cream p-6 transition-colors",
        dragOver && "border-forest bg-forest-soft",
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        void handleFile(event.dataTransfer.files[0]);
      }}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Upload className="mt-0.5 h-5 w-5 text-forest" />
          <div>
            <p className="font-medium">Upload an official document or notice</p>
            <p className="mt-1 text-sm text-muted">
              PDF, JPG, JPEG, or PNG · 10 MB maximum · file signature checked on the server
            </p>
          </div>
        </div>
        <label
          className={cn(
            buttonVariants(),
            "cursor-pointer",
            busy && "pointer-events-none opacity-60",
          )}
        >
          <input
            type="file"
            accept="application/pdf,.pdf,image/jpeg,.jpg,.jpeg,image/png,.png"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {busy ? "Processing..." : "Choose File"}
        </label>
      </div>
      {busy ? (
        <Progress className="mt-5" value={72} label="Uploading and extracting pages" />
      ) : null}
      {localError ? <p className="mt-3 text-sm text-danger">{localError}</p> : null}
    </div>
  );
}
