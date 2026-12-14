import { useState } from "react";
import { Box, IconButton, List, Tooltip } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { theme } from "@/styles/theme";
import Routes from "./Routes";

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 48;
// Kept across reloads, so the menu stays as the user left it
export const SIDE_NAV_COLLAPSED_KEY = "epic_centre_side_nav_collapsed";

const readCollapsed = () => {
  try {
    return localStorage.getItem(SIDE_NAV_COLLAPSED_KEY) === "true";
  } catch {
    return false;
  }
};

export default function SideNavBar() {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const toggle = () => {
    const next = !collapsed;
    try {
      localStorage.setItem(SIDE_NAV_COLLAPSED_KEY, String(next));
    } catch {
      // Storage off: the choice still holds until the page reloads
    }
    setCollapsed(next);
  };

  return (
    <div style={{ height: "100%" }}>
      <Box
        component="nav"
        aria-label="Main"
        sx={{
          borderRight: "1px solid #0000001A",
          width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH,
          transition: theme.transitions.create("width", {
            duration: theme.transitions.duration.shorter,
          }),
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          height: "calc(100vh - 88px)",
          zIndex: 0,
          position: "static",
          overflow: "clip",
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: collapsed ? "center" : "flex-end",
            pt: 1,
            px: 1,
          }}
        >
          <Tooltip title={collapsed ? "Expand menu" : "Collapse menu"} placement="right">
            <IconButton size="small" onClick={toggle} aria-controls="side-nav-links">
              {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            </IconButton>
          </Tooltip>
        </Box>
        {/* Full width while it opens, so labels are clipped, not reflowed, as it grows */}
        <List
          id="side-nav-links"
          sx={{ width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
        >
          <Routes collapsed={collapsed} />
        </List>
      </Box>
    </div>
  );
}
