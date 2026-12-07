import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { AccessAuditAction, AccessAuditEntry } from "@/models/AccessAudit";

dayjs.extend(utc);

export const ACTION_LABELS: Record<AccessAuditAction, string> = {
  [AccessAuditAction.APPROVE]: "Approved request",
  [AccessAuditAction.DENY]: "Denied request",
  [AccessAuditAction.GRANT]: "Granted access",
  [AccessAuditAction.REVOKE]: "Revoked access",
  [AccessAuditAction.UPDATE_USER]: "Updated account",
};

export const formatAuditDate = (isoDate: string | null): string => {
  if (!isoDate) return "";
  const date = dayjs.utc(isoDate);
  return date.isValid() ? date.local().format("YYYY-MM-DD HH:mm") : "";
};

// Why EPIC.auth failed always starts this way; an account update puts it after the fields sent
const REASON_START = "EPIC.auth";

const splitDetail = (entry: AccessAuditEntry) => {
  const detail = entry.detail ?? "";
  if (entry.action !== AccessAuditAction.UPDATE_USER) {
    return { fields: "", reason: detail };
  }
  const at = detail.lastIndexOf(`; ${REASON_START}`);
  return at === -1
    ? { fields: detail, reason: "" }
    : { fields: detail.slice(0, at), reason: detail.slice(at + 2) };
};

const describeAccountUpdate = (fields: string): string => {
  let changes: { enabled?: boolean; firstName?: string; lastName?: string };
  try {
    changes = JSON.parse(fields);
  } catch {
    return fields;
  }
  const parts = [];
  if (changes.enabled !== undefined) {
    parts.push(changes.enabled ? "Enabled account" : "Disabled account");
  }
  if (changes.firstName !== undefined || changes.lastName !== undefined) {
    parts.push(
      `Renamed to ${[changes.firstName, changes.lastName].filter(Boolean).join(" ")}`,
    );
  }
  return parts.join(", ");
};

/** What changed, e.g. "Set to VIEWER"; empty for a denial. */
export const describeChange = (entry: AccessAuditEntry): string => {
  switch (entry.action) {
    case AccessAuditAction.APPROVE:
    case AccessAuditAction.GRANT: {
      const role = entry.group_path?.split("/").slice(1).join("/");
      return role ? `Set to ${role}` : "";
    }
    case AccessAuditAction.REVOKE:
      return "Removed all access";
    case AccessAuditAction.UPDATE_USER:
      return describeAccountUpdate(splitDetail(entry).fields);
    default:
      return "";
  }
};

/** Why EPIC.auth refused or failed the change; empty when it succeeded or no reason was saved. */
export const failureReason = (entry: AccessAuditEntry): string =>
  entry.succeeded ? "" : splitDetail(entry).reason;

export const describeResult = (entry: AccessAuditEntry): string => {
  if (entry.succeeded) return "Succeeded";
  const reason = failureReason(entry);
  return reason ? `Failed: ${reason}` : "Failed";
};

/** The person's name, or their username when EPIC.auth doesn't know it. */
export const personName = (name: string | null, username: string): string =>
  name || username;
