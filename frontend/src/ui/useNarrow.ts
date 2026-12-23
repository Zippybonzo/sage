import { useMediaQuery, useTheme } from "@mui/material";

export default function useNarrow(): boolean {
    return useMediaQuery(useTheme().breakpoints.down("md"), { noSsr: true });
}
