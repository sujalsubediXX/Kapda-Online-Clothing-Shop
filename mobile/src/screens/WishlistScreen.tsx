import React from "react";
import { FlatList, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useWishlist } from "../api/hooks";
import { useAuth } from "../store/auth";
import { ProductCard } from "../components/ProductCard";
import { Button, EmptyState, ErrorState, Loading, Screen } from "../components/ui";
import { SignInPrompt } from "./CartScreen";
import { useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

export default function WishlistScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const signedIn = useAuth((s) => s.status === "in");
  const { data, isLoading, isError, error, refetch } = useWishlist();
  if (!signedIn) return <Screen><SignInPrompt title="Save what you love" body="Sign in to keep a wishlist across your devices." /></Screen>;
  if (isLoading) return <Screen><Loading /></Screen>;
  if (isError) return <Screen><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></Screen>;
  return (
    <Screen>
      <Text style={{ color: t.ink, fontSize: 28, fontWeight: "900", letterSpacing: -1, paddingHorizontal: 20, paddingTop: 8 }}>Wishlist</Text>
      <FlatList
        data={data?.items ?? []} keyExtractor={(p) => p._id} numColumns={2} columnWrapperStyle={{ gap: 14 }} contentContainerStyle={{ padding: 20, gap: 20, flexGrow: 1 }}
        renderItem={({ item }) => <View style={{ flex: 1 }}><ProductCard p={item} /></View>}
        ListEmptyComponent={<EmptyState icon="heart-outline" title="Nothing saved yet" body="Tap the heart on any piece to save it here." action={<Button title="Browse the shop" onPress={() => nav.navigate("Tabs", { screen: "Shop" })} />} />}
      />
    </Screen>
  );
}
