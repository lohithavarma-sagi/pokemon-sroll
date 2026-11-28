import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";

type Variant = "primary" | "gold" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface BaseProps {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  iconAfter?: ReactNode;
  glow?: boolean;
  block?: boolean;
  iconOnly?: boolean;
  className?: string;
  children?: ReactNode;
}

type ButtonProps = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    to?: undefined;
    href?: undefined;
    loading?: boolean;
  };

type RouteLinkProps = BaseProps & { to: string; href?: undefined; "aria-label"?: string };
type ExternalLinkProps = BaseProps & { href: string; to?: undefined; "aria-label"?: string };

export type GameButtonProps = ButtonProps | RouteLinkProps | ExternalLinkProps;

function classesFor({ variant = "secondary", size = "md", glow, block, iconOnly, className }: BaseProps) {
  return [
    "btn",
    `btn--${variant}`,
    size !== "md" && `btn--${size}`,
    glow && "btn--glow",
    block && "btn--block",
    iconOnly && "btn--icon",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

/** The one button style used across every module. Renders a route link, external link or button. */
export default function GameButton(props: GameButtonProps) {
  const className = classesFor(props);
  const content = (
    <>
      {props.icon}
      {props.children}
      {props.iconAfter}
    </>
  );

  if (props.to !== undefined) {
    return (
      <Link to={props.to} className={className} aria-label={props["aria-label"]}>
        {content}
      </Link>
    );
  }

  if (props.href !== undefined) {
    return (
      <a href={props.href} className={className} target="_blank" rel="noopener noreferrer" aria-label={props["aria-label"]}>
        {content}
      </a>
    );
  }

  const {
    variant: _variant,
    size: _size,
    icon,
    iconAfter,
    glow: _glow,
    block: _block,
    iconOnly: _iconOnly,
    className: _className,
    children,
    loading,
    disabled,
    type,
    ...rest
  } = props;
  return (
    <button {...rest} type={type ?? "button"} className={className} disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading ? <span className="btn__spinner" aria-hidden="true" /> : icon}
      {children}
      {!loading && iconAfter}
    </button>
  );
}
