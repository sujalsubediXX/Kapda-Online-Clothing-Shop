import React from "react";
import { Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import type { ProductCardT } from "../api/types";
import { useToggleWishlist, useWishlist } from "../api/hooks";
import { useAuth } from "../store/auth";
import { Price } from "./ui";
import { radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export function WishlistHeart({ productId, size = 20 }: { productId: string; size?: number }) {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const signedIn = useAuth((s) => s.status === "in");
  const { data } = useWishlist();
  const toggle = useToggleWishlist();
  const on = !!data?.ids.includes(productId);
  return (
    <Pressable
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={on ? "Remove from wishlist" : "Save to wishlist"}
      onPress={() => {
        if (!signedIn) return nav.navigate("Login", { reason: "Sign in to save items to your wishlist." });
        Haptics.selectionAsync().catch(() => {});
        toggle.mutate({ id: productId, on: !on });
      }}
      style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: t.dark ? "rgba(14,15,26,0.7)" : "rgba(255,255,255,0.9)", alignItems: "center", justifyContent: "center" }}
    >
      <Ionicons name={on ? "heart" : "heart-outline"} size={size} color={on ? t.sale : t.ink} />
    </Pressable>
  );
}

export function ProductCard({ p, width }: { p: ProductCardT; width?: number }) {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const off = p.compareAtPrice ? Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100) : 0;
  return (
    <Pressable
      onPress={() => nav.navigate("Product", { slug: p.slug, title: p.title })}
      accessibilityRole="button"
      accessibilityLabel={`${p.title}, ${p.price} rupees`}
      style={{ width: width ?? "100%", gap: 8 }}
    >
      <View style={{ aspectRatio: 4 / 5, borderRadius: radius.lg, overflow: "hidden", backgroundColor: t.line }}>
        <Image source={{ uri: p.images[0] }} style={{ flex: 1 }} contentFit="cover" transition={200} />
        {off > 0 && (
          <View style={{ position: "absolute", left: 8, top: 8, backgroundColor: t.accent, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm }}>
            <Text style={{ color: t.onAccent, fontWeight: "800", fontSize: 12 }}>{off}% off</Text>
          </View>
        )}
        <View style={{ position: "absolute", right: 8, top: 8 }}><WishlistHeart productId={p._id} /></View>
      </View>
      <View style={{ gap: 2, paddingHorizontal: 2 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontWeight: "600", fontSize: 15 }}>{p.title}</Text>
        <Price price={p.price} was={p.compareAtPrice} size={15} />
      </View>
    </Pressable>
  );
}
