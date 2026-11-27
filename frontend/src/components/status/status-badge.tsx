import { Badge } from "@/components/ui/badge";
import type { ApplicationStatus, DocumentStatus } from "@/lib/types";

export function DocumentStatusBadge({ status }: { status: DocumentStatus | string }) {
  const tone =
    status === "COMPLETED"
      ? "forest"
      : status === "FAILED"
        ? "danger"
        : status === "PROCESSING"
          ? "warning"
          : "neutral";
  return <Badge tone={tone}>{status.toLowerCase()}</Badge>;
}

export function ApplicationStatusBadge({
  status,
}: {
  status: ApplicationStatus | string;
}) {
  const toneMap: Record<string, "forest" | "danger" | "warning" | "neutral" | "terracotta"> = {
    NOT_STARTED: "neutral",
    DRAFT: "warning",
    IN_PROGRESS: "terracotta",
    DOCUMENTS_PENDING: "warning",
    READY_TO_APPLY: "forest",
    SUBMITTED: "forest",
    COMPLETED: "forest",
    CLOSED: "neutral",
  };
  const tone = toneMap[status] || "neutral";
  return <Badge tone={tone}>{status.replace(/_/g, " ").toLowerCase()}</Badge>;
}
