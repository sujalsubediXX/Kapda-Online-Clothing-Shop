import React from "react";
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useCart } from "../api/hooks";
import { useTheme } from "../theme";
import type { RootStackParamList, TabParamList } from "./types";
import HomeScreen from "../screens/HomeScreen";
import ShopScreen from "../screens/ShopScreen";
import WishlistScreen from "../screens/WishlistScreen";
import CartScreen from "../screens/CartScreen";
import AccountScreen from "../screens/AccountScreen";
import ProductScreen from "../screens/ProductScreen";
import CheckoutScreen from "../screens/CheckoutScreen";
import OrdersScreen from "../screens/OrdersScreen";
import OrderScreen from "../screens/OrderScreen";
import LoginScreen from "../screens/LoginScreen";
import { AddressesScreen, AddressFormScreen } from "../screens/AddressesScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const ICONS: Record<keyof TabParamList, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  Home: ["home", "home-outline"],
  Shop: ["search", "search-outline"],
  Wishlist: ["heart", "heart-outline"],
  Bag: ["bag", "bag-outline"],
  Account: ["person", "person-outline"],
};

function Tabs() {
  const t = useTheme();
  const { data: cart } = useCart();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: t.ink,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line },
        tabBarLabelStyle: { fontWeight: "600", fontSize: 11 },
        tabBarBadgeStyle: { backgroundColor: t.accent, color: t.onAccent, fontWeight: "800" },
        tabBarIcon: ({ focused, color, size }) => <Ionicons name={ICONS[route.name][focused ? 0 : 1]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Wishlist" component={WishlistScreen} />
      <Tab.Screen name="Bag" component={CartScreen} options={{ tabBarBadge: cart && cart.count > 0 ? cart.count : undefined }} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const t = useTheme();
  const base = t.dark ? DarkTheme : DefaultTheme;
  const header = { headerStyle: { backgroundColor: t.bg }, headerTintColor: t.ink, headerTitleStyle: { fontWeight: "800" as const }, headerShadowVisible: false, headerBackButtonDisplayMode: "minimal" as const };
  return (
    <NavigationContainer theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.bg, text: t.ink, border: t.line, primary: t.ink } }}>
      <Stack.Navigator screenOptions={header}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="Product" component={ProductScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Checkout" }} />
        <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: "My orders" }} />
        <Stack.Screen name="Order" component={OrderScreen} options={{ title: "Order" }} />
        <Stack.Screen name="Addresses" component={AddressesScreen} options={{ title: "Addresses" }} />
        <Stack.Screen name="AddressForm" component={AddressFormScreen} options={{ title: "Address" }} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false, presentation: "modal" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
