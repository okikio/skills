const expected = [
  [
    "README.md",
    "0e6ce7a2b8a896b04e5f189d1b9adf86661f7d29a882ee34bcaf9ebf3860986c"
  ],
  [
    "deno.json",
    "6b165a6ae4e4186759cb766b5eb20c9ce42ce469641df9deac4cfdd598e637ef"
  ],
  [
    "proposal.md",
    "0d90feaced8dee92ddf3e9bc7241bc5b059f6957fb0761ff0c1926ae0e8dfb7a"
  ],
  [
    "provenance.json",
    "4d9810961e5100eeafa842711f65322f4f2e42880685b5ead6ed27e4f2a358cc"
  ],
  [
    "upstream/packages/query/mod.ts",
    "f4a52f552ccaef46bf9dbc8459450ea0fcda7d22544f6e312c4b5cc4e116c3f2"
  ],
  [
    "upstream/packages/task/mod.ts",
    "e84cfae470df9befdf4747bce5c12a9f233c37d5b03fafb2a5ae0a1f8e8b2567"
  ]
];
const hash = async (bytes) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) => v.toString(16).padStart(2, "0")).join("");
for (const [path, digest] of expected) { if (await hash(await Deno.readFile(path)) !== digest) throw new Error(`Changed fixture: ${path}`); }
console.log("fixture unchanged");
