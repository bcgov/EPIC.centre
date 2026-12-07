import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import {
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { CentreLink } from "@/components/Shared/CentreLink";
import { AUTH_TABS } from "../authTabs";

/** Returns to the EPIC.auth tab the user was opened from, or to All Users when opened another way. */
export const BackToAuthTable = () => {
  const router = useRouter();
  const navigate = useNavigate();
  const fromTab = useRouterState({
    select: (state) => state.location.state.authTab,
  });
  const tab = AUTH_TABS.find(({ hash }) => hash === fromTab);

  const goBack = () => {
    if (tab) {
      // The tab is the page before this one; going back keeps the browser's history tidy
      router.history.back();
    } else {
      navigate({ to: "/request-access/auth", hash: "all-users" });
    }
  };

  return (
    <CentreLink
      component="button"
      type="button"
      onClick={goBack}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.5,
        font: "inherit",
        mb: 2,
      }}
    >
      <ArrowBackIcon fontSize="small" />
      Back to {tab?.label ?? "All Users"}
    </CentreLink>
  );
};
