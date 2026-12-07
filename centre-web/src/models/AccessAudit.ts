export enum AccessAuditAction {
  APPROVE = "APPROVE",
  DENY = "DENY",
  GRANT = "GRANT",
  REVOKE = "REVOKE",
  UPDATE_USER = "UPDATE_USER",
}

/**
 * One access change made through Centre. created_date is UTC, sent without an offset.
 * The names are the people's current names; null when EPIC.auth doesn't know the username.
 */
export type AccessAuditEntry = {
  id: number;
  created_date: string | null;
  actor: string;
  actor_name: string | null;
  action: AccessAuditAction;
  target_user: string;
  target_user_name: string | null;
  app_name: string | null;
  group_path: string | null;
  access_request_id: number | null;
  succeeded: boolean;
  detail: string | null;
};
