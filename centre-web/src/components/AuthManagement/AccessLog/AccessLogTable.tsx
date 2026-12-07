import {
  Box,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableContainer,
  TablePagination,
  TableRow,
  Tooltip,
} from "@mui/material";
import { ReactNode, useMemo, useState } from "react";
import { BCDesignTokens } from "epic.theme";
import {
  CentreSortableHeadCell,
  CentreTableCell,
  CentreTableHead,
  SortOrder,
} from "@/components/Shared/CentreTable";
import { AccessAuditEntry } from "@/models/AccessAudit";
import { getAppChipTitle } from "../utils";
import {
  ACTION_LABELS,
  describeChange,
  describeResult,
  failureReason,
  formatAuditDate,
  personName,
} from "./utils";

type SortField =
  | "date"
  | "admin"
  | "action"
  | "user"
  | "application"
  | "change"
  | "result";

const COLUMNS: { field: SortField; label: string; width: string }[] = [
  { field: "date", label: "Date", width: "13%" },
  { field: "admin", label: "Admin", width: "15%" },
  { field: "action", label: "Action", width: "13%" },
  { field: "user", label: "User", width: "15%" },
  { field: "application", label: "Application", width: "15%" },
  { field: "change", label: "Change", width: "19%" },
  { field: "result", label: "Result", width: "10%" },
];

// Each column sorts by the text it shows
const SORT_TEXT: Record<SortField, (entry: AccessAuditEntry) => string> = {
  date: (entry) => entry.created_date ?? "",
  admin: (entry) => personName(entry.actor_name, entry.actor),
  action: (entry) => ACTION_LABELS[entry.action] ?? entry.action,
  user: (entry) => personName(entry.target_user_name, entry.target_user),
  application: (entry) =>
    entry.app_name ? getAppChipTitle(entry.app_name) : "",
  change: describeChange,
  result: describeResult,
};

const compare = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });

/** The name, with the username on hover to tell apart people who share a name. */
const Person = ({ name, username }: { name: string | null; username: string }) =>
  name ? (
    <Tooltip title={username} placement="top-start">
      <span>{name}</span>
    </Tooltip>
  ) : (
    <>{username}</>
  );

type AccessLogTableProps = {
  entries: AccessAuditEntry[];
  isLoading: boolean;
  isError: boolean;
};

export const AccessLogTable = ({
  entries,
  isLoading,
  isError,
}: AccessLogTableProps) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState<SortField>("date");
  const [order, setOrder] = useState<SortOrder>("desc");

  const handleSort = (field: SortField) => {
    // A new column starts ascending, except the date, which starts newest first
    if (field === orderBy) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setOrder(field === "date" ? "desc" : "asc");
    }
    setOrderBy(field);
    setPage(0);
  };

  // The sort is stable and the API sends newest first, so ties stay newest first
  const sortedEntries = useMemo(() => {
    const text = SORT_TEXT[orderBy];
    const direction = order === "asc" ? 1 : -1;
    return [...entries].sort((a, b) => direction * compare(text(a), text(b)));
  }, [entries, orderBy, order]);

  // A filter can shrink the list below the current page
  const lastPage = Math.max(0, Math.ceil(sortedEntries.length / rowsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);
  const pageEntries = sortedEntries.slice(
    currentPage * rowsPerPage,
    currentPage * rowsPerPage + rowsPerPage,
  );

  const message = (content: ReactNode) => (
    <TableRow>
      <CentreTableCell colSpan={COLUMNS.length} align="center">
        {content}
      </CentreTableCell>
    </TableRow>
  );

  let rows: ReactNode;
  if (isLoading) {
    rows = message(
      <Stack direction="column" alignItems="center">
        Loading...
        <LinearProgress sx={{ width: "100%" }} />
      </Stack>,
    );
  } else if (isError) {
    rows = message("Error loading the access log");
  } else if (entries.length === 0) {
    rows = message("No access changes found");
  } else {
    rows = pageEntries.map((entry) => (
      <TableRow key={entry.id}>
        <CentreTableCell>{formatAuditDate(entry.created_date)}</CentreTableCell>
        <CentreTableCell sx={{ wordBreak: "break-word" }}>
          <Person name={entry.actor_name} username={entry.actor} />
        </CentreTableCell>
        <CentreTableCell>
          {ACTION_LABELS[entry.action] ?? entry.action}
        </CentreTableCell>
        <CentreTableCell sx={{ wordBreak: "break-word" }}>
          <Person name={entry.target_user_name} username={entry.target_user} />
        </CentreTableCell>
        <CentreTableCell>
          {entry.app_name ? getAppChipTitle(entry.app_name) : "--"}
        </CentreTableCell>
        <CentreTableCell sx={{ wordBreak: "break-word" }}>
          {describeChange(entry) || "--"}
        </CentreTableCell>
        <CentreTableCell sx={{ wordBreak: "break-word" }}>
          {entry.succeeded ? (
            "Succeeded"
          ) : (
            <Box sx={{ color: "error.main" }}>
              Failed
              {failureReason(entry) && (
                <Box
                  component="span"
                  sx={{
                    display: "block",
                    fontSize: BCDesignTokens.typographyFontSizeSmallBody,
                  }}
                >
                  {failureReason(entry)}
                </Box>
              )}
            </Box>
          )}
        </CentreTableCell>
      </TableRow>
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
                  onSort={handleSort}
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
      <TablePagination
        rowsPerPageOptions={[10, 25, 50]}
        component="div"
        count={sortedEntries.length}
        rowsPerPage={rowsPerPage}
        page={currentPage}
        onPageChange={(_event, newPage) => setPage(newPage)}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number.parseInt(event.target.value, 10));
          setPage(0);
        }}
      />
    </Box>
  );
};
