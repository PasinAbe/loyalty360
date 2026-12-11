import { NavLink, Outlet } from 'react-router-dom'
import { Icon } from './ui.jsx'

const links = [
  ['/', 'Dashboard', 'home'], ['/rules', 'Loyalty Rules', 'sliders'], ['/customers', 'Customers', 'users'],
  ['/rewards', 'Rewards', 'gift'], ['/analytics', 'Analytics', 'chart'], ['/admin', 'Admin', 'shield'],
]

export default function Layout() {
  return (
    <div className="app">
      <aside>
        <div className="brand"><span className="logo"><Icon name="star" /></span>Loyalty360</div>
        <nav>
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end><Icon name={icon} />{label}</NavLink>
          ))}
        </nav>
        <div className="side-foot">Rewards that bring customers back.</div>
      </aside>
      <main><Outlet /></main>
    </div>
  )
}
