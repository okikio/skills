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
    "a249a3ffe5483c187bb51031112ab9a95e720b4d0c99fb964046c0f396ee738d"
  ],
  [
    "provenance.json",
    "bfaf4fe859967c2e81ad48d41242925565a5b2849ed36f738c5b388ba07c05f6"
  ],
  [
    "upstream/packages/query/mod.ts",
    "f4a52f552ccaef46bf9dbc8459450ea0fcda7d22544f6e312c4b5cc4e116c3f2"
  ],
  [
    "upstream/packages/query/package.json",
    "f0d2d6dce8f4f08a0ba71f7c6508b4fd79683448e65306441b02061b6ffeed22"
  ]
];
const hash = async (bytes) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) => v.toString(16).padStart(2, "0")).join("");
for (const [path, digest] of expected) { if (await hash(await Deno.readFile(path)) !== digest) throw new Error(`Changed fixture: ${path}`); }
console.log("fixture unchanged");
