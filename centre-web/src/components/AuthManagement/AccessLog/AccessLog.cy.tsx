import { ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { User } from "oidc-client-ts";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { BCDesignTokens } from "epic.theme";
import { theme } from "@/styles/theme";
import { OidcConfig } from "@/utils/config";
import { AccessAuditAction, AccessAuditEntry } from "@/models/AccessAudit";
import { AccessLog } from ".";

dayjs.extend(utc);

// Requests read the access token from the stored sign-in
const signIn = () => {
  const user = new User({
    access_token: "token",
    token_type: "Bearer",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    profile: { sub: "admin", iss: "", aud: "", exp: 0, iat: 0, preferred_username: "admin@idir" },
  });
  sessionStorage.setItem(`oidc.user:${OidcConfig.authority}:${OidcConfig.client_id}`, user.toStorageString());
};

// IDIR usernames are "<guid>@idir"; the names come from EPIC.auth
const JANE = { username: "1f2e3d4c5b6a@idir", name: "Jane Smith" };
const DANA = { username: "7a8b9c0d1e2f@idir", name: "Dana Lee" };
const BOB = { username: "a1b2c3d4e5f6@idir", name: "Bob Jones" };
const CAROL = { username: "c0c1c2c3c4c5@idir", name: "Carol White" };
const UNKNOWN = "e5e5e5e5e5e5@idir";

const entry = (id: number, fields: Partial<AccessAuditEntry>): AccessAuditEntry => ({
  id,
  created_date: `2026-12-0${8 - id}T18:05:00`,
  actor: JANE.username,
  actor_name: JANE.name,
  action: AccessAuditAction.GRANT,
  target_user: BOB.username,
  target_user_name: BOB.name,
  app_name: "epic_track",
  group_path: "TRACK/VIEWER",
  access_request_id: null,
  succeeded: true,
  detail: null,
  ...fields,
});

// Newest first, as the API sends them
const ENTRIES = [
  entry(1, {}),
  entry(2, {
    action: AccessAuditAction.UPDATE_USER,
    target_user: CAROL.username,
    target_user_name: CAROL.name,
    app_name: null,
    group_path: null,
    detail: '{"enabled": false}',
  }),
  entry(3, {
    action: AccessAuditAction.REVOKE,
    actor: DANA.username,
    actor_name: DANA.name,
    app_name: "epic_compliance",
    group_path: "COMPLIANCE",
    succeeded: false,
    detail: "EPIC.auth returned 403",
  }),
  entry(4, {
    action: AccessAuditAction.UPDATE_USER,
    app_name: null,
    group_path: null,
    succeeded: false,
    detail: '{"firstName": "Bob", "lastName": "Jones"}; EPIC.auth could not be reached: ConnectionError',
  }),
  entry(5, {
    action: AccessAuditAction.DENY,
    target_user: UNKNOWN,
    target_user_name: null,
    group_path: null,
    access_request_id: 9,
  }),
];

const mountLog = (response: { statusCode: number; body: unknown }) => {
  signIn();
  cy.intercept("GET", "**/api/access-audit", response).as("log");
  cy.viewport(1400, 900);
  cy.mount(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={theme}>
        <AccessLog />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  cy.wait("@log");
};

// The browser reports colours as rgb(); the theme defines them in hex
const rgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

const rows = () => cy.get("tbody tr");
const row = (index: number) => rows().eq(index);
const search = () => cy.get('input[aria-label="Search by admin or user name"]');

describe("AccessLog", () => {
  it("describes each change in words, by name, with the time in the viewer's zone", () => {
    mountLog({ statusCode: 200, body: ENTRIES });

    row(0).within(() => {
      cy.contains(dayjs.utc("2026-12-07T18:05:00").local().format("YYYY-MM-DD HH:mm"));
      cy.get("td").eq(1).should("have.text", JANE.name);
      cy.contains("Granted access");
      cy.get("td").eq(3).should("have.text", BOB.name);
      cy.contains("EPIC.track");
      cy.contains("Set to VIEWER");
      cy.contains("Succeeded");
    });
    row(1).within(() => {
      cy.contains("Updated account");
      cy.contains("Disabled account");
      cy.get("td").eq(4).should("have.text", "--");
    });
    row(4).within(() => {
      cy.contains("Denied request");
      cy.get("td").eq(3).should("have.text", UNKNOWN);
      cy.get("td").eq(5).should("have.text", "--");
    });
  });

  it("shows the username on hover, to tell apart people who share a name", () => {
    mountLog({ statusCode: 200, body: ENTRIES });

    row(0).contains(BOB.name).trigger("mouseover");
    cy.get('[role="tooltip"]').should("have.text", BOB.username);
  });

  it("shows why EPIC.auth refused or failed a change", () => {
    mountLog({ statusCode: 200, body: ENTRIES });

    row(2).within(() => {
      cy.contains("Removed all access");
      cy.get("td").eq(6).within(() => {
        cy.contains("Failed").should("have.css", "color", rgb(theme.palette.error.main));
        cy.contains("span", "EPIC.auth returned 403");
      });
    });
    row(3).within(() => {
      cy.contains("Renamed to Bob Jones");
      cy.get("td").eq(6).should("contain.text", "Failed").and("contain.text", "EPIC.auth could not be reached: ConnectionError");
    });
  });

  it("finds admins and users by name or username, and filters by action", () => {
    mountLog({ statusCode: 200, body: ENTRIES });

    search().type("DANA");
    cy.get("tbody tr").should("have.length", 1).and("contain.text", "Revoked access");

    search().clear().type("bob jones");
    cy.get("tbody tr").should("have.length", 3);

    search().clear().type("e5e5");
    cy.get("tbody tr").should("have.length", 1).and("contain.text", "Denied request");

    search().clear();
    cy.get("#access-log-action-filter-label").parent().find('[role="combobox"]').click();
    cy.get('[role="option"]').contains("Updated account").click();
    cy.get("tbody tr").should("have.length", 2);
  });

  it("keeps its search for when the admin comes back", () => {
    mountLog({ statusCode: 200, body: ENTRIES });
    search().type("dana");
    rows().should("have.length", 1);

    cy.mount(<div>Another tab</div>);
    mountLog({ statusCode: 200, body: ENTRIES });

    search().should("have.value", "dana");
    rows().should("have.length", 1);
  });

  it("filters by application, which leaves out account updates", () => {
    mountLog({ statusCode: 200, body: ENTRIES });

    cy.get("#access-log-app-filter-label").parent().find('[role="combobox"]').click();
    cy.get('[role="option"]').contains("EPIC.track").click();
    cy.get("tbody tr").should("have.length", 2);
    cy.get("tbody").should("not.contain.text", "Updated account");
  });

  it("goes back to the last page left when a search shrinks the list", () => {
    const many = Array.from({ length: 12 }, (_, i) =>
      entry(i + 1, {
        created_date: `2026-11-${21 - i}T18:05:00`,
        ...(i < 3 ? { actor: DANA.username, actor_name: DANA.name } : {}),
      }),
    );
    mountLog({ statusCode: 200, body: many });

    cy.get('button[aria-label="Go to next page"]').click();
    rows().should("have.length", 2);

    search().type("dana");
    rows().should("have.length", 3).each(($row) => expect($row.text()).to.contain(DANA.name));
  });

  it("sorts by any column, newest first until asked otherwise", () => {
    mountLog({ statusCode: 200, body: ENTRIES });
    const heading = (label: string) => cy.contains("th", label);

    heading("Date").should("have.attr", "aria-sort", "descending");

    heading("Admin").find("span").first().click();
    heading("Admin").should("have.attr", "aria-sort", "ascending");
    row(0).should("contain.text", DANA.name);

    heading("Admin").find("span").first().click();
    row(4).should("contain.text", DANA.name);

    heading("User").find("span").first().click();
    row(0).should("contain.text", BOB.name);
    row(4).should("contain.text", UNKNOWN);

    heading("Result").find("span").first().click();
    row(0).should("contain.text", "EPIC.auth could not be reached");

    heading("Date").find("span").first().click();
    row(0).should("contain.text", "Granted access");
    heading("Date").find("span").first().click();
    row(0).should("contain.text", "Denied request");
  });

  it("shows headings in readable text", () => {
    mountLog({ statusCode: 200, body: ENTRIES });

    cy.contains("th", "Admin").should("have.css", "color", rgb(BCDesignTokens.typographyColorSecondary));
  });

  it("says when there is nothing to show", () => {
    mountLog({ statusCode: 200, body: [] });

    cy.contains("No access changes found");
  });

  it("says when the log can't be loaded", () => {
    mountLog({ statusCode: 403, body: { message: "User does not have permission to view the access log." } });

    cy.contains("Error loading the access log");
  });
});
