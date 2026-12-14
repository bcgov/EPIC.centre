import { SvgIconComponent } from "@mui/icons-material";
import { useRouterState } from "@tanstack/react-router";

export interface RouteType {
  name: string;
  path: string;
  icon: SvgIconComponent;
}

export const useIsActive = (path: string) => {
  const currentPath = useRouterState({ select: (s) => s.location.pathname });
  return currentPath === path || currentPath.includes(path);
};
