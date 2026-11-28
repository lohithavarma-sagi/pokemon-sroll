import { NavLink } from "react-router-dom";
import { NAV_ITEMS } from "../navigation";

export default function MobileNavigation() {
  return (
    <nav className="mobile-nav" aria-label="Main">
      <ul>
        {NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink to={item.to} end={item.to === "/"} className="mobile-nav__link">
              <span className="mobile-nav__icon">
                <item.icon size={22} aria-hidden="true" />
              </span>
              <span className="mobile-nav__label">{item.shortLabel}</span>
              <span className="sr-only">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
