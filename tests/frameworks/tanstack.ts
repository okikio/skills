import type { LintCase } from "../lint_cases.ts";
import { react } from "./manifests.ts";

const query = `import { useQuery } from "@tanstack/react-query";\n`;

/** Rules about TanStack. */
export const tanstack: LintCase[] = [
  {
    rule: "query-key",
    path: "invoice.ts",
    bad: `${query}export const useInvoice = (props: Props) =>
  useQuery({
    queryKey: ["invoice", props.id],
    queryFn: () => load(props.id, props.account!.id),
  });
`,
    good: `${query}import { keys, load } from "./api.ts";
export function useInvoice(account: string, filter: Filter, get: typeof fetch) {
  const base = "/invoices";
  let last: AbortSignal | undefined;
  useQuery({
    queryKey: keys.detail(account),
    queryFn: ({ signal }): Row => {
      last = signal;
      return load(base, account, get);
    },
  });
  return useQuery({
    queryKey: ["invoices", { filter }, account] as const,
    queryFn: async () => {
      const page = await load(filter.page);
      return page.rows.map((row) => row.id + account.trim());
    },
  });
}
`,
  },
  {
    // The name of the variable is in the key only as text.
    rule: "query-key",
    path: "invoice.ts",
    bad: `import { queryOptions as options } from "@tanstack/solid-query";
export const invoice = (id: string) =>
  options({ queryKey: ["id"], queryFn: () => load(id) });
`,
    good: `const queryKey = ["a"];
export const plain = (id: string) => ({ queryKey, queryFn: () => load(id) });
`,
  },
  {
    rule: "query-client",
    path: "app.tsx",
    files: react,
    bad:
      `import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
export function App() {
  const client = new QueryClient();
  return <QueryClientProvider client={client} />;
}
`,
    good: `import { QueryClient } from "@tanstack/react-query";
import { useState } from "react";
const shared = new QueryClient();
export function App() {
  const [client] = useState(() => new QueryClient());
  return <Page client={client} shared={shared} />;
}
export async function Shell() {
  return <Page client={new QueryClient()} />;
}
export const create = () => new QueryClient();
`,
  },
  {
    rule: "query-rest",
    path: "rows.tsx",
    files: react,
    bad: `${query}export function useRows() {
  const { data, ...rest } = useQuery(rows);
  return [data, rest];
}
`,
    good: `${query}export function useRows() {
  const { data, isPending } = useQuery(rows);
  const { first, ...others } = data;
  return [isPending, first, others];
}
`,
  },
  {
    rule: "query-rest",
    path: "rows.tsx",
    files: react,
    bad: `${query}export function useRows() {
  const query = useQuery(rows);
  return { ...query, isEmpty: query.data?.length === 0 };
}
`,
  },
  {
    rule: "query-deps",
    path: "save.tsx",
    files: react,
    bad: `import { useMutation } from "@tanstack/react-query";
import { useCallback } from "react";
export function useSave() {
  const save = useMutation(options);
  return useCallback(() => save.mutate(), [save]);
}
`,
    good: `import { useMutation } from "@tanstack/react-query";
import { useCallback } from "react";
export function useSave(row: string) {
  const { mutate } = useMutation(options);
  return useCallback(() => mutate(row), [mutate, row]);
}
`,
  },
  {
    rule: "query-options",
    path: "rows.tsx",
    files: react,
    bad: `${query}export const useRows = () =>
  useQuery({ queryKey: ["rows"], queryFn: load });
`,
    good: `import { queryOptions, useQuery } from "@tanstack/react-query";
export const rows = queryOptions({ queryKey: ["rows"], queryFn: load });
export const useRows = () => useQuery({ ...rows, enabled: true });
`,
  },
  {
    rule: "query-result",
    path: "rows.ts",
    bad: `import { queryOptions } from "@tanstack/react-query";
export const rows = queryOptions({
  queryKey: ["rows"],
  queryFn: async () => {
    await load();
  },
});
`,
    good: `import { queryOptions } from "@tanstack/react-query";
export const rows = queryOptions({
  queryKey: ["rows"],
  queryFn: async () => {
    if (await load()) return 1;
    return null;
  },
});
export const none = queryOptions({
  queryKey: ["none"],
  queryFn() {
    throw new Error("Not ready.");
  },
});
`,
  },
  {
    rule: "option-order",
    path: "route.tsx",
    bad: `import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/rows")({
  loader: ({ context }) => context.rows,
  component: Rows,
  beforeLoad: () => ({ rows: [] }),
});
`,
    fixed: `import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/rows")({
  beforeLoad: () => ({ rows: [] }),
  component: Rows,
  loader: ({ context }) => context.rows,
});
`,
    good: `import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/rows")({
  ...shared,
  loader: ({ context }) => context.rows,
  beforeLoad: () => ({ rows: [] }),
});
`,
  },
  {
    // The comment would stay at the wrong option, so a person moves it.
    rule: "option-order",
    path: "save.ts",
    bad: `import { useMutation } from "@tanstack/react-query";
export const useSave = () =>
  useMutation({
    onError: restore,
    // Show the new row at once.
    onMutate: add,
  });
`,
    good: `import { useMutation } from "@tanstack/react-query";
export const useSave = () => useMutation({ mutationFn: save, onMutate: add, onError: restore });
`,
  },
  {
    rule: "state-select",
    path: "path.tsx",
    bad: `import { useRouterState } from "@tanstack/react-router";
export const usePath = () => useRouterState().location.pathname;
`,
    good: `import { useMatches, useRouterState } from "@tanstack/react-router";
export const usePath = (options: Options) => [
  useRouterState({ select: (state) => state.location.pathname }),
  useRouterState(options),
  useMatches({ ...options }),
];
`,
  },
  {
    rule: "state-select",
    path: "cart.tsx",
    bad: `import { useSelector } from "@tanstack/react-store";
export function useTotal() {
  const { total } = useSelector(cart);
  return total;
}
`,
    good: `import { useSelector } from "@tanstack/react-store";
export const useTotal = () => [useSelector(cart, (state) => state.total), useSelector(count)];
`,
  },
  {
    rule: "stable-rows",
    path: "rows.tsx",
    files: react,
    bad: `import { useTable } from "@tanstack/react-table";
export function Rows({ query }: Props) {
  const data = query.data ?? [];
  const table = useTable({ features, columns, data });
  return <table>{table.id}</table>;
}
`,
    good: `import { useTable } from "@tanstack/react-table";
import { useMemo } from "react";
const none: Row[] = [];
const columns = [helper.accessor("name")];
export function Rows({ query }: Props) {
  const data = query.data ?? none;
  const sorted = useMemo(() => data.toSorted(), [data]);
  const table = useTable({ features, columns, data: sorted });
  return <table>{table.id}</table>;
}
`,
  },
];
