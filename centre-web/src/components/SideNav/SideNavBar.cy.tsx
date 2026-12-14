import { ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { AuthProvider } from "react-oidc-context";
import { UserProvider } from "@/contexts/UserContext";
import { theme } from "@/styles/theme";
import { OidcConfig } from "@/utils/config";
import SideNavBar, { SIDE_NAV_COLLAPSED_KEY } from "./SideNavBar";

const mountNav = () => {
  cy.intercept("**/api/**", { statusCode: 200, body: {} });
  const rootRoute = createRootRoute({ component: SideNavBar });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  cy.mount(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider theme={theme}>
        <AuthProvider {...OidcConfig}>
          <UserProvider>
            <RouterProvider router={router} />
          </UserProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
  return router;
};

// Content width, without the border; retries, so it waits out the transition
const navWidthIs = (px: number) => cy.get("nav").invoke("width").should("equal", px);

describe("SideNavBar", () => {
  beforeEach(() => localStorage.removeItem(SIDE_NAV_COLLAPSED_KEY));

  it("collapses to a rail and expands again", () => {
    mountNav();
    cy.contains("a", "Launchpad").should("be.visible");

    cy.get('button[aria-label="Collapse menu"]').click();
    cy.contains("Launchpad").should("not.exist");
    cy.get('a[aria-label="Launchpad"]').should("be.visible");
    navWidthIs(48);
    cy.then(() => expect(localStorage.getItem(SIDE_NAV_COLLAPSED_KEY)).to.equal("true"));

    cy.get('button[aria-label="Expand menu"]').click();
    cy.contains("a", "Launchpad").should("be.visible");
    navWidthIs(240);
    cy.then(() => expect(localStorage.getItem(SIDE_NAV_COLLAPSED_KEY)).to.equal("false"));
  });

  it("opens collapsed when the user left it collapsed", () => {
    localStorage.setItem(SIDE_NAV_COLLAPSED_KEY, "true");
    mountNav();
    cy.get('button[aria-label="Expand menu"]').should("be.visible");
    cy.contains("Launchpad").should("not.exist");
    navWidthIs(48);
  });

  it("goes to a page from its icon in the rail", () => {
    localStorage.setItem(SIDE_NAV_COLLAPSED_KEY, "true");
    const router = mountNav();
    cy.get('a[aria-label="Request Access"]').click();
    cy.wrap(router).its("state.location.pathname").should("equal", "/request-access");
  });
});
