import { useState } from "react";
import { Card, Field, Button, Banner, Table, Loading, useAsync } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";
import "./owner.css";

const empty = { id: null, name: "", requiredPoints: "" };

export default function Rewards() {
  const api = useApi();
  const [version, setVersion] = useState(0);
  const { data, loading, error } = useAsync(() => api.ownerRewards(), [api, version]);
  const [form, setForm] = useState(empty);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const reload = () => setVersion((v) => v + 1);

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) return setMsg({ kind: "error", text: "Name is required." });
    setBusy(true); setMsg(null);
    try {
      await api.saveReward({ id: form.id, name: form.name.trim(), requiredPoints: Number(form.requiredPoints) });
      setForm(empty); setMsg({ kind: "ok", text: form.id ? "Reward updated." : "Reward added." }); reload();
    } catch (ex) { setMsg({ kind: "error", text: ex.message }); } finally { setBusy(false); }
  }
  async function remove(r) {
    if (!window.confirm(`Delete "${r.name}"?`)) return;
    try { await api.deleteReward(r.id); if (form.id === r.id) setForm(empty); setMsg(null); reload(); }
    catch (ex) { setMsg({ kind: "error", text: ex.message }); }
  }

  return (
    <>
      <h2>Rewards</h2>
      <Card title={form.id ? "Edit reward" : "Add a reward"}>
        <form onSubmit={submit}>
          <div className="grid g2">
            <Field label="Reward name" placeholder="e.g. Free coffee" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Field label="Points needed" type="number" min="1" step="1" value={form.requiredPoints} onChange={(e) => setForm({ ...form, requiredPoints: e.target.value })} required />
          </div>
          {msg && <Banner kind={msg.kind}>{msg.text}</Banner>}
          <div className="row" style={{ marginTop: ".8rem" }}>
            <Button disabled={busy}>{form.id ? "Update reward" : "Add reward"}</Button>
            {form.id && <Button type="button" variant="ghost" onClick={() => setForm(empty)}>Cancel</Button>}
          </div>
        </form>
      </Card>
      <Card title="Your rewards">
        {loading ? <Loading /> : error ? <Banner kind="error">{error}</Banner> : (
          <div style={{ overflowX: "auto" }}><Table rows={data} empty="No rewards yet. Add your first one above."
            columns={[
              { key: "name", label: "Reward" }, { key: "requiredPoints", label: "Points" },
              { key: "act", label: "", render: (r) => (
                <div className="row">
                  <Button variant="ghost" onClick={() => setForm({ id: r.id, name: r.name, requiredPoints: r.requiredPoints })}>Edit</Button>
                  <Button variant="danger" onClick={() => remove(r)}>Delete</Button>
                </div>) },
            ]} /></div>
        )}
      </Card>
    </>
  );
}
