import { ThemeProvider, CssBaseline, Box, Stack, Button, Chip, TextField, Typography, Paper, ToggleButton, ToggleButtonGroup, useColorScheme } from "@mui/material";
import { createDsTheme } from "@ds/tokens/mui";
import * as tokens from "@ds/tokens";
import { paletteMap, get } from "./theme.js";

const theme = createDsTheme();

export default function App() {
  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline />
      <Demo />
    </ThemeProvider>
  );
}

function Demo() {
  // MUI sets data-theme on <html>, which also switches the @ds/tokens CSS variables.
  const { mode, setMode } = useColorScheme();
  if (!mode) return null;

  return (
      <Box sx={{ p: 6, maxWidth: 960, mx: "auto" }}>
        <Typography variant="caption" color="error">PROTOTYPE · ใช้ package @ds/tokens (ข้อมูลจาก Figma Design-System ดึงเมื่อ 2026-12-04)</Typography>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", my: 4 }}>
          <Typography variant="h6">Figma tokens → Style Dictionary → MUI</Typography>
          <ToggleButtonGroup exclusive size="small" value={mode} onChange={(_, m) => m && setMode(m)}>
            <ToggleButton value="light">Light</ToggleButton>
            <ToggleButton value="dark">Dark</ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        <Paper variant="outlined" sx={{ p: 6, mb: 6 }}>
          <Typography variant="body2" sx={{ mb: 4 }}>1. MUI component ปกติ ไม่ได้แก้อะไร แค่ใส่ theme ที่สร้างจาก token</Typography>
          <Stack direction="row" spacing={3} sx={{ flexWrap: "wrap", alignItems: "center" }}>
            <Button variant="contained">Primary</Button>
            <Button variant="contained" color="secondary">Secondary</Button>
            <Button variant="outlined">Outlined</Button>
            <Button variant="text">Text</Button>
            <Button variant="contained" color="error">Negative</Button>
            <Button variant="contained" disabled>Disabled</Button>
            <Chip label="Chip" color="primary" />
            <TextField size="small" label="Input" />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 6, mb: 6 }}>
          <Typography variant="body2" sx={{ mb: 4 }}>2. ไม่ใช้ MUI ใช้ CSS variables ตรงๆ (ทีมที่ไม่ได้ใช้ MUI ใช้แบบนี้ได้)</Typography>
          <button
            style={{
              background: "var(--semantic-color-surface-action-action-primary)",
              color: "var(--semantic-color-content-action-on-action-primary)",
              fontFamily: "var(--typography-label-medium-font-family)",
              fontSize: "var(--typography-label-medium-font-size)",
              fontWeight: "var(--typography-label-medium-font-weight)",
              lineHeight: "var(--typography-label-medium-line-height)",
              borderRadius: "var(--radius-radius25)",
              height: "var(--action-space-height-medium)",
              padding: "0 var(--spacing-general-space4)",
              border: "none",
            }}
          >
            Plain button with CSS variables
          </button>
        </Paper>

        <Paper variant="outlined" sx={{ p: 6 }}>
          <Typography variant="body2" sx={{ mb: 4 }}>3. ช่องไหนของ MUI ใช้ token ตัวไหน (ค่าของ {mode}) ✓ = ค่าใน theme ตรงกับ token</Typography>
          <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", fontSize: 14, "& td": { py: 1, borderBottom: 1, borderColor: "divider" } }}>
            <tbody>
              {paletteMap.map(([muiPath, tokenPath]) => {
                const value = get(tokens[mode], tokenPath);
                const matches = get(theme.colorSchemes[mode].palette, muiPath) === value;
                return (
                  <tr key={muiPath}>
                    <td><code>{muiPath}</code></td>
                    <td><code>{tokenPath}</code></td>
                    <td><Box component="span" sx={{ display: "inline-block", width: 14, height: 14, mr: 1, verticalAlign: "middle", bgcolor: value, border: 1, borderColor: "divider" }} /><code>{value}</code> {matches ? "✓" : "✗"}</td>
                  </tr>
                );
              })}
            </tbody>
          </Box>
        </Paper>
      </Box>
  );
}
