import {
  Box,
  Table,
  TableBody,
  TableContainer,
  TablePagination,
  TableRow,
} from "@mui/material";
import { ReactNode } from "react";
import {
  CentreSortableHeadCell,
  CentreTableHead,
  CentreTableMessageRow,
} from "@/components/Shared/CentreTable";
import {
  useClientPaging,
  useTableSort,
} from "@/components/Shared/CentreTable/hooks";
import { CentreUserListItem } from "@/models/CentreUser";
import { accountStatus, lastFirstName } from "../../utils";
import UsersTableRow from "./TableRow";

type SortField = "name" | "email" | "status";

const COLUMNS: { field: SortField; label: string; width: string }[] = [
  { field: "name", label: "User Name", width: "40%" },
  { field: "email", label: "Email", width: "45%" },
  { field: "status", label: "Status", width: "15%" },
];

const SORT_TEXT: Record<SortField, (user: CentreUserListItem) => string> = {
  name: (user) => lastFirstName(user),
  email: (user) => user.email ?? "",
  status: accountStatus,
};

type UsersTableProps = {
  users: Array<CentreUserListItem>;
  isLoading: boolean;
  isError: boolean;
  searchText: string;
};

export const UsersTable = ({
  users,
  isLoading,
  isError,
  searchText,
}: UsersTableProps) => {
  const { sorted, orderBy, order, sort } = useTableSort(
    users,
    SORT_TEXT,
    { orderBy: "name", order: "asc" },
    "all-users",
  );
  const { pageRows, firstPage, paginationProps } = useClientPaging(
    sorted,
    "all-users",
  );

  let rows: ReactNode;
  if (isLoading) {
    rows = <CentreTableMessageRow colSpan={COLUMNS.length} loading />;
  } else if (isError) {
    rows = (
      <CentreTableMessageRow colSpan={COLUMNS.length}>
        Error loading users
      </CentreTableMessageRow>
    );
  } else if (users.length === 0) {
    rows = (
      <CentreTableMessageRow colSpan={COLUMNS.length}>
        {searchText
          ? `No users found matching "${searchText}"`
          : "No users found"}
      </CentreTableMessageRow>
    );
  } else {
    rows = pageRows.map((user) => <UsersTableRow key={user.id} user={user} />);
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
