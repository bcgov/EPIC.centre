import { ThemeProvider } from "@mui/material";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { CentreUserListItem } from "@/models/CentreUser";
import { UsersTable } from ".";

const user = (i: number, last_name: string, fields: Partial<CentreUserListItem> = {}): CentreUserListItem => ({
  id: `id${i}`,
  username: `guid${i}@idir`,
  first_name: "Pat",
  last_name,
  email: `${last_name.toLowerCase()}@gov.bc.ca`,
  enabled: true,
  ...fields,
});

const USERS = [
  user(1, "Young", { enabled: false }),
  user(2, "Adams", { email: "zz@gov.bc.ca" }),
  user(3, "Moore", { email: null }),
];
const MANY = Array.from({ length: 12 }, (_, i) => user(i + 10, `Name${i}`));

// Rows open the user's page through the router
const mountTable = (users: CentreUserListItem[]) => {
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <UsersTable users={users} isLoading={false} isError={false} searchText="" />
      ),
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
    .then(() => expect(router.state.location.state.authTab, "tab to go back to").to.equal("all-users"));
const heading = (label: string) => cy.contains("th", label).find("span").first();

describe("UsersTable", () => {
  it("shows each user's name, email and status, with no blank rows", () => {
    mountTable(USERS);

    rows().should("have.length", 3);
    rows().eq(0).within(() => {
      cy.contains("button", "Adams, Pat");
      cy.contains("zz@gov.bc.ca");
      cy.contains("Active");
    });
    rows().eq(1).should("contain.text", "--");
    rows().eq(2).should("contain.text", "Inactive");
  });

  it("doesn't call a user inactive when their status is missing or null", () => {
    mountTable([
      user(4, "Adams", { enabled: false }),
      user(5, "Baker", { enabled: undefined }),
      user(6, "Carter", { enabled: null }),
    ]);

    rows().eq(1).find("td").eq(2).should("have.text", "--");
    rows().eq(2).find("td").eq(2).should("have.text", "--");

    // Unknown sorts before Inactive
    heading("Status").click();
    rows().eq(1).should("contain.text", "Carter, Pat");
    rows().eq(2).should("contain.text", "Adams, Pat");
  });

  it("sorts by every column", () => {
    mountTable(USERS);

    heading("User Name").click();
    rows().eq(0).should("contain.text", "Young, Pat");

    heading("Email").click();
    rows().eq(0).should("contain.text", "Moore, Pat");
    rows().eq(2).should("contain.text", "Adams, Pat");

    heading("Status").click();
    rows().eq(0).should("contain.text", "Active");
    rows().eq(2).should("contain.text", "Inactive");
  });

  it("opens the user from anywhere on the row, and from the name", () => {
    const router = mountTable(USERS);

    rows().eq(2).contains("young@gov.bc.ca").click();
    shouldOpen(router, "/request-access/auth/users/guid1@idir");

    cy.contains("button", "Adams, Pat").click();
    shouldOpen(router, "/request-access/auth/users/guid2@idir");
  });

  it("keeps its sort and page for when the admin comes back", () => {
    mountTable(MANY);
    heading("Email").click();
    cy.get('button[aria-label="Go to next page"]').click();
    rows().should("have.length", 2);

    cy.mount(<div>A user's page</div>);
    mountTable(MANY);

    cy.contains("th", "Email").should("have.attr", "aria-sort", "ascending");
    rows().should("have.length", 2);
  });

  it("pages ten at a time, with 25 and 50 to choose from", () => {
    mountTable(MANY);

    rows().should("have.length", 10);
    cy.get(".MuiTablePagination-select").click();
    cy.get('[role="option"]').should("have.length", 3).contains("25").click();
    rows().should("have.length", 12);
  });
});
