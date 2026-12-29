import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import { IconButton, Tooltip, useColorScheme } from "@mui/material";

export function ColorModeToggle() {
    const { mode, systemMode, setMode } = useColorScheme();
    const resolved = mode === "system" ? systemMode : mode;
    if (!resolved) return null;
    const next = resolved === "dark" ? "light" : "dark";

    return (
        <Tooltip title={`Switch to ${next} mode`}>
            <IconButton onClick={() => setMode(next)} aria-label={`Switch to ${next} mode`} color="inherit">
                {resolved === "dark" ? <LightModeOutlinedIcon /> : <DarkModeOutlinedIcon />}
            </IconButton>
        </Tooltip>
    );
}
