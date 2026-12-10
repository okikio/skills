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
    "058b3039f2a6f777c7912203e18d11c207f1117b0b9f1cf8f080285387377a6b"
  ],
  [
    "provenance.json",
    "6768cfa79834adee5d477dfe90656af87040cac5d688f06dd6b5adaa11b905f8"
  ],
  [
    "upstream/packages/task/mod.ts",
    "e84cfae470df9befdf4747bce5c12a9f233c37d5b03fafb2a5ae0a1f8e8b2567"
  ],
  [
    "upstream/packages/workflow/README.md-excerpt.txt",
    "0a1a7c87240d735041a259dbdb510907c6a3ea74ef2bcca8ad0ae02efef38d63"
  ],
  [
    "upstream/packages/workflow/mod.ts",
    "1ea91d29bdae616ef3721f4334d9edb7b9a59c2f0dd92bec6c95aee031f4421f"
  ],
  [
    "upstream/packages/workflow/package.json",
    "c62b13c2129aab1556b897dc74624aa61781e583d96de4292996a6110362819c"
  ]
];
const hash = async (bytes) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) => v.toString(16).padStart(2, "0")).join("");
for (const [path, digest] of expected) { if (await hash(await Deno.readFile(path)) !== digest) throw new Error(`Changed fixture: ${path}`); }
console.log("fixture unchanged");
