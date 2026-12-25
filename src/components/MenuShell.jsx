import AmbientField from "./AmbientField.jsx";
import PlanDecor from "./PlanDecor.jsx";

export default function MenuShell({ children, wide = false, menu = null }) {
  return (
    <div className="menu">
      <a className="skip" href="#main">
        К содержанию
      </a>
      <AmbientField />
      <PlanDecor />
      <div className={`menu-body ${wide ? "wide" : ""}${menu ? " with-menu" : ""}`} id="main">
        {children}
        {menu}
      </div>
    </div>
  );
}

