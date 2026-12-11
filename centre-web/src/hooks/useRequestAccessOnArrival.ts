import { useEffect, useRef } from "react";
import { notify } from "@/components/Shared/Snackbar/snackbarStore";
import { useCurrentUser } from "@/contexts/UserContext";
import {
  useCreateAccessRequest,
  useGetRequestCatalogApplications,
} from "@/hooks/api/useApplications";
import { RequestAccessStatus } from "@/models/EpicApp";
import { getErrorMessage } from "@/utils/errorUtils";

const WILL_EMAIL = "You'll get an email when it has been processed.";

/**
 * Files one request for the named app, for apps that send users without access
 * here (/request-access?app=epic_engage) instead of emailing admins themselves.
 * onHandled should drop the app from the URL, so a refresh doesn't file again.
 */
export const useRequestAccessOnArrival = (
  appName: string | undefined,
  onHandled: () => void,
) => {
  const { isDstAdmin, isLoading: userLoading } = useCurrentUser();
  const { data: applications, refetch } = useGetRequestCatalogApplications();
  const { mutateAsync: createAccessRequest } = useCreateAccessRequest();
  const handled = useRef(false);

  useEffect(() => {
    if (!appName || !applications || userLoading || handled.current) return;
    handled.current = true;
    onHandled();

    const app = applications.find((item) => item.name === appName);
    // DST admins assign their own access, as the page tells them
    if (!app || isDstAdmin) return;
    if (app.status === RequestAccessStatus.ACCESSED) {
      notify.info(`You already have access to ${app.title}.`);
      return;
    }
    if (app.status === RequestAccessStatus.PENDING) {
      notify.info(`Your request for ${app.title} was already sent. ${WILL_EMAIL}`);
      return;
    }
    createAccessRequest(app.id)
      .then(() => {
        void refetch();
        notify.success(`Your request for ${app.title} has been sent. ${WILL_EMAIL}`);
      })
      .catch((error) =>
        notify.error(
          getErrorMessage(
            error,
            `Unable to send your request for ${app.title}. Please try again.`,
          ),
        ),
      );
  }, [appName, applications, userLoading, isDstAdmin, onHandled, createAccessRequest, refetch]);
};
