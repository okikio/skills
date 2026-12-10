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
    "a34a0ae3d44403ff04bd8e83c3f71dce6ab915a8fb2d8e5973222e4dc38a5077"
  ],
  [
    "provenance.json",
    "8489826cc494e0d35528d0ac30e0260af66da3a3aedd40a91f9610eb524d1025"
  ],
  [
    "upstream/packages/server/gateway/mod.ts",
    "066862552b6287ff841750937d347cc809f23dce7ce4d555d3fb2e14eea66f97"
  ],
  [
    "upstream/packages/server/package.json",
    "dca88b15f9fedb824f6c8ca55b3644e1205faad92f96efdfdcc4ba593a6c9699"
  ],
  [
    "upstream/packages/server/problems.ts",
    "3386505973b9ff8c157870042af0d78691a0dbdb8118653972aee6d93fbe43f2"
  ],
  [
    "upstream/packages/server/service/compile.ts-excerpt.txt",
    "f36ef98bb4166a4d470beeb0c96207043f04b93e427a692d4219ee175593440a"
  ],
  [
    "upstream/packages/server/service/mod.ts",
    "ee4b81be73837bcecb3211032cb76f32c743f8446660d501fa9e7aab880e6643"
  ],
  [
    "upstream/packages/server/service/runtime.ts-excerpt.txt",
    "c0b8b675d579a28f5d3226194890705e378058a313684e8381ff4beaf3e30793"
  ]
];
const hash = async (bytes) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (v) => v.toString(16).padStart(2, "0")).join("");
for (const [path, digest] of expected) { if (await hash(await Deno.readFile(path)) !== digest) throw new Error(`Changed fixture: ${path}`); }
console.log("fixture unchanged");
