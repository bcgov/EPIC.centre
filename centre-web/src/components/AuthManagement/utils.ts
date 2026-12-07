import { EpicAppName } from "@/models/EpicApp";

const EpicAppNameToChipTitleMap = {
  [EpicAppName.CONDITION_REPOSITORY]: "Cond. Repo.",
  [EpicAppName.EPIC_COMPLIANCE]: "EPIC.compliance",
  [EpicAppName.DOCUMENT_SEARCH]: "Document Search",
  [EpicAppName.EPIC_TRACK]: "EPIC.track",
  [EpicAppName.EPIC_PUBLIC]: "EPIC.public",
  [EpicAppName.EPIC_SUBMIT]: "EPIC.submit",
  [EpicAppName.EPIC_ENGAGE]: "EPIC.engage",
  [EpicAppName.EPIC_CENTRE]: "EPIC.auth",
  [EpicAppName.INTRANET]: "Intranet",
};

export const getAppChipTitle = (appName: string): string => {
  return (
    EpicAppNameToChipTitleMap[
      appName as keyof typeof EpicAppNameToChipTitleMap
    ] || appName
  );
};

/** "Last, First", as the user lists show and sort names. */
export const lastFirstName = (user: {
  first_name?: string | null;
  last_name?: string | null;
}): string => `${user.last_name ?? ""}, ${user.first_name ?? ""}`;

/** "Active" or "Inactive"; empty when the API didn't say. */
export const accountStatus = (user: { enabled?: boolean | null }): string => {
  if (typeof user.enabled !== "boolean") return "";
  return user.enabled ? "Active" : "Inactive";
};
