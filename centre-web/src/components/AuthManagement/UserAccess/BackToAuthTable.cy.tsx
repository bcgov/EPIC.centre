import { ThemeProvider } from "@mui/material";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { BackToAuthTable } from "./BackToAuthTable";

// The EPIC.auth page and a user's page, as the app routes them
const mountAt = (path: string) => {
  const rootRoute = createRootRoute();
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/request-access/auth",
        component: () => <p>EPIC.auth tables</p>,
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/request-access/auth/users/$username",
        component: BackToAuthTable,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  cy.mount(
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
  return router;
};

const openUserFrom = (router: ReturnType<typeof mountAt>, authTab: "all-users" | "new-requests") =>
  cy.then(() =>
    router.navigate({
      to: "/request-access/auth/users/$username",
      params: { username: "bob@idir" },
      state: { authTab },
    }),
  );

const location = (router: ReturnType<typeof mountAt>) => cy.wrap(router).its("state.location");

describe("BackToAuthTable", () => {
  it("goes back to All Users when the user was opened there", () => {
    const router = mountAt("/request-access/auth#all-users");
    openUserFrom(router, "all-users");

    cy.contains("button", "Back to All Users").click();

    cy.contains("EPIC.auth tables");
    location(router).its("hash").should("equal", "all-users");
  });

  it("goes back to New Access Requests when the user was opened there", () => {
    const router = mountAt("/request-access/auth#new-requests");
    openUserFrom(router, "new-requests");

    cy.contains("button", "Back to New Access Requests").click();

    cy.contains("EPIC.auth tables");
    location(router).its("hash").should("equal", "new-requests");
  });

  it("goes to All Users when the page was opened directly", () => {
    const router = mountAt("/request-access/auth/users/bob@idir");

    cy.contains("button", "Back to All Users").click();

    cy.contains("EPIC.auth tables");
    location(router).its("pathname").should("equal", "/request-access/auth");
    location(router).its("hash").should("equal", "all-users");
  });
});
