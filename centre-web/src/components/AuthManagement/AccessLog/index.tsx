import {
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import { useMemo } from "react";
import {
  dropdownInputSx,
  dropdownLabelSx,
} from "@/components/Shared/filterDropdownStyles";
import { useAccessAudit } from "@/hooks/api/useAccessAudit";
import { useRememberedState } from "@/hooks/useRememberedState";
import { AccessAuditAction } from "@/models/AccessAudit";
import { ALL_USERS_FILTER_APP_NAMES } from "@/models/EpicApp";
import { getAppChipTitle } from "../utils";
import { AccessLogTable } from "./AccessLogTable";
import { ACTION_LABELS } from "./utils";

const ALL_VALUE = "";
const DROPDOWN_MIN_WIDTH = 220;

/** The access changes made through Centre that the signed-in admin may see, newest first. */
export const AccessLog = () => {
  const { data: entries = [], isLoading, isError } = useAccessAudit();
  const [search, setSearch] = useRememberedState("access-log.search", "");
  const [appName, setAppName] = useRememberedState("access-log.app", ALL_VALUE);
  const [action, setAction] = useRememberedState("access-log.action", ALL_VALUE);

  const filteredEntries = useMemo(() => {
    const term = search.trim().toLowerCase();
    return entries.filter(
      (entry) =>
        (!term ||
          [
            entry.actor_name,
            entry.actor,
            entry.target_user_name,
            entry.target_user,
          ].some((value) => value?.toLowerCase().includes(term))) &&
        (!appName || entry.app_name === appName) &&
        (!action || entry.action === action),
    );
  }, [entries, search, appName, action]);

  return (
    <Grid container spacing={2} mt={"1em"}>
      <Grid item xs={12}>
        <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
          <TextField
            variant="outlined"
            placeholder="Search by admin or user name"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            inputProps={{ "aria-label": "Search by admin or user name" }}
            InputProps={{
              startAdornment: (
                <SearchIcon
                  sx={{ color: "#7B90A7", height: "30px", width: "30px" }}
                />
              ),
            }}
            sx={{
              width: "360px",
              "& .MuiInputBase-input::placeholder": {
                color: "#9F9D9C",
                opacity: 1,
              },
            }}
          />
          <FormControl
            size="small"
            sx={{ minWidth: DROPDOWN_MIN_WIDTH, ...dropdownLabelSx }}
          >
            <InputLabel id="access-log-app-filter-label">Application</InputLabel>
            <Select
              labelId="access-log-app-filter-label"
              value={appName}
              label="Application"
              onChange={(event) => setAppName(event.target.value)}
              sx={dropdownInputSx}
            >
              <MenuItem value={ALL_VALUE}>All</MenuItem>
              {ALL_USERS_FILTER_APP_NAMES.map((name) => (
                <MenuItem key={name} value={name}>
                  {getAppChipTitle(name)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl
            size="small"
            sx={{ minWidth: DROPDOWN_MIN_WIDTH, ...dropdownLabelSx }}
          >
            <InputLabel id="access-log-action-filter-label">Action</InputLabel>
            <Select
              labelId="access-log-action-filter-label"
              value={action}
              label="Action"
              onChange={(event) => setAction(event.target.value)}
              sx={dropdownInputSx}
            >
              <MenuItem value={ALL_VALUE}>All</MenuItem>
              {Object.values(AccessAuditAction).map((value) => (
                <MenuItem key={value} value={value}>
                  {ACTION_LABELS[value]}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Grid>
      <Grid item xs={12}>
        <AccessLogTable
          entries={filteredEntries}
          isLoading={isLoading}
          isError={isError}
        />
      </Grid>
    </Grid>
  );
};
