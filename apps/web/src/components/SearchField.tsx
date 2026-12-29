import SearchIcon from "@mui/icons-material/Search";
import { InputAdornment, TextField } from "@mui/material";

interface SearchFieldProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}

export function SearchField({ value, onChange, placeholder }: SearchFieldProps) {
    return (
        <TextField
            size="small"
            type="search"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            sx={{ minWidth: { sm: 320 } }}
            slotProps={{
                htmlInput: { "aria-label": placeholder },
                input: {
                    startAdornment: (
                        <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                        </InputAdornment>
                    ),
                },
            }}
        />
    );
}
