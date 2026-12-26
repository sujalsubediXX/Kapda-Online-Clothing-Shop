import React, { useState } from "react";
import { Alert, FlatList, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useCart, useRemoveCartItem, useSetCoupon, useUpdateCartItem } from "../api/hooks";
import { useAuth } from "../store/auth";
import { Button, EmptyState, ErrorState, Input, Loading, Screen, Stepper } from "../components/ui";
import { money, radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export function SignInPrompt({ title, body }: { title: string; body: string }) {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return <EmptyState icon="person-circle-outline" title={title} body={body} action={<Button title="Sign in or create account" onPress={() => nav.navigate("Login")} />} />;
}

export default function CartScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const signedIn = useAuth((s) => s.status === "in");
  const { data: cart, isLoading, isError, error, refetch } = useCart();
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();
  const coupon = useSetCoupon();
  const [code, setCode] = useState("");

  if (!signedIn) return <Screen><SignInPrompt title="Your bag is waiting" body="Sign in to add clothes to your bag and check out." /></Screen>;
  if (isLoading) return <Screen><Loading /></Screen>;
  if (isError || !cart) return <Screen><ErrorState message={(error as Error)?.message} onRetry={() => refetch()} /></Screen>;
  if (cart.lines.length === 0) {
    return <Screen><EmptyState icon="bag-outline" title="Your bag is empty" body="Browse the latest pieces and add what you like."
      action={<Button title="Start shopping" onPress={() => nav.navigate("Tabs", { screen: "Shop" })} />} /></Screen>;
  }

  const blocked = cart.lines.some((l) => !l.available);
  const toFree = Math.max(0, cart.freeShippingOver - (cart.subtotal - cart.discount));
  const row = (label: string, v: string, bold = false, color?: string) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: color ?? (bold ? t.ink : t.muted), fontSize: bold ? 18 : 15, fontWeight: bold ? "800" : "500" }}>{label}</Text>
      <Text style={{ color: color ?? t.ink, fontSize: bold ? 18 : 15, fontWeight: bold ? "800" : "600" }}>{v}</Text>
    </View>
  );

  return (
    <Screen>
      <Text style={{ color: t.ink, fontSize: 28, fontWeight: "900", letterSpacing: -1, paddingHorizontal: 20, paddingTop: 8 }}>Bag <Text style={{ color: t.muted, fontWeight: "600" }}>({cart.count})</Text></Text>
      <FlatList
        data={cart.lines}
        keyExtractor={(l) => l.itemId}
        contentContainerStyle={{ padding: 20, gap: 16 }}
        renderItem={({ item: l }) => (
          <View style={{ flexDirection: "row", gap: 14 }}>
            <Image source={{ uri: l.image }} style={{ width: 92, height: 115, borderRadius: radius.md, backgroundColor: t.line }} contentFit="cover" />
            <View style={{ flex: 1, justifyContent: "space-between" }}>
              <View style={{ gap: 2 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                  <Text numberOfLines={2} style={{ color: t.ink, fontWeight: "700", fontSize: 16, flex: 1 }}>{l.title}</Text>
                  <Pressable hitSlop={10} accessibilityLabel={`Remove ${l.title}`} onPress={() => remove.mutate(l.itemId)}><Ionicons name="trash-outline" size={20} color={t.muted} /></Pressable>
                </View>
                <Text style={{ color: t.muted }}>{l.color} · Size {l.size}</Text>
                {!l.available && <Text style={{ color: t.danger, fontWeight: "600" }}>{l.stock === 0 ? "Sold out. Remove to continue" : `Only ${l.stock} left`}</Text>}
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Stepper value={l.qty} max={Math.max(1, Math.min(10, l.stock))} onChange={(qty) => update.mutate({ itemId: l.itemId, qty })} />
                <Text style={{ color: t.ink, fontWeight: "800", fontSize: 16 }}>{money(l.price * l.qty, cart.currency)}</Text>
              </View>
            </View>
          </View>
        )}
        ListFooterComponent={
          <View style={{ gap: 16, marginTop: 8 }}>
            {cart.couponCode ? (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: t.success }}>
                <Text style={{ color: t.success, fontWeight: "700" }}>{cart.couponCode} applied</Text>
                <Pressable onPress={() => coupon.mutate(null)} hitSlop={8}><Text style={{ color: t.ink, textDecorationLine: "underline", fontWeight: "600" }}>Remove</Text></Pressable>
              </View>
            ) : (
              <View style={{ gap: 6 }}>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}><Input value={code} onChangeText={setCode} placeholder="Promo code" autoCapitalize="characters" autoCorrect={false} /></View>
                  <Button title="Apply" variant="outline" style={{ height: 50 }} loading={coupon.isPending} disabled={!code.trim()} onPress={() => coupon.mutate(code.trim(), { onSuccess: (c) => { if (c.couponError) Alert.alert("Code not applied", c.couponError); else setCode(""); } })} />
                </View>
                {cart.couponError ? <Text style={{ color: t.danger }}>{cart.couponError}</Text> : null}
              </View>
            )}
            <View style={{ gap: 10, padding: 16, borderRadius: radius.lg, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
              {row("Subtotal", money(cart.subtotal, cart.currency))}
              {cart.discount > 0 && row("Discount", `− ${money(cart.discount, cart.currency)}`, false, t.success)}
              {row("Delivery", cart.shipping === 0 ? "Free" : money(cart.shipping, cart.currency))}
              {toFree > 0 && <Text style={{ color: t.muted, fontSize: 13 }}>Add {money(toFree, cart.currency)} more for free delivery.</Text>}
              <View style={{ height: 1, backgroundColor: t.line }} />
              {row("Total", money(cart.total, cart.currency), true)}
            </View>
            <Button title="Checkout" disabled={blocked} onPress={() => nav.navigate("Checkout")} />
            {blocked && <Text style={{ color: t.danger, textAlign: "center" }}>Fix the unavailable items above to continue.</Text>}
          </View>
        }
      />
    </Screen>
  );
}
