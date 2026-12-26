import React from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useOrders } from "../api/hooks";
import { Button, EmptyState, ErrorState, Loading, Screen } from "../components/ui";
import { money, radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";
import type { OrderStatus } from "../api/types";

export const statusLabel: Record<OrderStatus, string> = { placed: "Order placed", confirmed: "Confirmed", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled" };

export function StatusPill({ s }: { s: OrderStatus }) {
  const t = useTheme();
  const c = s === "delivered" ? t.success : s === "cancelled" ? t.danger : t.ink;
  return <View style={{ borderWidth: 1.5, borderColor: c, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}><Text style={{ color: c, fontWeight: "700", fontSize: 12 }}>{statusLabel[s]}</Text></View>;
}

export default function OrdersScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading, isError, error, refetch, isRefetching } = useOrders();
  if (isLoading) return <Screen edges={[]}><Loading /></Screen>;
  if (isError) return <Screen edges={[]}><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></Screen>;
  const items = data?.items ?? [];
  return (
    <Screen edges={[]}>
      <FlatList
        data={items} keyExtractor={(o) => o._id} contentContainerStyle={{ padding: 20, gap: 14, flexGrow: 1 }} onRefresh={() => refetch()} refreshing={isRefetching}
        ListEmptyComponent={<EmptyState icon="receipt-outline" title="No orders yet" body="Your orders will show up here once you place one." action={<Button title="Start shopping" onPress={() => nav.navigate("Tabs", { screen: "Shop" })} />} />}
        renderItem={({ item: o }) => (
          <Pressable onPress={() => nav.navigate("Order", { id: o._id })} accessibilityRole="button" style={{ gap: 10, padding: 14, borderRadius: radius.lg, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: t.ink, fontWeight: "800" }}>#{o.number}</Text>
              <StatusPill s={o.status} />
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {o.items.slice(0, 4).map((i, idx) => <Image key={idx} source={{ uri: i.image }} style={{ width: 54, height: 68, borderRadius: radius.sm, backgroundColor: t.line }} contentFit="cover" />)}
              {o.items.length > 4 ? <View style={{ width: 54, height: 68, borderRadius: radius.sm, backgroundColor: t.line, alignItems: "center", justifyContent: "center" }}><Text style={{ color: t.ink, fontWeight: "700" }}>+{o.items.length - 4}</Text></View> : null}
            </View>
            <Text style={{ color: t.muted }}>{new Date(o.createdAt).toLocaleDateString()} · {money(o.total, o.currency)}</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}
