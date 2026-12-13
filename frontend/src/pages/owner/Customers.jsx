import { useEffect, useState } from "react";
import { Card, Table, Loading, Banner, Badge } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";
import "./owner.css";

export default function Customers() {
  const api = useApi();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  // Search runs on the server (debounced), same call the cashier screen uses.
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      api.searchCustomers(q).then((r) => live && (setRows(r), setError(""))).catch((e) => live && setError(e.message));
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [q, api]);

  return (
    <>
      <h2>Customers</h2>
      <Card>
        <input className="o-search" aria-label="Search customers" placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <Banner kind="error">{error}</Banner>
        {!rows && !error ? <Loading /> : (
          <div style={{ overflowX: "auto" }}><Table rows={rows || []} empty="No customers found."
            columns={[
              { key: "name", label: "Customer" }, { key: "phone", label: "Phone" },
              { key: "points", label: "Points", render: (r) => <Badge>{r.points} pts</Badge> },
            ]} /></div>
        )}
      </Card>
    </>
  );
}
