"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/cn";

const MAX_BYTES = 10 * 1024 * 1024;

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
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setLocalError("Only PDF files are accepted.");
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
            <p className="font-medium">Upload an official PDF</p>
            <p className="mt-1 text-sm text-muted">
              PDF only · 10 MB maximum · file signature checked on the server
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
            accept="application/pdf,.pdf"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {busy ? "Processing..." : "Choose PDF"}
        </label>
      </div>
      {busy ? (
        <Progress className="mt-5" value={72} label="Uploading and extracting pages" />
      ) : null}
      {localError ? <p className="mt-3 text-sm text-danger">{localError}</p> : null}
    </div>
  );
}
