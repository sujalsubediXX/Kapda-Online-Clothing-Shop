import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAddresses, useAppConfig, useCart, usePlaceOrder } from "../api/hooks";
import { Button, ErrorState, Loading, Screen } from "../components/ui";
import { APP_SCHEME } from "../config";
import { money, radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export default function CheckoutScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const cart = useCart();
  const addresses = useAddresses();
  const cfg = useAppConfig();
  const place = usePlaceOrder();
  const [addressId, setAddressId] = useState<string | null>(null);
  const [method, setMethod] = useState<"cod" | "khalti">("cod");
  const [err, setErr] = useState<string | null>(null);

  const list = addresses.data?.items ?? [];
  useEffect(() => {
    if (!addressId && list.length) setAddressId((list.find((a) => a.isDefault) ?? list[0]!)._id);
    if (addressId && !list.some((a) => a._id === addressId)) setAddressId(list[0]?._id ?? null);
  }, [list, addressId]);

  if (cart.isLoading || addresses.isLoading) return <Screen><Loading /></Screen>;
  if (!cart.data || cart.isError) return <Screen><ErrorState onRetry={() => cart.refetch()} /></Screen>;
  const c = cart.data;
  const methods = cfg.data?.paymentMethods ?? ["cod"];

  const submit = () => {
    if (!addressId) return setErr("Add a delivery address first.");
    setErr(null);
    place.mutate({ addressId, paymentMethod: method }, {
      onSuccess: async ({ order, paymentUrl }) => {
        if (paymentUrl) {
          try { await WebBrowser.openAuthSessionAsync(paymentUrl, `${APP_SCHEME}://payment-result`); } catch { /* order screen lets them retry */ }
        }
        nav.replace("Order", { id: order._id, justPlaced: true });
      },
      onError: (e) => setErr(e.message),
    });
  };

  const Card = ({ selected, onPress, children }: { selected: boolean; onPress: () => void; children: React.ReactNode }) => (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}
      style={{ flexDirection: "row", gap: 12, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? t.ink : t.line, backgroundColor: t.surface, alignItems: "center" }}>
      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={t.ink} />
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );

  return (
    <Screen edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24 }}>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ color: t.ink, fontSize: 20, fontWeight: "800" }}>Deliver to</Text>
            <Pressable onPress={() => nav.navigate("AddressForm")} hitSlop={8}><Text style={{ color: t.ink, fontWeight: "700", textDecorationLine: "underline" }}>Add address</Text></Pressable>
          </View>
          {list.length === 0 ? <Text style={{ color: t.muted }}>You haven't saved an address yet.</Text> : list.map((a) => (
            <Card key={a._id} selected={addressId === a._id} onPress={() => setAddressId(a._id)}>
              <Text style={{ color: t.ink, fontWeight: "700" }}>{a.fullName} · {a.label}</Text>
              <Text style={{ color: t.muted }}>{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}</Text>
              <Text style={{ color: t.muted }}>{a.phone}</Text>
            </Card>
          ))}
        </View>

        <View style={{ gap: 12 }}>
          <Text style={{ color: t.ink, fontSize: 20, fontWeight: "800" }}>Payment</Text>
          {methods.includes("cod") && (
            <Card selected={method === "cod"} onPress={() => setMethod("cod")}>
              <Text style={{ color: t.ink, fontWeight: "700" }}>Cash on delivery</Text>
              <Text style={{ color: t.muted }}>Pay when your order arrives.</Text>
            </Card>
          )}
          {methods.includes("khalti") && (
            <Card selected={method === "khalti"} onPress={() => setMethod("khalti")}>
              <Text style={{ color: t.ink, fontWeight: "700" }}>Pay online with Khalti</Text>
              <Text style={{ color: t.muted }}>You'll finish payment in a secure window.</Text>
            </Card>
          )}
        </View>

        <View style={{ gap: 8, padding: 16, borderRadius: radius.lg, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
          <Text style={{ color: t.ink, fontWeight: "800", fontSize: 16 }}>{c.count} {c.count === 1 ? "item" : "items"}</Text>
          <Line label="Subtotal" v={money(c.subtotal, c.currency)} />
          {c.discount > 0 && <Line label={`Discount (${c.couponCode})`} v={`− ${money(c.discount, c.currency)}`} />}
          <Line label="Delivery" v={c.shipping === 0 ? "Free" : money(c.shipping, c.currency)} />
          <View style={{ height: 1, backgroundColor: t.line, marginVertical: 4 }} />
          <Line label="Total" v={money(c.total, c.currency)} bold />
        </View>

        {err ? <Text style={{ color: t.danger, fontWeight: "600" }}>{err}</Text> : null}
        <Button title={method === "khalti" ? `Pay ${money(c.total, c.currency)}` : `Place order · ${money(c.total, c.currency)}`} loading={place.isPending} onPress={submit} />
      </ScrollView>
    </Screen>
  );
}

function Line({ label, v, bold }: { label: string; v: string; bold?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: bold ? t.ink : t.muted, fontWeight: bold ? "800" : "500", fontSize: bold ? 18 : 15 }}>{label}</Text>
      <Text style={{ color: t.ink, fontWeight: bold ? "800" : "600", fontSize: bold ? 18 : 15 }}>{v}</Text>
    </View>
  );
}
