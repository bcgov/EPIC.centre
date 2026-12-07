import { useQuery } from "@tanstack/react-query";
import { QUERY_KEY } from "./constants";
import { centreRequest } from "@/utils/axiosUtils";
import { AccessAuditEntry } from "@/models/AccessAudit";

const getAccessAudit = () =>
  centreRequest<AccessAuditEntry[]>({ url: "access-audit" });

/** The access changes the signed-in admin may see, newest first. */
export const useAccessAudit = () =>
  useQuery({ queryKey: [QUERY_KEY.ACCESS_AUDIT], queryFn: getAccessAudit });
