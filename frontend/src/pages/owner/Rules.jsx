import { useEffect, useState } from "react";
import { Card, Field, Button, Banner, Loading, useAsync } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";
import "./owner.css";

// The backend stores cents (10000 = Rs. 100 per point). The screen shows rupees.
export default function Rules() {
  const api = useApi();
  const { data, loading, error } = useAsync(() => api.getRules(), [api]);
  const [rupees, setRupees] = useState("");
  const [active, setActive] = useState(true);
  const [bill, setBill] = useState(2500);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) { setRupees(String(data.spendPerPoint / 100)); setActive(data.active); } }, [data]);

  if (loading) return <Loading />;
  if (error) return <Banner kind="error">{error}</Banner>;

  const cents = Math.round(Number(rupees) * 100);
  const valid = Number.isFinite(cents) && cents > 0;
  const preview = active && valid ? Math.floor((Number(bill) * 100) / cents) : 0;

  async function save(e) {
    e.preventDefault();
    if (!valid) return setMsg({ kind: "error", text: "Enter an amount greater than zero." });
    setBusy(true); setMsg(null);
    try { await api.saveRules({ spendPerPoint: cents, active }); setMsg({ kind: "ok", text: "Rule saved." }); }
    catch (ex) { setMsg({ kind: "error", text: ex.message }); }
    finally { setBusy(false); }
  }

  return (
    <>
      <h2>Loyalty rules</h2>
      <div className="grid g2">
        <Card title="Earning rule">
          <form onSubmit={save}>
            <Field label="Spend for 1 point (Rs.)" type="number" min="1" step="1" value={rupees} onChange={(e) => { setRupees(e.target.value); setMsg(null); }} required />
            <label className="o-check"><input type="checkbox" checked={active} onChange={(e) => { setActive(e.target.checked); setMsg(null); }} /> Rule is active</label>
            {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
            <Button disabled={busy}>{busy ? "Saving..." : "Save rule"}</Button>
          </form>
        </Card>
        <Card title="Live preview">
          <Field label="Sample bill (Rs.)" type="number" min="0" value={bill} onChange={(e) => setBill(e.target.value)} />
          <div className="o-preview">{preview}<span> points</span></div>
          <p style={{ color: "var(--muted)" }}>{active ? `Every Rs. ${rupees || 0} earns 1 point.` : "The rule is switched off."} Preview only, the server calculates the real points.</p>
        </Card>
      </div>
    </>
  );
}
