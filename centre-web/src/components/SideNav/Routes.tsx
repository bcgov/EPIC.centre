import { BCDesignTokens } from "epic.theme";
import AdminPanelSettingsOutlined from "@mui/icons-material/AdminPanelSettingsOutlined";
import LinkOutlined from "@mui/icons-material/LinkOutlined";
import LockOpenOutlined from "@mui/icons-material/LockOpenOutlined";
import MapOutlined from "@mui/icons-material/MapOutlined";
import RocketLaunchOutlined from "@mui/icons-material/RocketLaunchOutlined";
import { MainListItem } from "./MainListItem";
import { SubListItem } from "./SubListItem";
import { useCurrentUser } from "@/contexts/UserContext";
import { AppConfig } from "@/utils/config";

export default function Routes({ collapsed }: { collapsed?: boolean }) {
  const { isAdmin, canViewApplicationUrls, canViewMap } = useCurrentUser();

  return (
    <>
      <MainListItem
        route={{
          name: "Launchpad",
          path: "/launchpad",
          icon: RocketLaunchOutlined,
        }}
        collapsed={collapsed}
        sx={{ mb: BCDesignTokens.layoutMarginSmall }}
      />
      <MainListItem
        route={{
          name: "Request Access",
          path: "/request-access",
          icon: LockOpenOutlined,
        }}
        collapsed={collapsed}
      />
      {isAdmin && (
        <SubListItem
          key={`sub-list-auth-management`}
          route={{
            name: "EPIC.auth",
            path: `/request-access/auth`,
            icon: AdminPanelSettingsOutlined,
          }}
          collapsed={collapsed}
        />
      )}
      {AppConfig.mapEnabled && canViewMap && (
        <MainListItem
          route={{
            name: "Map",
            path: "/map",
            icon: MapOutlined,
          }}
          collapsed={collapsed}
        />
      )}
      {canViewApplicationUrls && (
        <MainListItem
          route={{
            name: "Application URLs/SSL",
            path: "/application-urls",
            icon: LinkOutlined,
          }}
          collapsed={collapsed}
        />
      )}
    </>
  );
}
