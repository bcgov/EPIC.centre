export const AUTH_TABS = [
  { hash: "new-requests", label: "New Access Requests" },
  { hash: "all-users", label: "All Users" },
  { hash: "access-log", label: "Access Log" },
] as const;

export type AuthTabHash = (typeof AUTH_TABS)[number]["hash"];

declare module "@tanstack/history" {
  interface HistoryState {
    /** The EPIC.auth tab a user's page was opened from, so Back can return to it. */
    authTab?: AuthTabHash;
  }
}
