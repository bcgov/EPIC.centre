import {
  alpha,
  ListItem,
  ListItemButton,
  ListItemIcon,
  SxProps,
} from "@mui/material";
import { RouteType, useIsActive } from "./SideNavElements";
import { Link } from "@tanstack/react-router";
import { theme } from "@/styles/theme";
import { RailListItem } from "./RailListItem";

export const MainListItem = ({
  route,
  collapsed,
  sx,
}: {
  route: RouteType;
  collapsed?: boolean;
  sx?: SxProps;
}) => {
  const isActive = useIsActive(route.path);
  if (collapsed) return <RailListItem route={route} isActive={isActive} main sx={sx} />;

  const Icon = route.icon;
  return (
    <ListItem key={route.name} sx={{ py: 0, pr: 0, ...sx }}>
      <Link
        to={route.path}
        style={{
          color: theme.palette.primary.light,
          fontWeight: "bold",
          textDecoration: "none",
          width: "100%",
        }}
      >
        <ListItemButton
          sx={{
            // Tight, so "Application URLs/SSL" still fits on one line beside its icon
            pl: 1,
            pr: 1,
            backgroundColor: isActive
              ? alpha(theme.palette.secondary.main, 0.1)
              : theme.palette.primary.light,
            borderLeft: `4px solid ${theme.palette.primary.main}`,
          }}
        >
          <ListItemIcon
            sx={{ minWidth: 32, color: alpha(theme.palette.primary.main, 0.8) }}
          >
            <Icon />
          </ListItemIcon>
          <span
            style={{
              color: alpha(theme.palette.primary.main, 0.8),
            }}
          >
            {route.name}
          </span>
        </ListItemButton>
      </Link>
    </ListItem>
  );
};
