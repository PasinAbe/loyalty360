// Shared UI kit. C and D both build screens from these so everything looks the same.
import { useEffect, useState } from "react";

export const Card = ({ title, children, className = "" }) => (
  <section className={`card ${className}`}>{title && <h3>{title}</h3>}{children}</section>
);

export const Button = ({ variant, block, ...p }) => (
  <button {...p} className={`btn ${variant || ""} ${block ? "block" : ""}`} />
);

export const Field = ({ label, ...p }) => (
  <div><label>{label}</label><input {...p} /></div>
);

export const Spinner = () => <span className="spinner" aria-label="Loading" />;

export const Loading = ({ text = "Loading..." }) => (
  <div className="empty"><Spinner /> <div>{text}</div></div>
);

export const EmptyState = ({ children }) => <div className="empty">{children}</div>;

// kind: "error" | "ok" | "info"
export const Banner = ({ kind = "info", children }) =>
  children ? <div className={`banner ${kind}`} role={kind === "error" ? "alert" : "status"}>{children}</div> : null;

export const StatCard = ({ label, value }) => (
  <div className="card stat"><div className="v">{value}</div><div className="l">{label}</div></div>
);

export const Badge = ({ kind, children }) => <span className={`badge ${kind || ""}`}>{children}</span>;

// columns: [{ key, label, render?(row) }]. Shows an empty state when there are no rows.
export function Table({ columns, rows, onRowClick, selectedId, empty = "Nothing here yet." }) {
  if (!rows?.length) return <EmptyState>{empty}</EmptyState>;
  return (
    <table>
      <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} className={`${onRowClick ? "pick" : ""} ${selectedId === r.id ? "sel" : ""}`} onClick={() => onRowClick?.(r)}>
            {columns.map((c) => <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Money helper. Amounts are rupees in the UI.
export const rs = (n) => `Rs. ${Number(n || 0).toLocaleString("en-LK")}`;

// Small hook for async loading with loading/error state.
export function useAsync(fn, deps = []) {
  const [state, set] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let live = true;
    set((s) => ({ ...s, loading: true, error: null }));
    fn().then((data) => live && set({ data, loading: false, error: null }))
        .catch((e) => live && set({ data: null, loading: false, error: e.message }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
