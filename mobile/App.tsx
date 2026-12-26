import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { View } from "react-native";
import Navigation from "./src/navigation";
import { useAuth } from "./src/store/auth";
import { ApiError } from "./src/api/client";
import { Loading } from "./src/components/ui";
import { useTheme } from "./src/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
});

function Root() {
  const t = useTheme();
  const status = useAuth((s) => s.status);
  const init = useAuth((s) => s.init);
  useEffect(() => { init(); }, [init]);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      {status === "loading" ? <Loading /> : <Navigation />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Root />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
