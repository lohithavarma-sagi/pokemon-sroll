import "./world-backdrop.css";

interface WorldBackdropProps {
  /** "tilted" renders the terrain as a ground plane receding to the horizon; "flat" is a top-down backdrop. */
  variant?: "tilted" | "flat";
  className?: string;
}

/** Decorative terrain environment. Not live map data. */
export default function WorldBackdrop({ variant = "tilted", className }: WorldBackdropProps) {
  return (
    <div className={["backdrop", `backdrop--${variant}`, className].filter(Boolean).join(" ")} aria-hidden="true">
      <div className="backdrop__plane" />
      <div className="backdrop__haze" />
      <div className="backdrop__shade" />
    </div>
  );
}
