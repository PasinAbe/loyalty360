import { useState } from "react";
import { Card, Button, Banner, Loading, StatCard, EmptyState, useAsync } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";
import { toSeries, sum } from "./series.js";
import "./owner.css";

function Bars({ earned, redeemed }) {
  const max = Math.max(1, ...[...earned, ...redeemed].map(([, v]) => v));
  return (
    <>
      <div className="o-legend" style={{ justifyContent: "flex-start" }}><span><i className="o-dot e" />Earned</span><span><i className="o-dot r" />Redeemed</span></div>
      <div className="o-chart">
        {earned.map(([day, v], i) => (
          <div className="o-col" key={i}>
            <div className="o-bars">
              <div className="o-bar e" style={{ height: `${(v / max) * 100}%` }} title={`${day}: ${v} earned`} />
              <div className="o-bar r" style={{ height: `${(redeemed[i][1] / max) * 100}%` }} title={`${day}: ${redeemed[i][1]} redeemed`} />
            </div>
            <small>{day}</small>
          </div>
        ))}
      </div>
    </>
  );
}

export default function Analytics() {
  const api = useApi();
  const { data, loading, error } = useAsync(() => Promise.all([api.getDashboard(), api.getSubscription()]), [api]);
  const [msg, setMsg] = useState("");
  if (loading) return <Loading />;
  if (error) return <Banner kind="error">{error}</Banner>;

  const [dash, sub] = data;
  const s = toSeries(dash.sales, { day: "numeric" });
  const earned = sum(s.earned), redeemed = sum(s.redeemed);

  // Paid features unlock from the Polar webhook on the backend, never from the success page.
  async function subscribe() {
    try {
      const url = await api.getCheckoutUrl();
      if (url) window.location.assign(url); else setMsg("Checkout is not connected yet.");
    } catch (ex) { setMsg(ex.message); }
  }

  return (
    <>
      <h2>Analytics</h2>
      <section className="o-plan">
        <div><h3>{sub.active ? "You are subscribed" : "You are on the Free plan"}</h3>
          <p role="status">{msg || "Manage your Loyalty360 subscription here."}</p></div>
        {!sub.active && <Button onClick={subscribe}>Subscribe</Button>}
      </section>
      <div className="grid g3">
        <StatCard label="Points earned (14 days)" value={earned.toLocaleString()} />
        <StatCard label="Points redeemed (14 days)" value={redeemed.toLocaleString()} />
        <StatCard label="Redemption rate" value={`${earned ? Math.round((redeemed / earned) * 100) : 0}%`} />
      </div>
      <Card title="Earned vs redeemed">{s.earned.length ? <Bars {...s} /> : <EmptyState>No activity yet.</EmptyState>}</Card>
    </>
  );
}
