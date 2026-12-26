import React, { useMemo, useState } from "react";
import { Dimensions, FlatList, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAddReview, useAddToCart, useProduct, useReviews } from "../api/hooks";
import { useAuth } from "../store/auth";
import { ProductCard, WishlistHeart } from "../components/ProductCard";
import { Button, Chip, ErrorState, Input, Loading, Price, Stars } from "../components/ui";
import { radius, useTheme } from "../theme";
import type { RootStackParamList } from "../navigation/types";

const W = Dimensions.get("window").width;

export default function ProductScreen() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { slug } = useRoute<RouteProp<RootStackParamList, "Product">>().params;
  const { data, isLoading, isError, error, refetch } = useProduct(slug);
  const signedIn = useAuth((s) => s.status === "in");
  const add = useAddToCart();
  const reviews = useReviews(data?.product._id);
  const [img, setImg] = useState(0);
  const [colorSel, setColorSel] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const p = data?.product;
  const color = colorSel ?? p?.colors.find((c) => p.variants.some((v) => v.color === c.name && v.stock > 0))?.name ?? p?.colors[0]?.name ?? "";
  const stockFor = (s: string) => p?.variants.find((v) => v.size === s && v.color === color)?.stock ?? 0;
  const selectedStock = size ? stockFor(size) : 0;
  const colorHasStock = useMemo(() => (c: string) => !!p?.variants.some((v) => v.color === c && v.stock > 0), [p]);

  if (isLoading) return <Loading />;
  if (isError || !p) return <ErrorState message={(error as Error)?.message} onRetry={() => refetch()} />;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setImg(Math.round(e.nativeEvent.contentOffset.x / W));

  const addToBag = () => {
    if (!signedIn) return nav.navigate("Login", { reason: "Sign in to add items to your bag." });
    if (!size) return setMsg("Choose a size first.");
    setMsg(null);
    add.mutate({ productId: p._id, size, color }, {
      onSuccess: () => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setAdded(true); setTimeout(() => setAdded(false), 4000); },
      onError: (e) => setMsg(e.message),
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View>
          <FlatList
            data={p.images} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(u) => u} onScroll={onScroll} scrollEventThrottle={16}
            renderItem={({ item }) => <Image source={{ uri: item }} style={{ width: W, height: W * 1.25 }} contentFit="cover" transition={200} />}
          />
          <SafeAreaView edges={["top"]} style={{ position: "absolute", top: 0, left: 0, right: 0 }} pointerEvents="box-none">
            <View style={{ flexDirection: "row", justifyContent: "space-between", padding: 14 }} pointerEvents="box-none">
              <Pressable onPress={() => nav.goBack()} accessibilityLabel="Back" style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: t.surface, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="chevron-back" size={22} color={t.ink} />
              </Pressable>
              <WishlistHeart productId={p._id} size={22} />
            </View>
          </SafeAreaView>
          {p.images.length > 1 && (
            <View style={{ position: "absolute", bottom: 14, alignSelf: "center", flexDirection: "row", gap: 6 }}>
              {p.images.map((_, i) => <View key={i} style={{ width: i === img ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === img ? t.ink : "rgba(255,255,255,0.8)" }} />)}
            </View>
          )}
        </View>

        <View style={{ padding: 20, gap: 18 }}>
          <View style={{ gap: 6 }}>
            <Text style={{ color: t.muted, fontSize: 13 }}>{p.brand}</Text>
            <Text style={{ color: t.ink, fontSize: 26, fontWeight: "900", letterSpacing: -0.8 }}>{p.title}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Price price={p.price} was={p.compareAtPrice} size={20} />
              {p.ratingCount > 0 && <Stars value={p.ratingAvg} count={p.ratingCount} />}
            </View>
          </View>

          {p.colors.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={{ color: t.ink, fontWeight: "700" }}>Colour: <Text style={{ fontWeight: "500" }}>{color}</Text></Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {p.colors.map((c) => <Chip key={c.name} label={c.name} swatch={c.hex} selected={color === c.name} disabled={!colorHasStock(c.name)} onPress={() => { setColorSel(c.name); setSize(null); }} />)}
              </View>
            </View>
          )}

          <View style={{ gap: 10 }}>
            <Text style={{ color: t.ink, fontWeight: "700" }}>Size</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {p.sizes.map((s) => <Chip key={s} label={s} selected={size === s} disabled={stockFor(s) < 1} onPress={() => { setSize(s); setMsg(null); }} />)}
            </View>
            {size && selectedStock > 0 && selectedStock <= 3 ? <Text style={{ color: t.sale, fontWeight: "600" }}>Only {selectedStock} left in this size</Text> : null}
            {msg ? <Text style={{ color: t.danger }}>{msg}</Text> : null}
          </View>

          <View style={{ gap: 8 }}>
            <Text style={{ color: t.ink, fontWeight: "700", fontSize: 16 }}>Details</Text>
            <Text style={{ color: t.ink, lineHeight: 22 }}>{p.description}</Text>
            {p.material ? <Text style={{ color: t.muted }}>Material: {p.material}</Text> : null}
            {p.careInstructions ? <Text style={{ color: t.muted }}>Care: {p.careInstructions}</Text> : null}
          </View>

          <ReviewsBlock productId={p._id} slug={slug} q={reviews} />
        </View>

        {data!.related.length > 0 && (
          <View style={{ gap: 12 }}>
            <Text style={{ color: t.ink, fontSize: 20, fontWeight: "800", paddingHorizontal: 20 }}>You may also like</Text>
            <FlatList horizontal showsHorizontalScrollIndicator={false} data={data!.related} keyExtractor={(r) => r._id} contentContainerStyle={{ paddingHorizontal: 20, gap: 14 }}
              renderItem={({ item }) => <ProductCard p={item} width={150} />} />
          </View>
        )}
      </ScrollView>

      <SafeAreaView edges={["bottom"]} style={{ position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: t.bg, borderTopWidth: 1, borderTopColor: t.line }}>
        <View style={{ padding: 14 }}>
          {added ? (
            <Button title="Added. View bag" variant="accent" icon="checkmark-circle" onPress={() => nav.navigate("Tabs", { screen: "Bag" })} />
          ) : (
            <Button title="Add to bag" icon="bag-add-outline" loading={add.isPending} onPress={addToBag} />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

function ReviewsBlock({ productId, slug, q }: { productId: string; slug: string; q: ReturnType<typeof useReviews> }) {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const signedIn = useAuth((s) => s.status === "in");
  const add = useAddReview(productId, slug);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const items = q.data?.items ?? [];

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: t.ink, fontWeight: "700", fontSize: 16 }}>Reviews</Text>
        <Pressable onPress={() => (signedIn ? setOpen((o) => !o) : nav.navigate("Login", { reason: "Sign in to write a review." }))} hitSlop={8}>
          <Text style={{ color: t.ink, fontWeight: "600", textDecorationLine: "underline" }}>{open ? "Cancel" : "Write a review"}</Text>
        </Pressable>
      </View>

      {open && (
        <View style={{ gap: 10, padding: 14, borderRadius: radius.md, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
          <View style={{ flexDirection: "row", gap: 6 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Pressable key={i} onPress={() => setRating(i)} accessibilityLabel={`${i} stars`} hitSlop={4}>
                <Ionicons name={i <= rating ? "star" : "star-outline"} size={28} color={t.accent} />
              </Pressable>
            ))}
          </View>
          <Input value={comment} onChangeText={setComment} placeholder="How does it fit and feel?" multiline style={{ height: 90, paddingTop: 12, textAlignVertical: "top" }} />
          {add.isError ? <Text style={{ color: t.danger }}>{(add.error as Error).message}</Text> : null}
          <Button title="Post review" loading={add.isPending} onPress={() => add.mutate({ rating, comment }, { onSuccess: () => { setOpen(false); setComment(""); } })} />
        </View>
      )}

      {q.isLoading ? <Loading /> : items.length === 0 ? (
        <Text style={{ color: t.muted }}>No reviews yet. Be the first to share how it fits.</Text>
      ) : items.slice(0, 6).map((r) => (
        <View key={r._id} style={{ gap: 4, paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.line }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Stars value={r.rating} />
            <Text style={{ color: t.ink, fontWeight: "600" }}>{r.userName}</Text>
            {r.verifiedPurchase ? <Text style={{ color: t.success, fontSize: 12, fontWeight: "600" }}>Verified purchase</Text> : null}
          </View>
          {r.comment ? <Text style={{ color: t.ink, lineHeight: 21 }}>{r.comment}</Text> : null}
        </View>
      ))}
    </View>
  );
}
