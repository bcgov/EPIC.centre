import { PageLoader } from "@/components/PageLoader";
import { List as RequestAccessTileList } from "@/components/RequestAccessTile/List";
import { LoadError } from "@/components/Shared/LoadError";
import { PageContainer } from "@/components/Shared/PageGrid";
import { useGetRequestCatalogApplications } from "@/hooks/api/useApplications";
import { useRequestAccessOnArrival } from "@/hooks/useRequestAccessOnArrival";
import { useCurrentUser } from "@/contexts/UserContext";
import { Box, Grid, Typography } from "@mui/material";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";

type RequestAccessSearch = {
  // An app the user was sent here from because they can't open it yet
  app?: string;
};

export const Route = createFileRoute("/_authenticated/request-access/")({
  validateSearch: (search: Record<string, unknown>): RequestAccessSearch =>
    typeof search.app === "string" ? { app: search.app } : {},
  component: RequestAccess,
});

function RequestAccess() {
  const {
    data: applications = [],
    isPending,
    isError,
    refetch,
  } = useGetRequestCatalogApplications();
  const { isAdmin } = useCurrentUser();
  const { app } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const clearApp = useCallback(
    () => navigate({ search: {}, replace: true }),
    [navigate],
  );
  useRequestAccessOnArrival(app, clearApp);

  if (isPending) {
    return <PageLoader />;
  }

  if (isError) {
    return (
      <LoadError
        message="Unable to load the applications you can request. Please try again."
        onRetry={refetch}
      />
    );
  }

  return (
    <PageContainer>
      <Grid container spacing={0}>
        <Grid item xs={12}>
          <Typography variant="h2" fontWeight={"bold"}>
            Request Access
          </Typography>
        </Grid>
        <Grid item xs={12}>
          <Typography variant="body1">
            Request access to EPIC applications based on your role and
            responsibilities.
          </Typography>
        </Grid>
        {!isAdmin && (<Grid item xs={12} mt="32px">
          <Typography variant="body1" fontWeight={"bold"}>
            You will receive an email when your request has been processed.
          </Typography>
        </Grid>)}
        {isAdmin && (
          <Grid item xs={12} mt="32px">
            <Box
              sx={{
                backgroundColor: "#FEF1D8",
                border: "1px solid #F8BB47",
                borderRadius: "4px",
                padding: "8px",
                maxWidth: "1060px",
              }}
            >
              <Typography
                variant="body1"
                sx={{
                  fontSize: "16px",
                  fontStyle: "normal",
                  fontWeight: 400,
                  lineHeight: "27.008px",
                }}
              >
                As a EPIC.auth Superuser, you can assign yourself Access Levels for all the EPIC applications from your EPIC.auth user profile.
              </Typography>
            </Box>
          </Grid>
        )}
        <Grid container item xs={12} mt="32px">
          <RequestAccessTileList items={applications} />
        </Grid>
      </Grid>
    </PageContainer>
  );
}
