import { deepStrictEqual } from "node:assert/strict";
// @deno-types="./vendor/types/index.d.ts"
import { createRoot, createSignal } from "./vendor/solid.js";
import { createFilter } from "./filter.ts";

const vendorDigests: Readonly<Record<string, string>> = {
  "vendor/LICENSE":
    "59a76ed2f4a3ebe8d20a58869ef9c09420f796aa179420c8fb916f5557defc9b",
  "vendor/csstype/LICENSE":
    "11d55bd4541c75ee7879547ac49089c489163dae49551389713c3d026cab383e",
  "vendor/csstype/index.d.ts":
    "8a8eb4ebffd85e589a1cc7c178e291626c359543403d58c9cd22b81fab5b1fb9",
  "vendor/solid.js":
    "2d8f12f3e25009c6a522c981f1b46695951b59ec800a2471f516bb79ce1f9934",
  "vendor/types/index.d.ts":
    "35526fcb4aa11701e17a9eb146f4da097d71e3c3adc3aa4a32bc1a39640120cf",
  "vendor/types/jsx.d.ts":
    "d35504a35868edaa3f43c244b397177f7ce6a6ab872347b7271473299c2e5d27",
  "vendor/types/reactive/array.d.ts":
    "5a4784e9eba466bd7e90e82f6528d01248d8b3942ef81c40fe6f089f8b816812",
  "vendor/types/reactive/observable.d.ts":
    "bfb65f8aff93338d3feee7b82eabd4af2aa92f974614a9b45b59d38a3a7a1968",
  "vendor/types/reactive/scheduler.d.ts":
    "a6d2eb77f390448a229ca63b4adadbcc549d203b8c038f1f7627a118f732969d",
  "vendor/types/reactive/signal.d.ts":
    "fe721a260ced6f87cc01c1721d3f7237824bf3b39fdcdfa04a30f48f86efc484",
  "vendor/types/render/Suspense.d.ts":
    "533f3cd30177b28fbae9364495c32d75714eeb146b5b0fb18bf8030e9dac17ac",
  "vendor/types/render/component.d.ts":
    "d6c4f0c224e08527e6fc683163bd6ad463bf07893811d546fe413f56f5430f11",
  "vendor/types/render/flow.d.ts":
    "db3b92fe4ae09c102ae02627bada91e0019ee2f72c7b8dbd891968e17c69a74e",
  "vendor/types/render/hydration.d.ts":
    "82266d5e033a9456f50019b99f25057a19bfb16f6007acf06c06a955861ee4ed",
  "vendor/types/render/index.d.ts":
    "26eb7e2a576a212220edb4eaaa37f1a102a51a53413a38481d1c09506c72344d",
  "vendor/types/server/index.d.ts":
    "40cfe15b715b1800416688f80cf927fa6f94db31602e3bf4c57b4b5ca403b65d",
  "vendor/types/server/reactive.d.ts":
    "7af803d3c9744442905673cf6345b1c9e4723ea82877f2db9342963d99f5318d",
  "vendor/types/server/rendering.d.ts":
    "e7a681af138d06f8e22ed31f8af2606abf922f3e8d04b93f0cab556be6ea5bbe",
};
const vendorFiles: string[] = [];
async function collectVendor(path: string): Promise<void> {
  for await (const entry of Deno.readDir(path)) {
    const name = `${path}/${entry.name}`;
    if (entry.isDirectory) await collectVendor(name);
    else if (entry.isFile) vendorFiles.push(name);
    else throw new Error(`Non-file vendor entry: ${name}`);
  }
}
await collectVendor("vendor");
deepStrictEqual(vendorFiles.sort(), Object.keys(vendorDigests).sort());
for (const [path, expected] of Object.entries(vendorDigests)) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest("SHA-256", await Deno.readFile(path)),
  );
  const actual = [...bytes].map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  deepStrictEqual(actual, expected, `Vendor changed: ${path}`);
}

createRoot((dispose) => {
  try {
    const [items, setItems] = createSignal(["alpha", "beta"]);
    const [query, setQuery] = createSignal("alpha");
    const rows = createFilter({
      get items() {
        return items();
      },
      get query() {
        return query();
      },
    });
    deepStrictEqual(rows(), ["alpha"]);
    setQuery("beta");
    deepStrictEqual(rows(), ["beta"]);
    setItems(["beta-2", "gamma"]);
    deepStrictEqual(rows(), ["beta-2"]);
    setQuery("missing");
    deepStrictEqual(rows(), []);
    setQuery("");
    deepStrictEqual(rows(), ["beta-2", "gamma"]);
    console.log("SOLID_REACTIVE_UPDATES_VERIFIED");
  } finally {
    dispose();
  }
});
