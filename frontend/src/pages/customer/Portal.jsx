import { Card, Table, Loading, Banner, rs, useAsync, Badge } from "../../components/ui.jsx";
import { useApi } from "../../auth/AuthContext.jsx";

// Customer portal v1: balances per business (kept separate) + history.
export default function Portal() {
  const api = useApi();
  const acc = useAsync(() => api.myAccounts(), []);
  const hist = useAsync(() => api.myHistory(), []);
  const rew = useAsync(() => api.myRewards(), []);
  const pts = Object.fromEntries((acc.data || []).map((a) => [a.businessId, a.points]));
  return (
    <>
      <h2>My loyalty points</h2>
      <Card title="Balances">
        {acc.loading ? <Loading /> : acc.error ? <Banner kind="error">{acc.error}</Banner> : (
          <Table rows={acc.data.map((a) => ({ ...a, id: a.businessId }))} empty="You have no loyalty accounts yet."
            columns={[{ key: "businessName", label: "Business" }, { key: "points", label: "Points" }]} />
        )}
      </Card>
      <Card title="Rewards you can earn">
        {rew.loading || acc.loading ? <Loading /> : rew.error ? <Banner kind="error">{rew.error}</Banner> : (
          <Table rows={rew.data} empty="No rewards available yet."
            columns={[
              { key: "businessName", label: "Business" },
              { key: "name", label: "Reward" },
              { key: "requiredPoints", label: "Points needed" },
              { key: "s", label: "Status", render: (r) => ((pts[r.businessId] || 0) >= r.requiredPoints
                ? <Badge kind="ok">Ready to redeem</Badge>
                : <Badge kind="off">{r.requiredPoints - (pts[r.businessId] || 0)} more points</Badge>) },
            ]} />
        )}
      </Card>
      <Card title="History">
        {hist.loading ? <Loading /> : hist.error ? <Banner kind="error">{hist.error}</Banner> : (
          <Table rows={hist.data.map((h, i) => ({ ...h, id: i }))} empty="No activity yet."
            columns={[
              { key: "createdAt", label: "Date", render: (r) => new Date(r.createdAt).toLocaleDateString() },
              { key: "businessName", label: "Business" },
              { key: "type", label: "Type", render: (r) => <Badge>{r.type}</Badge> },
              { key: "detail", label: "Detail", render: (r) => (r.type === "purchase" ? rs(r.amount) : r.rewardName) },
              { key: "points", label: "Points", render: (r) => (r.points > 0 ? `+${r.points}` : r.points) },
            ]} />
        )}
      </Card>
    </>
  );
}
