# Rules that others had first

We copied the idea of these rules, and rewrote each one in TypeScript for Oxlint
and Deno lint. Many cases in `tests/lint_framework_cases.ts` follow the tests of
the package. The comment above each rule says where ours differs.

| Package                                                                                                                                  | Copyright                                                    | Our rules                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| [@tanstack/eslint-plugin-query](https://github.com/TanStack/query), [@tanstack/eslint-plugin-router](https://github.com/TanStack/router) | Copyright (c) 2021-present Tanner Linsley                    | `option-order`, `query-client`, `query-deps`, `query-key`, `query-options`, `query-rest`, `query-result`, `state-select`       |
| [eslint-plugin-solid](https://github.com/solidjs/eslint-plugin-solid)                                                                    | Copyright (c) 2021 Josh Wilson                               | `solid-accessor`, `solid-attribute`, `solid-deps`, `solid-for`, `solid-props`, `solid-return`, `solid-snapshot`, `solid-write` |
| [eslint-plugin-react-you-might-not-need-an-effect](https://github.com/NickvanDyke/eslint-plugin-react-you-might-not-need-an-effect)      | Copyright (c) 2025 Nick van Dyke                             | `effect-event`, `effect-parent`, `effect-store`                                                                                |
| [@eslint-react](https://github.com/Rel1cx/eslint-react)                                                                                  | Copyright (c) 2023 Rel1cx and Other Contributors             | `effect-cleanup`, `modern-react`, `rendered-zero`                                                                              |
| [eslint-plugin-unicorn](https://github.com/sindresorhus/eslint-plugin-unicorn)                                                           | Copyright (c) Sindre Sorhus                                  | `abort-timeout`, `late-event`, `using-escape`                                                                                  |
| [eslint-plugin-zod](https://github.com/marcalexiei/eslint-plugin-zod)                                                                    | Copyright (c) 2025-present Marco Pasqualetti                 | `schema-place`, `zod-form`, `zod-trap`                                                                                         |
| [@e18e/eslint-plugin](https://github.com/e18e/eslint-plugin)                                                                             | Copyright (c) 2025 e18e                                      | `kept-format`                                                                                                                  |
| [Biome](https://github.com/biomejs/biome)                                                                                                | Copyright (c) 2023-present Biome Developers and Contributors | `late-event`, `outer-database`                                                                                                 |
| [eslint-plugin-astro](https://github.com/ota-meshi/eslint-plugin-astro)                                                                  | Copyright (c) 2022 Yosuke Ota                                | `island-content`                                                                                                               |

`bench-setup`, `boolean-props`, `stable-rows` and the other `island-*` checks
are our own.

## License of all of them

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
