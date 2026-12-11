import { ThemeProvider } from "@mui/material";
import { StrictMode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { User } from "oidc-client-ts";
import { AuthProvider, useAuth } from "react-oidc-context";
import SnackBarProvider from "@/components/Shared/Snackbar/SnackBarProvider";
import { UserProvider, useCurrentUser } from "@/contexts/UserContext";
import { useGetRequestCatalogApplications } from "@/hooks/api/useApplications";
import { RequestAccessCatalog, RequestAccessStatus } from "@/models/EpicApp";
import { theme } from "@/styles/theme";
import { OidcConfig } from "@/utils/config";
import { useRequestAccessOnArrival } from "./useRequestAccessOnArrival";

// Waits for the stored sign-in, as the _authenticated layout does in the app
function SignedIn({ children }: { children: JSX.Element }) {
  return useAuth().isLoading ? null : children;
}

function Page({ appName, onHandled }: { appName?: string; onHandled: () => void }) {
  useRequestAccessOnArrival(appName, onHandled);
  return <p>Request Access</p>;
}

// StrictMode runs effects twice only on mount, so mount once the data is
// cached, as when the user has already been on the page
function WhenLoaded({ children }: { children: JSX.Element }) {
  const { data } = useGetRequestCatalogApplications();
  const { isLoading } = useCurrentUser();
  return data && !isLoading ? children : null;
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
  ({ id: 7, name: "epic_engage", title: "EPIC.engage", status }) as RequestAccessCatalog;

const DST_ADMIN_GROUP = { id: "1", name: "SUPER_USER", path: "/CENTRE/SUPER_USER", level: 1, display_name: "" };

const mount = ({
  // null for no app: undefined would take the default
  appName = "epic_engage" as string | null,
  status = RequestAccessStatus.NOT_REQUESTED,
  groups = [] as object[],
  create = { statusCode: 200, body: {} } as object,
  strict = false,
} = {}) => {
  signIn();
  cy.intercept("GET", "**/api/users/username/*", { statusCode: 200, body: { username: "pat@idir", groups } });
  cy.intercept("GET", "**/api/admin-config/group-paths", {
    statusCode: 200,
    body: { "epic-centre": "CENTRE/SUPER_USER" },
  });
  cy.intercept("GET", "**/api/applications/request-catalog", { statusCode: 200, body: [engage(status)] }).as("catalog");
  cy.intercept("POST", "**/api/applications/7/access_request", create).as("create");
  const onHandled = cy.stub().as("onHandled");
  const page = <Page appName={appName ?? undefined} onHandled={onHandled} />;
  cy.mount(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={theme}>
        <AuthProvider {...OidcConfig}>
          <SignedIn>
            <UserProvider>
              {strict ? (
                <WhenLoaded>
                  <StrictMode>{page}</StrictMode>
                </WhenLoaded>
              ) : (
                page
              )}
            </UserProvider>
          </SignedIn>
        </AuthProvider>
        <SnackBarProvider />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  cy.wait("@catalog");
};

const requestsFiled = () => cy.get("@create.all");

describe("useRequestAccessOnArrival", () => {
  it("files one request for the app the user came from", () => {
    mount();

    cy.contains("Your request for EPIC.engage has been sent.").should("be.visible");
    requestsFiled().should("have.length", 1);
    cy.get("@onHandled").should("have.been.calledOnce");
  });

  it("files one request when StrictMode runs the effect twice", () => {
    mount({ strict: true });

    cy.contains("Your request for EPIC.engage has been sent.").should("be.visible");
    cy.get("@onHandled").should("have.been.calledOnce");
    requestsFiled().should("have.length", 1);
  });

  it("doesn't file a second request while one is pending", () => {
    mount({ status: RequestAccessStatus.PENDING });

    cy.contains("Your request for EPIC.engage was already sent.").should("be.visible");
    requestsFiled().should("have.length", 0);
  });

  it("doesn't file a request for an app the user can already open", () => {
    mount({ status: RequestAccessStatus.ACCESSED });

    cy.contains("You already have access to EPIC.engage.").should("be.visible");
    requestsFiled().should("have.length", 0);
  });

  it("leaves DST admins to assign their own access", () => {
    mount({ groups: [DST_ADMIN_GROUP] });

    cy.get("@onHandled").should("have.been.calledOnce");
    requestsFiled().should("have.length", 0);
  });

  it("ignores an app that can't be requested", () => {
    mount({ appName: "intranet" });

    cy.get("@onHandled").should("have.been.calledOnce");
    requestsFiled().should("have.length", 0);
  });

  it("does nothing when no app is named", () => {
    mount({ appName: null });

    cy.contains("Request Access").should("be.visible");
    cy.get("@onHandled").should("not.have.been.called");
    requestsFiled().should("have.length", 0);
  });

  it("tells the user when the request fails", () => {
    mount({ create: { statusCode: 400, body: { message: "This application is not available to request." } } });

    cy.contains("This application is not available to request.").should("be.visible");
  });
});
