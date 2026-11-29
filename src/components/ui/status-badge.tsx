import {
  CheckCircle2,
  Clock,
  Navigation,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { Badge } from "./badge";
import type { BookingStatus, RequestStatus } from "@prisma/client";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  switch (status) {
    case "CONFIRMED":
      return (
        <Badge tone="blue">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Confirmed
        </Badge>
      );
    case "IN_PROGRESS":
      return (
        <Badge tone="amber">
          <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
          In Progress
        </Badge>
      );
    case "COMPLETED":
      return (
        <Badge tone="green">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Completed
        </Badge>
      );
    case "CANCELLED":
      return (
        <Badge tone="red">
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Cancelled
        </Badge>
      );
  }
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  switch (status) {
    case "PENDING":
      return (
        <Badge tone="amber">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          Pending Review
        </Badge>
      );
    case "APPROVED":
      return (
        <Badge tone="green">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Approved
        </Badge>
      );
    case "REJECTED":
      return (
        <Badge tone="red">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Rejected
        </Badge>
      );
  }
}
