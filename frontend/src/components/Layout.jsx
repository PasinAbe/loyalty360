import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

// Nav links per role. D: add your owner/admin links here.
const NAV = {
  cashier: [{ to: "/pos", label: "Cashier POS" }],
  customer: [{ to: "/portal", label: "My points" }],
  owner: [
    { to: "/owner", label: "Dashboard" }, { to: "/owner/rules", label: "Loyalty rules" },
    { to: "/owner/customers", label: "Customers" }, { to: "/owner/rewards", label: "Rewards" },
    { to: "/owner/analytics", label: "Analytics" }, { to: "/pos", label: "Cashier POS" },
  ],
  admin: [{ to: "/admin", label: "Businesses" }],
};

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app">
      <nav className="side">
        <div className="logo">Loyalty360</div>
        {(NAV[user.role] || []).map((n) => (
          <NavLink key={n.to} to={n.to} end className={({ isActive }) => (isActive ? "active" : "")}>{n.label}</NavLink>
        ))}
        <div className="spacer" />
        <div className="who">{user.name}<br />{user.role}</div>
        <button className="btn ghost" onClick={logout}>Log out</button>
      </nav>
      <main className="main"><Outlet /></main>
    </div>
  );
}
