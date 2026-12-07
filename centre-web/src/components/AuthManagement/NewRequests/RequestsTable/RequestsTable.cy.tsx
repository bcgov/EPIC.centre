import { ThemeProvider } from "@mui/material";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { AccessRequest, AccessRequestStatus } from "@/models/AccessRequest";
import { RequestsTable } from ".";

let nextId = 1;
const request = (person: number, last_name: string, app: string, created_date: string) =>
  ({
    id: nextId++,
    app_id: 1,
    user_auth_guid: `guid${person}`,
    status: AccessRequestStatus.PENDING,
    created_date,
    updated_date: null,
    created_by: null,
    updated_by: null,
    user: { first_name: "Pat", last_name, username: `guid${person}@idir` },
    app: { name: app },
  }) as AccessRequest;

const REQUESTS = [
  request(1, "Young", "epic_track", "2026-12-05T10:00:00"),
  request(2, "Adams", "epic_compliance", "2026-12-06T10:00:00"),
  request(3, "Moore", "epic_track", "2026-12-07T10:00:00"),
  request(3, "Moore", "epic_engage", "2026-12-01T10:00:00"),
];
const MANY = Array.from({ length: 12 }, (_, i) =>
  request(i + 10, `Name${i}`, "epic_track", "2026-12-01T10:00:00"),
);

const mountTable = (requests: AccessRequest[]) => {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => <RequestsTable requests={requests} isLoading={false} isError={false} />,
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  cy.viewport(1200, 900);
  cy.mount(
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
  return router;
};

const rows = () => cy.get("tbody tr");
// The router keeps the path URL-encoded, e.g. "@" as "%40"
const shouldOpen = (router: ReturnType<typeof mountTable>, page: string) =>
  cy
    .wrap(router)
    .its("state.location.pathname")
    .should((path) => expect(decodeURIComponent(path as string)).to.equal(page))
    .then(() => expect(router.state.location.state.authTab, "tab to go back to").to.equal("new-requests"));
const heading = (label: string) => cy.contains("th", label).find("span").first();

describe("RequestsTable", () => {
  it("lists whoever has waited longest first, one row per person", () => {
    mountTable(REQUESTS);

    cy.contains("th", "Requested Date").should("have.attr", "aria-sort", "ascending");
    rows().should("have.length", 3);
    rows().eq(0).within(() => {
      cy.contains("button", "Moore, Pat");
      cy.contains("2026-12-01");
      cy.contains("EPIC.track");
      cy.contains("EPIC.engage");
    });
    rows().eq(2).should("contain.text", "Adams, Pat");
  });

  it("sorts by every column", () => {
    mountTable(REQUESTS);

    heading("User Name").click();
    rows().eq(0).should("contain.text", "Adams, Pat");

    heading("Application").click();
    rows().eq(0).should("contain.text", "EPIC.compliance");

    heading("Requested Date").click();
    rows().eq(0).should("contain.text", "Moore, Pat");
    heading("Requested Date").click();
    rows().eq(0).should("contain.text", "Adams, Pat");
  });

  it("opens the person from anywhere on the row", () => {
    const router = mountTable(REQUESTS);

    rows().eq(2).contains("2026-12-06").click();
    shouldOpen(router, "/request-access/auth/users/guid2@idir");
  });

  it("shows the number of rows chosen", () => {
    mountTable(MANY);

    rows().should("have.length", 10);
    cy.get(".MuiTablePagination-select").click();
    cy.get('[role="option"]').contains("25").click();
    rows().should("have.length", 12);
  });
});
