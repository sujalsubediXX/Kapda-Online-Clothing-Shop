import mongoose from "mongoose";
import { config } from "../config.js";
import { User } from "../models/User.js";

const email = process.argv[2];
if (!email) { console.error("Usage: npm run make-admin -- you@example.com"); process.exit(1); }
await mongoose.connect(config.MONGODB_URI);
const r = await User.updateOne({ email: email.toLowerCase() }, { role: "admin" });
console.log(r.matchedCount ? `${email} is now an admin.` : "No user with that email. Register in the app first.");
await mongoose.disconnect();
