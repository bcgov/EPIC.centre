import { ChangeEvent, useMemo } from "react";
import { useRememberedState } from "@/hooks/useRememberedState";
import { SortOrder } from ".";

export const PAGE_SIZES = [10, 25, 50];

const compare = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });

/**
 * Sorts rows by the text each column shows. The starting column starts in its starting order,
 * any other column ascending; selecting the sorted column again reverses it.
 * sortText must be stable (e.g. module level), or the rows re-sort on every render.
 * With rememberAs, the sort is kept for the next time the table shows.
 */
export const useTableSort = <T, F extends string>(
  rows: T[],
  sortText: Record<F, (row: T) => string>,
  start: { orderBy: NoInfer<F>; order: SortOrder },
  rememberAs?: string,
) => {
  const [orderBy, setOrderBy] = useRememberedState<F>(
    rememberAs && `${rememberAs}.orderBy`,
    start.orderBy,
  );
  const [order, setOrder] = useRememberedState<SortOrder>(
    rememberAs && `${rememberAs}.order`,
    start.order,
  );

  const sort = (field: F) => {
    if (field === orderBy) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setOrder(field === start.orderBy ? start.order : "asc");
    }
    setOrderBy(field);
  };

  // A stable sort keeps the API's order among ties
  const sorted = useMemo(() => {
    const text = sortText[orderBy];
    const direction = order === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => direction * compare(text(a), text(b)));
  }, [rows, sortText, orderBy, order]);

  return { sorted, orderBy, order, sort };
};

/**
 * Pages rows in the browser; when a filter shrinks the list, it shows the last page left.
 * With rememberAs, the page is kept for the next time the table shows.
 */
export const useClientPaging = <T>(rows: T[], rememberAs?: string) => {
  const [page, setPage] = useRememberedState(rememberAs && `${rememberAs}.page`, 0);
  const [rowsPerPage, setRowsPerPage] = useRememberedState(
    rememberAs && `${rememberAs}.rowsPerPage`,
    PAGE_SIZES[0],
  );

  const lastPage = Math.max(0, Math.ceil(rows.length / rowsPerPage) - 1);
  const currentPage = Math.min(page, lastPage);

  return {
    pageRows: rows.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage),
    firstPage: () => setPage(0),
    paginationProps: {
      component: "div" as const,
      count: rows.length,
      page: currentPage,
      rowsPerPage,
      rowsPerPageOptions: PAGE_SIZES,
      onPageChange: (_event: unknown, next: number) => setPage(next),
      onRowsPerPageChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setRowsPerPage(Number.parseInt(event.target.value, 10));
        setPage(0);
      },
    },
  };
};
