// Podu components: icons, page header, stat card, avatar, chart
const paths = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  sliders: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0M16 4v4M8 10v4M18 16v4',
  users: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 15a7 7 0 014 6',
  gift: 'M4 11h16v10H4zM2 7h20v4H2zM12 7v14M12 7C9 7 7 6 7 4.5S9 2 12 7c3-5 5-4 5-2.5S15 7 12 7z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2 7.5 14 3 9.6l6.2-.9z',
  check: 'M5 12l5 5 9-10',
}

export const Icon = ({ name, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>
)

export const PageHeader = ({ title, subtitle, children }) => (
  <header className="page-head">
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    {children}
  </header>
)

export const Stat = ({ icon, label, value }) => (
  <div className="card stat">
    <span className="stat-icon"><Icon name={icon} size={22} /></span>
    <div><span className="muted">{label}</span><strong>{value}</strong></div>
  </div>
)

export const Avatar = ({ name }) => (
  <span className="avatar">{name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
)

export function WeekChart({ earned, redeemed }) {
  const max = Math.max(1, ...[...earned, ...redeemed].map(([, v]) => v))
  const height = (v) => ({ height: `${(v / max) * 100}%` })
  return (
    <>
      <div className="legend"><span><i className="dot earned" />Earned</span><span><i className="dot redeemed" />Redeemed</span></div>
      <div className="chart">
        {earned.map(([day, v], i) => (
          <div className="col" key={day}>
            <div className="bars">
              <div className="bar earned" style={height(v)} title={`${day}: ${v} earned`} />
              <div className="bar redeemed" style={height(redeemed[i][1])} title={`${day}: ${redeemed[i][1]} redeemed`} />
            </div>
            <small>{day}</small>
          </div>
        ))}
      </div>
    </>
  )
}
