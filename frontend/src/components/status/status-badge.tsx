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
  const tone =
    status === "SUBMITTED"
      ? "forest"
      : status === "CLOSED"
        ? "neutral"
        : status === "IN_PROGRESS"
          ? "terracotta"
          : "warning";
  return <Badge tone={tone}>{status.replace("_", " ").toLowerCase()}</Badge>;
}
