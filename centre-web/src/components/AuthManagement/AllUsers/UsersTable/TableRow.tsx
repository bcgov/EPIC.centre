import { GreenBadge, GreyBadge } from "@/components/Shared/Badges";
import { CentreLink } from "@/components/Shared/CentreLink";
import {
  CentreClickableRow,
  CentreTableCell,
} from "@/components/Shared/CentreTable";
import { CentreUserListItem } from "@/models/CentreUser";
import { useNavigate } from "@tanstack/react-router";
import { accountStatus, lastFirstName } from "../../utils";

type Props = {
  readonly user: CentreUserListItem;
};

export default function UsersTableRow({ user }: Props) {
  const navigate = useNavigate();
  const status = accountStatus(user);

  const openUser = () => {
    navigate({
      to: "/request-access/auth/users/$username",
      params: { username: user.username },
      state: { authTab: "all-users" },
    });
  };

  return (
    <CentreClickableRow onOpen={openUser}>
      <CentreTableCell>
        <CentreLink
          component="button"
          type="button"
          onClick={openUser}
          sx={{ font: "inherit", textAlign: "left" }}
        >
          {lastFirstName(user)}
        </CentreLink>
      </CentreTableCell>
      <CentreTableCell sx={{ wordBreak: "break-word" }}>
        {user.email || "--"}
      </CentreTableCell>
      <CentreTableCell>
        {status === "" && "--"}
        {status === "Active" && <GreenBadge label="Active" />}
        {status === "Inactive" && <GreyBadge label="Inactive" />}
      </CentreTableCell>
    </CentreClickableRow>
  );
}
