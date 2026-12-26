import React from "react";
import { Alert, RefreshControl, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useCancelOrder, useOrder, usePayOrder } from "../api/hooks";
import { Button, ErrorState, Loading, Screen } from "../components/ui";
import { statusLabel, StatusPill } from "./OrdersScreen";
import { APP_SCHEME } from "../config";
import { money, radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";
import type { OrderStatus } from "../api/types";

const STEPS: OrderStatus[] = ["placed", "confirmed", "shipped", "delivered"];

export default function OrderScreen() {
  const t = useTheme();
  const { id, justPlaced } = useRoute<RouteProp<RootStackParamList, "Order">>().params;
  const { data, isLoading, isError, error, refetch, isRefetching } = useOrder(id);
  const cancel = useCancelOrder();
  const pay = usePayOrder();
  if (isLoading) return <Screen edges={[]}><Loading /></Screen>;
  if (isError || !data) return <Screen edges={[]}><ErrorState message={(error as Error)?.message} onRetry={() => refetch()} /></Screen>;
  const o = data.order;
  const idx = STEPS.indexOf(o.status);
  const needsPayment = o.paymentMethod === "khalti" && o.paymentStatus !== "paid" && o.status !== "cancelled";
  const canCancel = ["placed", "confirmed"].includes(o.status) && o.paymentStatus !== "paid";

  const payNow = () =>
    pay.mutate(o._id, {
      onSuccess: async (r) => { try { await WebBrowser.openAuthSessionAsync(r.paymentUrl, `${APP_SCHEME}://payment-result`); } catch { /* ignore */ } refetch(); },
      onError: (e) => Alert.alert("Couldn't start payment", e.message),
    });

  return (
    <Screen edges={[]}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 22 }} refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={t.ink} />}>
        {justPlaced && (
          <View style={{ alignItems: "center", gap: 8, padding: 20, borderRadius: radius.lg, backgroundColor: t.accent }}>
            <Ionicons name="checkmark-circle" size={44} color={t.onAccent} />
            <Text style={{ color: t.onAccent, fontSize: 22, fontWeight: "900" }}>Thank you for your order</Text>
            <Text style={{ color: t.onAccent, textAlign: "center" }}>We'll update this page as it moves. Pull down to refresh.</Text>
          </View>
        )}

        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={{ color: t.ink, fontSize: 22, fontWeight: "900" }}>#{o.number}</Text>
          <StatusPill s={o.status} />
        </View>

        {o.status !== "cancelled" ? (
          <View style={{ gap: 0 }}>
            {STEPS.map((s, i) => {
              const done = i <= idx;
              const at = o.statusHistory.find((h) => h.status === s)?.at;
              return (
                <View key={s} style={{ flexDirection: "row", gap: 12, minHeight: 44 }}>
                  <View style={{ alignItems: "center" }}>
                    <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: done ? t.ink : t.bg, borderWidth: 2, borderColor: done ? t.ink : t.line }} />
                    {i < STEPS.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: i < idx ? t.ink : t.line }} />}
                  </View>
                  <View style={{ paddingBottom: 14 }}>
                    <Text style={{ color: done ? t.ink : t.muted, fontWeight: "700" }}>{statusLabel[s]}</Text>
                    {at ? <Text style={{ color: t.muted, fontSize: 13 }}>{new Date(at).toLocaleString()}</Text> : null}
                  </View>
                </View>
              );
            })}
          </View>
        ) : <Text style={{ color: t.danger, fontWeight: "600" }}>This order was cancelled.</Text>}

        {needsPayment && (
          <View style={{ gap: 8, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: t.accent }}>
            <Text style={{ color: t.ink, fontWeight: "700" }}>{o.paymentStatus === "failed" ? "Your payment didn't go through." : "Payment is pending."}</Text>
            <Button title="Pay with Khalti" variant="accent" loading={pay.isPending} onPress={payNow} />
          </View>
        )}

        <View style={{ gap: 14 }}>
          <Text style={{ color: t.ink, fontSize: 18, fontWeight: "800" }}>Items</Text>
          {o.items.map((i, k) => (
            <View key={k} style={{ flexDirection: "row", gap: 12 }}>
              <Image source={{ uri: i.image }} style={{ width: 64, height: 80, borderRadius: radius.sm, backgroundColor: t.line }} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ color: t.ink, fontWeight: "700" }}>{i.title}</Text>
                <Text style={{ color: t.muted }}>{i.color} · {i.size} · Qty {i.qty}</Text>
              </View>
              <Text style={{ color: t.ink, fontWeight: "700" }}>{money(i.price * i.qty, o.currency)}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 6 }}>
          <Text style={{ color: t.ink, fontSize: 18, fontWeight: "800" }}>Delivery address</Text>
          <Text style={{ color: t.ink }}>{o.shippingAddress.fullName}</Text>
          <Text style={{ color: t.muted }}>{o.shippingAddress.line1}{o.shippingAddress.line2 ? `, ${o.shippingAddress.line2}` : ""}, {o.shippingAddress.city}</Text>
          <Text style={{ color: t.muted }}>{o.shippingAddress.phone}</Text>
        </View>

        <View style={{ gap: 8, padding: 16, borderRadius: radius.lg, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
          <Row l="Subtotal" v={money(o.subtotal, o.currency)} />
          {o.discount > 0 && <Row l={`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`} v={`− ${money(o.discount, o.currency)}`} />}
          <Row l="Delivery" v={o.shipping === 0 ? "Free" : money(o.shipping, o.currency)} />
          <Row l="Total" v={money(o.total, o.currency)} bold />
          <Text style={{ color: t.muted, marginTop: 4 }}>{o.paymentMethod === "cod" ? "Cash on delivery" : "Khalti"} · {o.paymentStatus === "paid" ? "Paid" : o.paymentStatus === "failed" ? "Payment failed" : "Payment pending"}</Text>
        </View>

        {canCancel && (
          <Button title="Cancel order" variant="outline" loading={cancel.isPending}
            onPress={() => Alert.alert("Cancel this order?", "Items go back in stock and you won't be charged.", [{ text: "Keep order", style: "cancel" }, { text: "Cancel order", style: "destructive", onPress: () => cancel.mutate(o._id, { onError: (e) => Alert.alert("Couldn't cancel", e.message) }) }])} />
        )}
      </ScrollView>
    </Screen>
  );
}

function Row({ l, v, bold }: { l: string; v: string; bold?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: bold ? t.ink : t.muted, fontWeight: bold ? "800" : "500", fontSize: bold ? 18 : 15 }}>{l}</Text>
      <Text style={{ color: t.ink, fontWeight: bold ? "800" : "600", fontSize: bold ? 18 : 15 }}>{v}</Text>
    </View>
  );
}
