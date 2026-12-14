import { alpha, ListItem, ListItemButton, SxProps, Tooltip } from "@mui/material";
import { Link } from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { RouteType } from "./SideNavElements";

/** A nav link as its icon alone, for the collapsed side nav. The tooltip names it. */
export const RailListItem = ({
  route,
  isActive,
  main,
  sx,
}: {
  route: RouteType;
  isActive: boolean;
  main?: boolean;
  sx?: SxProps;
}) => {
  const Icon = route.icon;
  // Only the current page gets a bar; sub items never do, so they read as nested
  const barColor = main && isActive ? theme.palette.primary.main : "transparent";
  return (
    <ListItem disablePadding sx={sx}>
      <Tooltip title={route.name} placement="right">
        <Link to={route.path} style={{ width: "100%" }}>
          <ListItemButton
            sx={{
              justifyContent: "center",
              px: 0,
              // Same width either way, so every icon lines up
              borderLeft: `4px solid ${barColor}`,
              backgroundColor: isActive
                ? alpha(theme.palette.secondary.main, 0.1)
                : "inherit",
            }}
          >
            <Icon sx={{ color: alpha(theme.palette.primary.main, 0.8) }} />
          </ListItemButton>
        </Link>
      </Tooltip>
    </ListItem>
  );
};
