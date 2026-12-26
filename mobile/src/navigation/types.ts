import type { NavigatorScreenParams } from "@react-navigation/native";

export type TabParamList = { Home: undefined; Shop: { category?: string; q?: string; sale?: boolean } | undefined; Wishlist: undefined; Bag: undefined; Account: undefined };

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Product: { slug: string; title?: string };
  Checkout: undefined;
  Orders: undefined;
  Order: { id: string; justPlaced?: boolean };
  Addresses: { pick?: boolean } | undefined;
  AddressForm: { id?: string } | undefined;
  Login: { reason?: string } | undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
