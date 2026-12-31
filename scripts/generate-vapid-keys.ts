import { createRequire } from "module";

const webpush = createRequire(import.meta.url)("web-push") as typeof import("web-push");

const keys = webpush.generateVAPIDKeys();

console.log("Add these to your .env (or hosting secrets), then restart the server:\n");
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log("VAPID_SUBJECT=mailto:your-team@example.com");
console.log("\nPublic key is safe to expose to browsers; keep the private key secret.");