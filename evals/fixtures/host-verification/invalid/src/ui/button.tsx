interface ButtonProps {
  variant?: string;
}
export function Button(props: ButtonProps) { return <button>{props.variant}</button>; }
