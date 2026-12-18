import mongoose from "mongoose";
import { config } from "./config.js";
import { createApp } from "./app.js";

async function main() {
  await mongoose.connect(config.MONGODB_URI);
  console.log("MongoDB connected");
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const server = createApp().listen(config.PORT, () => console.log(`Kapada API listening on :${config.PORT}`));

  const shutdown = async (sig: string) => {
    console.log(`${sig} received, shutting down`);
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((e) => { console.error("Fatal startup error", e); process.exit(1); });
