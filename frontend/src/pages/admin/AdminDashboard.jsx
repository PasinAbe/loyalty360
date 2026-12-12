import { useState } from "react";
import { Card, Button, Banner, Badge, Table, Loading, StatCard, useAsync } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";

// Admin screen: all businesses, their plan, activate or deactivate.
export default function AdminDashboard() {
  const api = useApi();
  const [version, setVersion] = useState(0);
  const { data, loading, error } = useAsync(() => api.listTenants(), [api, version]);
  const [failed, setFailed] = useState("");

  async function toggle(t) {
    if (!window.confirm(`${t.active ? "Deactivate" : "Activate"} ${t.name}?`)) return;
    setFailed("");
    try { await api.setTenantActive(t.id, !t.active); setVersion((v) => v + 1); }
    catch (ex) { setFailed(ex.message); }
  }

  const active = (data || []).filter((t) => t.active).length;
  return (
    <>
      <h2>Businesses</h2>
      <div className="grid g3">
        <StatCard label="Businesses" value={data?.length ?? "-"} />
        <StatCard label="Active" value={data ? active : "-"} />
        <StatCard label="Inactive" value={data ? data.length - active : "-"} />
      </div>
      <Banner kind="error">{failed}</Banner>
      <Card>
        {loading ? <Loading /> : error ? <Banner kind="error">{error}</Banner> : (
          <div style={{ overflowX: "auto" }}><Table rows={data} empty="No businesses yet."
            columns={[
              { key: "name", label: "Business" },
              { key: "plan", label: "Plan", render: (t) => <Badge kind={["paid", "premium"].includes(t.plan) ? "ok" : "off"}>{t.plan || "free"}</Badge> },
              { key: "active", label: "Status", render: (t) => <Badge kind={t.active ? "ok" : "off"}>{t.active ? "Active" : "Inactive"}</Badge> },
              { key: "act", label: "", render: (t) => <Button variant={t.active ? "danger" : ""} onClick={() => toggle(t)}>{t.active ? "Deactivate" : "Activate"}</Button> },
            ]} /></div>
        )}
      </Card>
    </>
  );
}
