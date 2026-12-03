import { statusLabel } from "@/lib/format";
import type { VehicleStatus } from "@/lib/vehicles/constants";

export function StatusBadge({ status }: { status: VehicleStatus }) {
  return <span className={`badge badge--${status}`}>{statusLabel(status)}</span>;
}
