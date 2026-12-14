import { List, ThemeProvider } from "@mui/material";
import { hexToRgb } from "@mui/material/styles";
import AdminPanelSettingsOutlined from "@mui/icons-material/AdminPanelSettingsOutlined";
import LockOpenOutlined from "@mui/icons-material/LockOpenOutlined";
import RocketLaunchOutlined from "@mui/icons-material/RocketLaunchOutlined";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { MainListItem } from "./MainListItem";
import { SubListItem } from "./SubListItem";

// The collapsed nav's items as Routes lays them out, on the given page
const mountRailAt = (path: string) => {
  const rootRoute = createRootRoute({
    component: () => (
      <List sx={{ width: 48 }}>
        <MainListItem
          collapsed
          route={{ name: "Launchpad", path: "/launchpad", icon: RocketLaunchOutlined }}
        />
        <MainListItem
          collapsed
          route={{ name: "Request Access", path: "/request-access", icon: LockOpenOutlined }}
        />
        <SubListItem
          collapsed
          route={{ name: "EPIC.auth", path: "/request-access/auth", icon: AdminPanelSettingsOutlined }}
        />
      </List>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  cy.mount(
    <ThemeProvider theme={theme}>
      <RouterProvider router={router} />
    </ThemeProvider>,
  );
};

const BLUE = hexToRgb(theme.palette.primary.main);
const NO_BAR = "rgba(0, 0, 0, 0)";

const barOf = (name: string, color: string) =>
  cy
    .get(`a[aria-label="${name}"] [role="button"]`)
    .should("have.css", "border-left-color", color);

describe("RailListItem", () => {
  it("puts the blue bar on the current page only", () => {
    mountRailAt("/launchpad");
    barOf("Launchpad", BLUE);
    barOf("Request Access", NO_BAR);
    barOf("EPIC.auth", NO_BAR);
  });

  it("keeps the bar on Request Access, not EPIC.auth, on an EPIC.auth page", () => {
    mountRailAt("/request-access/auth");
    barOf("Request Access", BLUE);
    barOf("EPIC.auth", NO_BAR);
    barOf("Launchpad", NO_BAR);
  });
});
