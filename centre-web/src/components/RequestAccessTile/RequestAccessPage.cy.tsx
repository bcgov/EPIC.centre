import { ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { User } from "oidc-client-ts";
import { AuthProvider, useAuth } from "react-oidc-context";
import SnackBarProvider from "@/components/Shared/Snackbar/SnackBarProvider";
import { LocationProvider } from "@/contexts/LocationContext";
import { UserProvider } from "@/contexts/UserContext";
import { RequestAccessCatalog, RequestAccessStatus } from "@/models/EpicApp";
import RouterProviderWithAuthContext from "@/router";
import { routeTree } from "@/routeTree.gen";
import { theme } from "@/styles/theme";
import { OidcConfig } from "@/utils/config";

// Waits for the stored sign-in, as the _authenticated layout does in the app
function SignedIn({ children }: { children: JSX.Element }) {
  return useAuth().isLoading ? null : children;
}

const signIn = () => {
  const user = new User({
    access_token: "header.e30.signature",
    token_type: "Bearer",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    profile: { sub: "pat", iss: "", aud: "", exp: 0, iat: 0, preferred_username: "pat@idir" },
  });
  sessionStorage.setItem(`oidc.user:${OidcConfig.authority}:${OidcConfig.client_id}`, user.toStorageString());
};

const engage = (status: RequestAccessStatus) =>
  ({ id: 7, name: "epic_engage", title: "EPIC.engage", description: "", is_active: true, status, user: {} }) as RequestAccessCatalog;

describe("Request Access page", () => {
  it("files the request for the app in ?app= and drops it from the URL", () => {
    signIn();
    let status = RequestAccessStatus.NOT_REQUESTED;
    // Anything else the layout loads
    cy.intercept("**/api/**", { statusCode: 200, body: [] });
    cy.intercept("GET", "**/api/users/username/*", { statusCode: 200, body: { username: "pat@idir", groups: [] } });
    cy.intercept("GET", "**/api/admin-config/group-paths", { statusCode: 200, body: {} });
    cy.intercept("GET", "**/api/applications/request-catalog", (req) => req.reply([engage(status)]));
    cy.intercept("POST", "**/api/applications/7/access_request", (req) => {
      status = RequestAccessStatus.PENDING;
      req.reply({});
    }).as("create");

    const router = createRouter({
      routeTree,
      context: { authentication: undefined!, queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/request-access?app=epic_engage"] }),
    });
    cy.viewport(1400, 900);
    cy.mount(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider theme={theme}>
          <AuthProvider {...OidcConfig}>
            <SignedIn>
              <LocationProvider>
                <UserProvider>
                  <SnackBarProvider />
                  <RouterProviderWithAuthContext router={router} />
                </UserProvider>
              </LocationProvider>
            </SignedIn>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    );

    cy.contains("Your request for EPIC.engage has been sent.").should("be.visible");
    cy.contains("button", "Request Sent").should("be.visible");
    cy.get("@create.all").should("have.length", 1);
    cy.wrap(router).its("state.location.search").should("deep.equal", {});
  });
});
