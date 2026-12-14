import { alpha, ListItem, ListItemButton, ListItemIcon } from "@mui/material";
import { RouteType, useIsActive } from "./SideNavElements";
import { Link } from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { BCDesignTokens } from "epic.theme";
import { RailListItem } from "./RailListItem";

export const SubListItem = ({
  route,
  collapsed,
}: {
  route: RouteType;
  collapsed?: boolean;
}) => {
  const isActive = useIsActive(route.path);
  if (collapsed) return <RailListItem route={route} isActive={isActive} />;

  const Icon = route.icon;
  return (
    <ListItem
      key={`sub-list-${route?.name}`}
      sx={{ margin: 0, paddingY: 0, pr: 0 }}
    >
      <Link
        to={route.path}
        style={{
          textDecoration: "none",
          margin: 0,
          padding: 0,
          color: "inherit",
          width: "100%",
        }}
        activeProps={{
          style: {
            color: theme.palette.primary.main,
            fontWeight: isActive ? "bold" : "normal",
            width: "100%",
          },
        }}
      >
        <ListItemButton
          key={`sub-list-button-${route?.name}`}
          sx={{
            width: "100%",
            marginLeft: "40px",
            borderLeft: `1px solid ${theme.palette.divider}`,
            backgroundColor: isActive
              ? alpha(theme.palette.secondary.main, 0.1)
              : "inherit",
          }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: BCDesignTokens.themeGray100 }}>
            <Icon fontSize="small" />
          </ListItemIcon>
          <span
            key={`sub-list-text-${route?.name}`}
            style={{
              color: BCDesignTokens.themeGray100,
              fontWeight: isActive ? "bold" : "normal",
            }}
          >
            {route.name}
          </span>
        </ListItemButton>
      </Link>
    </ListItem>
  );
};
