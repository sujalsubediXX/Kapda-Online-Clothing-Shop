import React, { useEffect, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAddresses, useDeleteAddress, useSaveAddress } from "../api/hooks";
import type { AddressInput } from "../api/types";
import { Button, EmptyState, ErrorState, Input, Loading, Screen } from "../components/ui";
import { radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export function AddressesScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading, isError, error, refetch } = useAddresses();
  const del = useDeleteAddress();
  if (isLoading) return <Screen edges={[]}><Loading /></Screen>;
  if (isError) return <Screen edges={[]}><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></Screen>;
  return (
    <Screen edges={[]}>
      <FlatList
        data={data?.items ?? []} keyExtractor={(a) => a._id} contentContainerStyle={{ padding: 20, gap: 14, flexGrow: 1 }}
        ListEmptyComponent={<EmptyState icon="location-outline" title="No saved addresses" body="Add one to speed up checkout." />}
        ListFooterComponent={<Button title="Add new address" variant="outline" icon="add" onPress={() => nav.navigate("AddressForm")} style={{ marginTop: 8 }} />}
        renderItem={({ item: a }) => (
          <View style={{ gap: 4, padding: 14, borderRadius: radius.md, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ color: t.ink, fontWeight: "800" }}>{a.label}{a.isDefault ? " · Default" : ""}</Text>
              <View style={{ flexDirection: "row", gap: 16 }}>
                <Pressable onPress={() => nav.navigate("AddressForm", { id: a._id })} hitSlop={8}><Text style={{ color: t.ink, fontWeight: "600", textDecorationLine: "underline" }}>Edit</Text></Pressable>
                <Pressable hitSlop={8} onPress={() => Alert.alert("Delete this address?", undefined, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => del.mutate(a._id) }])}><Text style={{ color: t.danger, fontWeight: "600" }}>Delete</Text></Pressable>
              </View>
            </View>
            <Text style={{ color: t.ink }}>{a.fullName} · {a.phone}</Text>
            <Text style={{ color: t.muted }}>{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}{a.district ? `, ${a.district}` : ""}</Text>
          </View>
        )}
      />
    </Screen>
  );
}

export function AddressFormScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const id = useRoute<RouteProp<RootStackParamList, "AddressForm">>().params?.id;
  const { data } = useAddresses();
  const save = useSaveAddress();
  const [f, setF] = useState<AddressInput>({ label: "Home", fullName: "", phone: "", line1: "", line2: "", city: "", district: "", isDefault: false });
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const a = data?.items.find((x) => x._id === id);
    if (a) setF({ label: a.label, fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, district: a.district ?? "", isDefault: a.isDefault });
  }, [id, data]);

  const set = (k: keyof AddressInput) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    if (f.fullName.trim().length < 2 || f.phone.trim().length < 7 || f.line1.trim().length < 3 || f.city.trim().length < 2) return setErr("Fill in your name, phone, street address and city.");
    setErr(null);
    save.mutate({ id, data: { ...f, line2: f.line2 || undefined, district: f.district || undefined } }, { onSuccess: () => nav.goBack(), onError: (e) => setErr(e.message) });
  };

  return (
    <Screen edges={[]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
          <Input label="Label" value={f.label} onChangeText={set("label")} placeholder="Home, Office" />
          <Input label="Full name" value={f.fullName} onChangeText={set("fullName")} autoComplete="name" />
          <Input label="Phone" value={f.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" />
          <Input label="Street address" value={f.line1} onChangeText={set("line1")} autoComplete="street-address" />
          <Input label="Landmark or apartment (optional)" value={f.line2 ?? ""} onChangeText={set("line2")} />
          <Input label="City" value={f.city} onChangeText={set("city")} />
          <Input label="District (optional)" value={f.district ?? ""} onChangeText={set("district")} />
          <Pressable onPress={() => setF((p) => ({ ...p, isDefault: !p.isDefault }))} accessibilityRole="checkbox" accessibilityState={{ checked: f.isDefault }} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
            <View style={{ width: 22, height: 22, borderRadius: 5, borderWidth: 2, borderColor: t.ink, backgroundColor: f.isDefault ? t.ink : "transparent" }} />
            <Text style={{ color: t.ink, fontWeight: "600" }}>Use as my default address</Text>
          </Pressable>
          {err ? <Text style={{ color: t.danger, fontWeight: "600" }}>{err}</Text> : null}
          <Button title="Save address" loading={save.isPending} onPress={submit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
