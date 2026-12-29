import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
    cssVariables: true,
    colorSchemes: {
        light: {
            palette: {
                primary: { main: "#0f766e" },
                secondary: { main: "#6366f1" },
                background: { default: "#f5f7fa", paper: "#ffffff" },
            },
        },
        dark: {
            palette: {
                primary: { main: "#2dd4bf" },
                secondary: { main: "#a5b4fc" },
                background: { default: "#0b1120", paper: "#111827" },
            },
        },
    },
    shape: { borderRadius: 10 },
    typography: {
        fontFamily: '"Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        h4: { fontWeight: 700 },
        h5: { fontWeight: 700 },
        h6: { fontWeight: 600 },
        button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
        MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: "none" } } },
        MuiCard: { styleOverrides: { root: ({ theme }) => ({ border: `1px solid ${theme.vars?.palette.divider}` }) } },
        MuiTableCell: { styleOverrides: { head: { fontWeight: 600 } } },
    },
});
