import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import type { User } from "../api/types";
import { useAuth } from "../store/auth";
import { Button, Input, Screen } from "../components/ui";
import { useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export default function LoginScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const reason = useRoute<RouteProp<RootStackParamList, "Login">>().params?.reason;
  const qc = useQueryClient();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!email.includes("@")) return setErr("Enter a valid email address.");
    if (password.length < (mode === "register" ? 8 : 1)) return setErr(mode === "register" ? "Use at least 8 characters for your password." : "Enter your password.");
    if (mode === "register" && name.trim().length < 2) return setErr("Enter your name.");
    setBusy(true);
    try {
      const body = mode === "login" ? { email: email.trim(), password } : { name: name.trim(), email: email.trim(), password, phone: phone.trim() || undefined };
      const r = await api<{ user: User; accessToken: string; refreshToken: string }>(`/auth/${mode}`, { method: "POST", body, auth: false });
      qc.clear();
      await useAuth.getState().setSession(r);
      nav.goBack();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 18 }} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => nav.goBack()} hitSlop={10} accessibilityLabel="Close" style={{ alignSelf: "flex-end" }}><Ionicons name="close" size={28} color={t.ink} /></Pressable>
          <Text style={{ color: t.ink, fontSize: 34, fontWeight: "900", letterSpacing: -1.5 }}>{mode === "login" ? "Welcome back" : "Create your account"}</Text>
          {reason ? <Text style={{ color: t.muted, fontSize: 16 }}>{reason}</Text> : null}
          {mode === "register" && <Input label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />}
          <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
          {mode === "register" && <Input label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />}
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === "login" ? "current-password" : "new-password"} textContentType={mode === "login" ? "password" : "newPassword"} onSubmitEditing={submit} />
          {err ? <Text style={{ color: t.danger, fontWeight: "600" }}>{err}</Text> : null}
          <Button title={mode === "login" ? "Sign in" : "Create account"} loading={busy} onPress={submit} />
          <Pressable onPress={() => { setMode(mode === "login" ? "register" : "login"); setErr(null); }} style={{ alignItems: "center", padding: 8 }}>
            <Text style={{ color: t.ink, fontWeight: "600" }}>{mode === "login" ? "New to kapada? Create an account" : "Already have an account? Sign in"}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
