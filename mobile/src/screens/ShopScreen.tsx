import React, { useEffect, useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useFilters, useProducts } from "../api/hooks";
import type { ProductQuery } from "../api/types";
import { ProductCard } from "../components/ProductCard";
import { Button, Chip, EmptyState, ErrorState, Loading, Screen } from "../components/ui";
import { money, radius, useTheme } from "../theme";
import type { TabParamList } from "../navigation/types";

const SORTS: { key: NonNullable<ProductQuery["sort"]>; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price: low to high" },
  { key: "price_desc", label: "Price: high to low" },
  { key: "rating", label: "Top rated" },
];
const GENDERS = [{ k: "women", l: "Women" }, { k: "men", l: "Men" }, { k: "kids", l: "Kids" }];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function ShopScreen() {
  const t = useTheme();
  const route = useRoute<RouteProp<TabParamList, "Shop">>();
  const filtersMeta = useFilters();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState<ProductQuery>({ sort: "newest" });
  const [draft, setDraft] = useState<ProductQuery>(query);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const p = route.params;
    if (p) setQuery((cur) => ({ ...cur, category: p.category, sale: p.sale || undefined }));
  }, [route.params]);

  useEffect(() => { const id = setTimeout(() => setQ(text.trim()), 350); return () => clearTimeout(id); }, [text]);

  const full: ProductQuery = { ...query, q: q || undefined };
  const list = useProducts(full, 12);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const activeCount = [query.category, query.gender, query.size?.length, query.minPrice, query.maxPrice, query.sale].filter(Boolean).length;

  const toggleSize = (s: string) => setDraft((d) => ({ ...d, size: d.size?.includes(s) ? d.size.filter((x) => x !== s) : [...(d.size ?? []), s] }));

  return (
    <Screen>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, gap: 12 }}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, height: 48, borderRadius: radius.pill, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16 }}>
            <Ionicons name="search" size={18} color={t.muted} />
            <TextInput value={text} onChangeText={setText} placeholder="Search clothes" placeholderTextColor={t.muted} returnKeyType="search" accessibilityLabel="Search" style={{ flex: 1, color: t.ink, fontSize: 16 }} />
            {text ? <Pressable onPress={() => setText("")} hitSlop={8} accessibilityLabel="Clear search"><Ionicons name="close-circle" size={18} color={t.muted} /></Pressable> : null}
          </View>
          <Pressable onPress={() => { setDraft(query); setOpen(true); }} accessibilityRole="button" accessibilityLabel="Filters and sort"
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.ink, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="options-outline" size={22} color={t.bg} />
            {activeCount > 0 && <View style={{ position: "absolute", top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: t.accent, alignItems: "center", justifyContent: "center" }}><Text style={{ color: t.onAccent, fontSize: 11, fontWeight: "800" }}>{activeCount}</Text></View>}
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
          <Chip label="All" selected={!query.category} onPress={() => setQuery((c) => ({ ...c, category: undefined }))} />
          {(filtersMeta.data?.categories ?? []).map((c) => (
            <Chip key={c} label={cap(c)} selected={query.category === c} onPress={() => setQuery((cur) => ({ ...cur, category: cur.category === c ? undefined : c }))} />
          ))}
        </ScrollView>
      </View>

      {list.isLoading ? <Loading /> : list.isError ? <ErrorState message={(list.error as Error).message} onRetry={() => list.refetch()} /> : (
        <FlatList
          data={items}
          keyExtractor={(p) => p._id}
          numColumns={2}
          columnWrapperStyle={{ gap: 14 }}
          contentContainerStyle={{ padding: 20, gap: 20, flexGrow: 1 }}
          ListHeaderComponent={items.length ? <Text style={{ color: t.muted, marginBottom: -6 }}>{total} {total === 1 ? "item" : "items"}</Text> : undefined}
          renderItem={({ item }) => <View style={{ flex: 1 }}><ProductCard p={item} /></View>}
          onEndReachedThreshold={0.6}
          onEndReached={() => list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage()}
          onRefresh={() => list.refetch()}
          refreshing={list.isRefetching && !list.isFetchingNextPage}
          ListFooterComponent={list.isFetchingNextPage ? <Loading /> : undefined}
          ListEmptyComponent={
            <EmptyState icon="search-outline" title="No matches" body="Try a different search or clear some filters."
              action={<Button title="Clear filters" variant="outline" onPress={() => { setQuery({ sort: "newest" }); setText(""); }} />} />
          }
        />
      )}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: t.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "88%", paddingTop: 18 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 8 }}>
              <Text style={{ color: t.ink, fontSize: 22, fontWeight: "800" }}>Filter & sort</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityLabel="Close"><Ionicons name="close" size={26} color={t.ink} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20, gap: 22 }}>
              <Section title="Sort by">
                {SORTS.map((s) => <Chip key={s.key} label={s.label} selected={draft.sort === s.key} onPress={() => setDraft((d) => ({ ...d, sort: s.key }))} />)}
              </Section>
              <Section title="For">
                {GENDERS.map((g) => <Chip key={g.k} label={g.l} selected={draft.gender === g.k} onPress={() => setDraft((d) => ({ ...d, gender: d.gender === g.k ? undefined : g.k }))} />)}
              </Section>
              <Section title="Size">
                {(filtersMeta.data?.sizes ?? []).map((s) => <Chip key={s} label={s} selected={!!draft.size?.includes(s)} onPress={() => toggleSize(s)} />)}
              </Section>
              <Section title={`Price${filtersMeta.data ? ` (${money(filtersMeta.data.price.min)} – ${money(filtersMeta.data.price.max)})` : ""}`}>
                {[[0, 2000], [2000, 4000], [4000, 7000], [7000, undefined]].map(([lo, hi]) => {
                  const sel = draft.minPrice === lo && draft.maxPrice === hi;
                  return <Chip key={`${lo}-${hi}`} label={hi ? `${money(lo!)} – ${money(hi)}` : `${money(lo!)}+`} selected={sel}
                    onPress={() => setDraft((d) => sel ? { ...d, minPrice: undefined, maxPrice: undefined } : { ...d, minPrice: lo, maxPrice: hi })} />;
                })}
              </Section>
              <Section title="Deals"><Chip label="On sale" selected={!!draft.sale} onPress={() => setDraft((d) => ({ ...d, sale: d.sale ? undefined : true }))} /></Section>
            </ScrollView>
            <View style={{ flexDirection: "row", gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: t.line }}>
              <Button title="Reset" variant="outline" style={{ flex: 1 }} onPress={() => setDraft({ sort: "newest" })} />
              <Button title="Show results" style={{ flex: 2 }} onPress={() => { setQuery(draft); setOpen(false); }} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: t.ink, fontWeight: "700", fontSize: 16 }}>{title}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>
    </View>
  );
}
