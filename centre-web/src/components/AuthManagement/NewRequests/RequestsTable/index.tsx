import {
  Box,
  Stack,
  Table,
  TableBody,
  TableContainer,
  TablePagination,
  TableRow,
} from "@mui/material";
import { useNavigate } from "@tanstack/react-router";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { ReactNode, useMemo } from "react";
import { AppChip } from "@/components/Shared/AppChip";
import { CentreLink } from "@/components/Shared/CentreLink";
import {
  CentreClickableRow,
  CentreSortableHeadCell,
  CentreTableCell,
  CentreTableHead,
  CentreTableMessageRow,
} from "@/components/Shared/CentreTable";
import {
  useClientPaging,
  useTableSort,
} from "@/components/Shared/CentreTable/hooks";
import { AccessRequest } from "@/models/AccessRequest";
import { getAppChipTitle, lastFirstName } from "../../utils";
import { groupRequestsByUser } from "./utils";

dayjs.extend(utc);

type UserRequests = ReturnType<typeof groupRequestsByUser>[number];
type SortField = "name" | "requested" | "applications";

const COLUMNS: { field: SortField; label: string; width: string }[] = [
  { field: "name", label: "User Name", width: "30%" },
  { field: "requested", label: "Requested Date", width: "15%" },
  { field: "applications", label: "Application", width: "55%" },
];

// The same format, so the earliest sorts first
const earliestRequest = (user: UserRequests): string =>
  user.requests
    .map((request) => request.created_date)
    .filter((date): date is string => date != null)
    .sort()[0] ?? "";

const SORT_TEXT: Record<SortField, (user: UserRequests) => string> = {
  name: (user) => lastFirstName(user),
  requested: earliestRequest,
  applications: (user) =>
    user.requests.map((request) => getAppChipTitle(request.app.name)).join(", "),
};

const formatRequestedDate = (isoDate: string): string => {
  const date = dayjs.utc(isoDate);
  return date.isValid() ? date.local().format("YYYY-MM-DD") : "";
};

type RequestsTableProps = {
  requests: Array<AccessRequest>;
  isLoading: boolean;
  isError: boolean;
};

export const RequestsTable = ({
  requests,
  isLoading,
  isError,
}: RequestsTableProps) => {
  const navigate = useNavigate();
  const groupedRequests = useMemo(
    () => groupRequestsByUser(requests),
    [requests],
  );
  // Whoever has waited longest comes first
  const { sorted, orderBy, order, sort } = useTableSort(
    groupedRequests,
    SORT_TEXT,
    { orderBy: "requested", order: "asc" },
    "new-requests",
  );
  const { pageRows, firstPage, paginationProps } = useClientPaging(
    sorted,
    "new-requests",
  );

  const openUser = (user: UserRequests) => {
    navigate({
      to: "/request-access/auth/users/$username",
      params: { username: user.username ?? "" },
      state: { authTab: "new-requests" },
    });
  };

  let rows: ReactNode;
  if (isLoading) {
    rows = <CentreTableMessageRow colSpan={COLUMNS.length} loading />;
  } else if (isError) {
    rows = (
      <CentreTableMessageRow colSpan={COLUMNS.length}>
        Error loading requests
      </CentreTableMessageRow>
    );
  } else if (groupedRequests.length === 0) {
    rows = (
      <CentreTableMessageRow colSpan={COLUMNS.length}>
        No requests found
      </CentreTableMessageRow>
    );
  } else {
    rows = pageRows.map((user) => (
      <CentreClickableRow key={user.user_auth_guid} onOpen={() => openUser(user)}>
        <CentreTableCell>
          <CentreLink
            component="button"
            type="button"
            onClick={() => openUser(user)}
            sx={{ font: "inherit", textAlign: "left" }}
          >
            {lastFirstName(user)}
          </CentreLink>
        </CentreTableCell>
        <CentreTableCell>
          {formatRequestedDate(earliestRequest(user))}
        </CentreTableCell>
        <CentreTableCell>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {user.requests.map((request) => (
              <AppChip
                key={request.id}
                appName={getAppChipTitle(request.app.name)}
              />
            ))}
          </Stack>
        </CentreTableCell>
      </CentreClickableRow>
    ));
  }

  return (
    <Box>
      <TableContainer>
        <Table sx={{ tableLayout: "fixed" }}>
          <CentreTableHead>
            <TableRow>
              {COLUMNS.map(({ field, label, width }) => (
                <CentreSortableHeadCell
                  key={field}
                  field={field}
                  orderBy={orderBy}
                  order={order}
                  onSort={(next) => {
                    sort(next);
                    firstPage();
                  }}
                  sx={{ width }}
                >
                  {label}
                </CentreSortableHeadCell>
              ))}
            </TableRow>
          </CentreTableHead>
          <TableBody>{rows}</TableBody>
        </Table>
      </TableContainer>
      <TablePagination {...paginationProps} />
    </Box>
  );
};
