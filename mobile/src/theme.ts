import { useColorScheme } from "react-native";

export interface Theme {
  dark: boolean;
  bg: string; surface: string; ink: string; muted: string; line: string;
  accent: string; onAccent: string; primary: string; onPrimary: string;
  danger: string; success: string; sale: string;
}

const light: Theme = {
  dark: false, bg: "#F5F6F8", surface: "#FFFFFF", ink: "#141629", muted: "#6B7080", line: "#E3E5EB",
  accent: "#F0A202", onAccent: "#141629", primary: "#141629", onPrimary: "#FFFFFF",
  danger: "#C0392B", success: "#2E7D5B", sale: "#C0392B",
};
const dark: Theme = {
  dark: true, bg: "#0E0F1A", surface: "#171929", ink: "#F2F3F7", muted: "#9A9EB2", line: "#2A2D42",
  accent: "#F0A202", onAccent: "#141629", primary: "#F0A202", onPrimary: "#141629",
  danger: "#E5695C", success: "#4CB58A", sale: "#E5695C",
};

export const useTheme = (): Theme => (useColorScheme() === "dark" ? dark : light);

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, md: 10, lg: 16, pill: 999 };

export const money = (n: number, currency = "NPR") => {
  const s = Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return currency === "NPR" ? `Rs ${s}` : `${currency} ${s}`;
};
