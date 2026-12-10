# Select the installed component base

Read `components.json`, the current `info` result and the copied component source
before changing props. Base UI and Radix expose different composition and value
contracts. React Aria is another supported base and needs its own installed
documentation. Use [forms](forms.md) for labels and validation, and
[composition](composition.md) for the full component structure.

These maintained examples adapt the imported shadcn guidance under its
[license](../LICENSE.md). Component names refer to the project's installed
shadcn exports; imports and application state are omitted unless shown.

## Trigger composition preserves one interactive element

Radix commonly uses `asChild`; Base UI uses `render`. The custom child must
forward the required props and ref. Do not nest one button inside another.

**Incorrect:** this introduces a second interactive button inside the trigger.

```tsx example=counterexample
<DialogTrigger><Button>Open</Button></DialogTrigger>
```

For Radix, compose the button as the trigger's child.

```tsx
<DialogTrigger asChild><Button type="button">Open</Button></DialogTrigger>
```

For Base UI, supply the button through `render`.

```tsx
<DialogTrigger render={<Button type="button" />}>Open</DialogTrigger>
```

When a Base button renders a link, set `nativeButton={false}` so its behavior
matches the rendered element. A navigation action still needs a real destination.

```tsx
<Button render={<a href="/docs" />} nativeButton={false}>Read the docs</Button>
```

The corresponding Radix composition uses `asChild`.

```tsx
<Button asChild><a href="/docs">Read the docs</a></Button>
```

Check each primitive's props instead of assuming every component supports the
same composition option. Preserve native button semantics for ordinary actions.

## Select values, labels and placement

Base UI's `items` can map values to displayed labels. Current Base UI also
supports `SelectValue`'s `placeholder` prop. A null-valued item is a separate
choice for a selection that can be cleared from the popup; it is not required
just to display a placeholder. Older copied components may differ.

The Base UI excerpt supplies public labels and string values for the two options.

```tsx
const fruits = [
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
];

<Select items={fruits}>
  <SelectTrigger aria-label="Fruit"><SelectValue placeholder="Select a fruit" /></SelectTrigger>
  <SelectContent alignItemWithTrigger={false} side="bottom">
    <SelectGroup>
      {fruits.map((fruit) => <SelectItem key={fruit.value} value={fruit.value}>{fruit.label}</SelectItem>)}
    </SelectGroup>
  </SelectContent>
</Select>;
```

The Radix excerpt supplies the labels through its items and uses its placement API.

```tsx
<Select>
  <SelectTrigger aria-label="Fruit"><SelectValue placeholder="Select a fruit" /></SelectTrigger>
  <SelectContent position="popper">
    <SelectGroup>
      <SelectItem value="apple">Apple</SelectItem>
      <SelectItem value="banana">Banana</SelectItem>
    </SelectGroup>
  </SelectContent>
</Select>
```

Base UI supports multiple selections and object values. If using objects, define
stable identity and `itemToStringValue` for form serialization; handle an empty
selection in the value renderer. Radix Select's ordinary contract is a single
string value. Read the actual Select API before migrating a stored value shape.

## ToggleGroup values include the empty-selection case

| Base | One pressed item | Multiple pressed items |
| --- | --- | --- |
| Base UI | Array value; omit `multiple` | Array value with `multiple` |
| Radix | String value with `type="single"` | Array value with `type="multiple"` |

This Base UI fragment omits the installed component imports. The state owner
keeps one selected frequency even if the primitive proposes an empty selection.

```tsx example=fragment
import { useState } from "react";

/** Keeps one frequency selected through Base UI's array-valued contract. */
function Frequency() {
  const [value, setValue] = useState("daily");
  return (
    <ToggleGroup aria-label="Frequency" value={[value]} onValueChange={(values) => {
      const next = values[0];
      if (next !== undefined) setValue(next);
    }}>
      <ToggleGroupItem value="daily">Daily</ToggleGroupItem>
      <ToggleGroupItem value="weekly">Weekly</ToggleGroupItem>
    </ToggleGroup>
  );
}
```

For Radix, use a string and the explicit single-selection mode. Imports are
omitted in this alternative component fragment.

```tsx example=fragment
/** Keeps one frequency selected through Radix's string-valued contract. */
function Frequency() {
  const [value, setValue] = React.useState("daily");
  return (
    <ToggleGroup type="single" aria-label="Frequency" value={value} onValueChange={(next) => {
      if (next !== "") setValue(next);
    }}>
      <ToggleGroupItem value="daily">Daily</ToggleGroupItem>
      <ToggleGroupItem value="weekly">Weekly</ToggleGroupItem>
    </ToggleGroup>
  );
}
```

Use a radio group when the product is choosing one required form option rather
than toggling toolbar state. The number of options alone does not choose the
accessible interaction model.

## Slider values and thumb names

Base UI's primitive accepts a number or an array; an array with one value is
valid. Radix uses arrays. Both use arrays for multiple thumbs. Do not cast away
`number | number[]` merely to fit a setter: narrow the callback result or use the
installed wrapper's precise generic contract.

Each thumb needs an accessible name. This Base UI primitive example names a
minimum and maximum explicitly; it is separate from shadcn's styled wrapper.

```tsx
import { Slider } from "@base-ui/react/slider";

/** Exposes two named range thumbs using the primitive's array-valued contract. */
function PriceRange() {
  return (
    <Slider.Root defaultValue={[25, 75]} min={0} max={100}>
      <Slider.Label>Price range</Slider.Label>
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb index={0} aria-label="Minimum price" />
          <Slider.Thumb index={1} aria-label="Maximum price" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
```

For the copied shadcn wrapper, inspect how its props reach the generated thumbs.
Verify the accessible names in the rendered tree rather than assuming a root
label is forwarded. Test keyboard steps, limits, crossing policy and form output.

## Accordion modes retain complete item composition

Base UI uses array values and a `multiple` Boolean. Radix uses a string for
`type="single"` and an array for `type="multiple"`; `collapsible` affects the
single mode. Keep headings, triggers and content associated after migration.

This Base UI shadcn excerpt opens one complete item initially.

```tsx
<Accordion defaultValue={["delivery"]}>
  <AccordionItem value="delivery">
    <AccordionTrigger>When will it arrive?</AccordionTrigger>
    <AccordionContent>Check the delivery estimate in your order details.</AccordionContent>
  </AccordionItem>
</Accordion>
```

For the Radix variant, the outer element becomes
`<Accordion type="single" collapsible defaultValue="delivery">`; keep the same
complete item structure. Confirm the wrapper's exports and heading level.

Primary references: [shadcn Select](https://ui.shadcn.com/docs/components/base/select),
[Base Select](https://base-ui.com/react/components/select),
[Base Toggle Group](https://base-ui.com/react/components/toggle-group),
[Base Slider](https://base-ui.com/react/components/slider),
[Base Accordion](https://base-ui.com/react/components/accordion).
