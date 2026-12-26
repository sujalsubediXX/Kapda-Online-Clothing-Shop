import React, { ReactNode } from "react";
import {
  ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { radius, space, useTheme, money } from "../theme";

export function Screen({ children, edges = ["top"] }: { children: ReactNode; edges?: ("top" | "bottom")[] }) {
  const t = useTheme();
  return <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.bg }}>{children}</SafeAreaView>;
}

export function Button({
  title, onPress, variant = "primary", loading, disabled, icon, style,
}: {
  title: string; onPress: () => void; variant?: "primary" | "accent" | "outline" | "ghost" | "danger";
  loading?: boolean; disabled?: boolean; icon?: keyof typeof Ionicons.glyphMap; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const bg = variant === "primary" ? t.primary : variant === "accent" ? t.accent : variant === "danger" ? t.danger : "transparent";
  const fg = variant === "primary" ? t.onPrimary : variant === "accent" ? t.onAccent : variant === "danger" ? "#fff" : t.ink;
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        { height: 52, borderRadius: radius.md, backgroundColor: bg, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, paddingHorizontal: space.xl, opacity: off ? 0.5 : pressed ? 0.85 : 1 },
        variant === "outline" && { borderWidth: 1.5, borderColor: t.ink },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={{ color: fg, fontSize: 16, fontWeight: "700", letterSpacing: 0.2 }}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Input({ label, error, style, ...p }: TextInputProps & { label?: string; error?: string | null }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: t.ink, fontWeight: "600", fontSize: 14 }}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={t.muted}
        accessibilityLabel={label}
        {...p}
        style={[{ height: 50, borderRadius: radius.md, borderWidth: 1, borderColor: error ? t.danger : t.line, backgroundColor: t.surface, color: t.ink, paddingHorizontal: space.lg, fontSize: 16 }, style]}
      />
      {error ? <Text style={{ color: t.danger, fontSize: 13 }}>{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress, swatch, disabled }: { label: string; selected?: boolean; onPress?: () => void; swatch?: string; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      style={{
        flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: radius.pill,
        borderWidth: 1.5, borderColor: selected ? t.ink : t.line, backgroundColor: selected ? t.ink : t.surface, opacity: disabled ? 0.4 : 1,
      }}
    >
      {swatch ? <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: swatch, borderWidth: 1, borderColor: t.line }} /> : null}
      <Text style={{ color: selected ? t.bg : t.ink, fontWeight: "600", textDecorationLine: disabled ? "line-through" : "none" }}>{label}</Text>
    </Pressable>
  );
}

export function Price({ price, was, size = 16, currency }: { price: number; was?: number; size?: number; currency?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
      <Text style={{ color: was ? t.sale : t.ink, fontSize: size, fontWeight: "800" }}>{money(price, currency)}</Text>
      {was ? <Text style={{ color: t.muted, fontSize: size * 0.8, textDecorationLine: "line-through" }}>{money(was, currency)}</Text> : null}
    </View>
  );
}

export function Stars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }} accessibilityLabel={`Rated ${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} name={value >= i - 0.25 ? "star" : value >= i - 0.75 ? "star-half" : "star-outline"} size={size} color={t.accent} />
      ))}
      {count !== undefined ? <Text style={{ color: t.muted, fontSize: size - 1, marginLeft: 4 }}>({count})</Text> : null}
    </View>
  );
}

export function Stepper({ value, onChange, min = 1, max = 10 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  const t = useTheme();
  const btn = (icon: "remove" | "add", disabled: boolean, next: number, label: string) => (
    <Pressable onPress={() => !disabled && onChange(next)} accessibilityLabel={label} hitSlop={6}
      style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: t.line, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.35 : 1 }}>
      <Ionicons name={icon} size={18} color={t.ink} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      {btn("remove", value <= min, value - 1, "Decrease quantity")}
      <Text style={{ color: t.ink, fontWeight: "700", minWidth: 18, textAlign: "center" }}>{value}</Text>
      {btn("add", value >= max, value + 1, "Increase quantity")}
    </View>
  );
}

export function Loading() {
  const t = useTheme();
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40 }}><ActivityIndicator color={t.ink} size="large" /></View>;
}

export function EmptyState({ icon, title, body, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; body?: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 10 }}>
      <Ionicons name={icon} size={44} color={t.muted} />
      <Text style={{ color: t.ink, fontSize: 20, fontWeight: "800", textAlign: "center" }}>{title}</Text>
      {body ? <Text style={{ color: t.muted, fontSize: 15, textAlign: "center", lineHeight: 21 }}>{body}</Text> : null}
      {action ? <View style={{ marginTop: 10, alignSelf: "stretch" }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title="That didn't load"
      body={message ?? "Check your connection and try again."}
      action={onRetry ? <Button title="Try again" onPress={onRetry} variant="outline" /> : undefined}
    />
  );
}
