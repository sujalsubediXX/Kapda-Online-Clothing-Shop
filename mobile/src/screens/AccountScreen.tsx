import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useUpdateProfile } from "../api/hooks";
import { useAuth } from "../store/auth";
import { Button, Input, Screen } from "../components/ui";
import { SignInPrompt } from "./CartScreen";
import { radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export default function AccountScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const qc = useQueryClient();
  const { user, status, refreshToken } = useAuth();
  const update = useUpdateProfile();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");

  if (status !== "in" || !user) return <Screen><SignInPrompt title="Your account" body="Sign in to see your orders, addresses and saved items." /></Screen>;

  const signOut = () =>
    Alert.alert("Sign out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: async () => {
        api("/auth/logout", { method: "POST", body: { refreshToken }, auth: false }).catch(() => {});
        await useAuth.getState().clear();
        qc.clear();
      } },
    ]);

  const Row = ({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: t.line }}>
      <Ionicons name={icon} size={22} color={t.ink} />
      <Text style={{ flex: 1, color: t.ink, fontSize: 16, fontWeight: "600" }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={t.muted} />
    </Pressable>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.accent, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: t.onAccent, fontSize: 26, fontWeight: "900" }}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.ink, fontSize: 22, fontWeight: "900" }}>{user.name}</Text>
            <Text style={{ color: t.muted }}>{user.email}</Text>
          </View>
        </View>

        <View>
          <Row icon="receipt-outline" label="My orders" onPress={() => nav.navigate("Orders")} />
          <Row icon="location-outline" label="Delivery addresses" onPress={() => nav.navigate("Addresses")} />
          <Row icon="person-outline" label="Edit profile" onPress={() => setEditing((e) => !e)} />
        </View>

        {editing && (
          <View style={{ gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
            <Input label="Name" value={name} onChangeText={setName} />
            <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            {update.isError ? <Text style={{ color: t.danger }}>{(update.error as Error).message}</Text> : null}
            <Button title="Save changes" loading={update.isPending} onPress={() => update.mutate({ name: name.trim(), phone: phone.trim() }, { onSuccess: () => setEditing(false) })} />
          </View>
        )}

        <Button title="Sign out" variant="outline" onPress={signOut} />
      </ScrollView>
    </Screen>
  );
}
