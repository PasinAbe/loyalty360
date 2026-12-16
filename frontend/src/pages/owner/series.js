// Turns the analytics `sales` list into [label, value] pairs for charts.
export const sum = (rows) => rows.reduce((t, [, v]) => t + v, 0);
export const toSeries = (sales, format) => {
  const label = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", format);
  return {
    earned: sales.map((d) => [label(d.date), d.pointsIssued]),
    redeemed: sales.map((d) => [label(d.date), d.pointsRedeemed]),
  };
};
