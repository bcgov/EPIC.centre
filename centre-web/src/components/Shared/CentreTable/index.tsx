import {
  Box,
  LinearProgress,
  Stack,
  TableCell,
  TableCellProps,
  TableHead,
  TableHeadProps,
  TableRow,
  TableRowProps,
  TableSortLabel,
} from "@mui/material";
import { MouseEvent, ReactNode } from "react";
import { visuallyHidden } from "@mui/utils";
import { BCDesignTokens } from "epic.theme";

export type SortOrder = "asc" | "desc";

export const CentreTableHeadCell = (props: TableCellProps) => {
  const { children, sx, ...rest } = props;
  return (
    <TableCell
      sx={{
        color: BCDesignTokens.typographyColorSecondary,
        fontSize: BCDesignTokens.typographyFontSizeSmallBody,
        fontWeight: 700,
        border: "none",
        padding: BCDesignTokens.layoutPaddingXsmall,
        ...sx,
      }}
      {...rest}
    >
      {children}
    </TableCell>
  );
};

type CentreSortableHeadCellProps<F extends string> = TableCellProps & {
  field: F;
  orderBy: F;
  order: SortOrder;
  onSort: (field: F) => void;
};

/** A column heading that sorts by its field; selecting the sorted column again reverses it. */
export const CentreSortableHeadCell = <F extends string>({
  field,
  orderBy,
  order,
  onSort,
  children,
  ...rest
}: CentreSortableHeadCellProps<F>) => {
  const active = orderBy === field;
  return (
    <CentreTableHeadCell sortDirection={active ? order : false} {...rest}>
      <TableSortLabel
        active={active}
        direction={active ? order : "asc"}
        onClick={() => onSort(field)}
      >
        {children}
        {active && (
          <Box component="span" sx={visuallyHidden}>
            {order === "desc" ? "sorted descending" : "sorted ascending"}
          </Box>
        )}
      </TableSortLabel>
    </CentreTableHeadCell>
  );
};

export const CentreTableCell = (props: TableCellProps) => {
  const { children, sx, ...rest } = props;
  return (
    <TableCell
      sx={{
        borderTop: `1px solid ${BCDesignTokens.surfaceColorBorderDefault}`,
        borderBottom: `1px solid ${BCDesignTokens.surfaceColorBorderDefault}`,
        padding: `${BCDesignTokens.layoutPaddingSmall} !important`,
        "&:first-of-type": {
          borderLeft: `1px solid ${BCDesignTokens.surfaceColorBorderDefault}`,
          borderTopLeftRadius: 5,
          borderBottomLeftRadius: 5,
        },
        "&:last-of-type": {
          borderRight: `1px solid ${BCDesignTokens.surfaceColorBorderDefault}`,
          borderTopRightRadius: 5,
          borderBottomRightRadius: 5,
        },
        ...sx,
      }}
      {...rest}
    >
      {children}
    </TableCell>
  );
};

export const CentreTableHead = (props: TableHeadProps) => {
  const { children, sx, ...rest } = props;
  return (
    <TableHead
      sx={{
        border: 0,
        ".MuiTableCell-root": {
          p: BCDesignTokens.layoutPaddingXsmall,
        },
        ...sx,
      }}
      {...rest}
    >
      {children}
    </TableHead>
  );
};

/** One row across the table for a loading, error or empty message. */
export const CentreTableMessageRow = ({
  colSpan,
  loading = false,
  children,
}: {
  colSpan: number;
  loading?: boolean;
  children?: ReactNode;
}) => (
  <TableRow>
    <CentreTableCell colSpan={colSpan} align="center">
      {loading ? (
        <Stack direction="column" alignItems="center">
          Loading...
          <LinearProgress sx={{ width: "100%" }} />
        </Stack>
      ) : (
        children
      )}
    </CentreTableCell>
  </TableRow>
);

/**
 * A row that opens something when clicked anywhere. Give it a link or button too: a row can't
 * take keyboard focus.
 */
export const CentreClickableRow = ({
  onOpen,
  sx,
  children,
  ...rest
}: TableRowProps & { onOpen: () => void }) => (
  <TableRow
    onClick={(event: MouseEvent<HTMLTableRowElement>) => {
      // The link or button handles its own click
      if ((event.target as HTMLElement).closest("a, button")) return;
      onOpen();
    }}
    sx={{
      cursor: "pointer",
      "&:hover > td": {
        backgroundColor: BCDesignTokens.surfaceColorBackgroundLightBlue,
      },
      ...sx,
    }}
    {...rest}
  >
    {children}
  </TableRow>
);
