import React from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useProducts } from "../api/hooks";
import { ProductCard } from "../components/ProductCard";
import { ErrorState, Loading, Screen } from "../components/ui";
import { radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

const CATS: { key: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "tops", label: "Tops", icon: "shirt-outline" },
  { key: "bottoms", label: "Bottoms", icon: "bag-handle-outline" },
  { key: "dresses", label: "Dresses", icon: "flower-outline" },
  { key: "outerwear", label: "Outerwear", icon: "snow-outline" },
  { key: "footwear", label: "Footwear", icon: "footsteps-outline" },
  { key: "activewear", label: "Active", icon: "barbell-outline" },
  { key: "accessories", label: "Extras", icon: "glasses-outline" },
];

export default function HomeScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const featured = useProducts({ featured: true }, 8);
  const fresh = useProducts({ sort: "newest" }, 8);
  const sale = useProducts({ sale: true }, 8);
  const refreshing = featured.isRefetching || fresh.isRefetching;

  const goShop = (p?: { category?: string; sale?: boolean }) => nav.navigate("Tabs", { screen: "Shop", params: p });

  if (featured.isLoading || fresh.isLoading) return <Screen><Loading /></Screen>;
  if (featured.isError && fresh.isError) return <Screen><ErrorState message={(featured.error as Error).message} onRetry={() => { featured.refetch(); fresh.refetch(); sale.refetch(); }} /></Screen>;

  const rail = (title: string, q: typeof featured, onAll: () => void) => {
    const items = q.data?.pages.flatMap((p) => p.items) ?? [];
    if (!items.length) return null;
    return (
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: 20 }}>
          <Text style={{ color: t.ink, fontSize: 22, fontWeight: "800", letterSpacing: -0.5 }}>{title}</Text>
          <Pressable onPress={onAll} hitSlop={8}><Text style={{ color: t.ink, fontWeight: "600", textDecorationLine: "underline" }}>See all</Text></Pressable>
        </View>
        <FlatList
          horizontal showsHorizontalScrollIndicator={false} data={items} keyExtractor={(p) => p._id}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
          renderItem={({ item }) => <ProductCard p={item} width={165} />}
        />
      </View>
    );
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 32, gap: 28 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { featured.refetch(); fresh.refetch(); sale.refetch(); }} tintColor={t.ink} />}
      >
        <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 14 }}>
          <Text style={{ color: t.ink, fontSize: 30, fontWeight: "900", letterSpacing: -1.5 }}>kapada</Text>
          <Pressable
            onPress={() => goShop()}
            accessibilityRole="search"
            style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 48, borderRadius: radius.pill, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16 }}
          >
            <Ionicons name="search" size={18} color={t.muted} />
            <Text style={{ color: t.muted, fontSize: 15 }}>Search jackets, jeans, sneakers</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => goShop({ category: "outerwear" })}
          style={{ marginHorizontal: 20, borderRadius: radius.lg, backgroundColor: t.ink, padding: 22, minHeight: 170, justifyContent: "space-between", overflow: "hidden" }}
        >
          <View style={{ position: "absolute", right: -40, top: -40, width: 170, height: 170, borderRadius: 85, backgroundColor: t.accent }} />
          <Text style={{ color: t.bg, fontSize: 30, fontWeight: "900", letterSpacing: -1, lineHeight: 33, maxWidth: "70%" }}>Layers for cold mornings</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text style={{ color: t.bg, fontWeight: "700", fontSize: 15 }}>Shop outerwear</Text>
            <Ionicons name="arrow-forward" size={16} color={t.bg} />
          </View>
        </Pressable>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}>
          {CATS.map((c) => (
            <Pressable key={c.key} onPress={() => goShop({ category: c.key })} accessibilityRole="button" accessibilityLabel={c.label} style={{ alignItems: "center", gap: 6, width: 68 }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name={c.icon} size={26} color={t.ink} />
              </View>
              <Text style={{ color: t.ink, fontSize: 12, fontWeight: "600" }}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {rail("Staples", featured, () => goShop())}
        {rail("New in", fresh, () => goShop())}
        {rail("On sale", sale, () => goShop({ sale: true }))}
      </ScrollView>
    </Screen>
  );
}
