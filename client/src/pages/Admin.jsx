import { useState } from 'react'
import { api } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { PageHeader, Stat, Avatar } from '../ui.jsx'

export default function Admin() {
  const [tenants, setTenants, error] = useData(api.getTenants)
  const [failed, setFailed] = useState('')
  if (!tenants) return <Status error={error} />
  const active = tenants.filter((t) => t.active).length
  const toggle = async (t) => {
    if (!window.confirm(`${t.active ? 'Deactivate' : 'Activate'} ${t.name}?`)) return
    try { setTenants(await api.setTenantActive(t.id, !t.active)) }
    catch (err) { setFailed(err.message) }
  }
  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle="Manage the businesses using Loyalty360." />
      <div className="stats">
        <Stat icon="home" label="Businesses" value={tenants.length} />
        <Stat icon="check" label="Active" value={active} />
        <Stat icon="shield" label="Inactive" value={tenants.length - active} />
      </div>
      <p className="error">{failed}</p>
      <section className="card table">
        <table>
          <thead><tr><th>Business</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {tenants.map((t) => (
              <tr key={t.id}>
                <td><div className="person"><Avatar name={t.name} />{t.name}</div></td>
                <td><span className={t.active ? 'badge on' : 'badge off'}>{t.active ? 'Active' : 'Inactive'}</span></td>
                <td><button className={t.active ? 'btn danger' : 'btn'} onClick={() => toggle(t)}>{t.active ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
