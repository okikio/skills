interface ButtonProps {
  variant?: "primary" | "secondary";
}
export function Button(props: ButtonProps) { return <button>{props.variant}</button>; }
