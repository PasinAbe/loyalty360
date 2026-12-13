import { useState } from 'react'
import { api } from '../api.js'
import { useData, Status } from '../useData.jsx'
import { PageHeader, Avatar } from '../ui.jsx'

export default function Customers() {
  const [customers, , error] = useData(api.getCustomers)
  const [query, setQuery] = useState('')
  if (!customers) return <Status error={error} />
  const shown = customers.filter((c) => (c.name + ' ' + c.phone).toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <PageHeader title="Customers" subtitle={`${customers.length} members in your loyalty program.`} />
      <section className="card">
        <input className="search" aria-label="Search customers" placeholder="Search by name or phone"
          value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="table">
          <table>
            <thead><tr><th>Customer</th><th>Phone</th><th>Points</th></tr></thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td><div className="person"><Avatar name={c.name} />{c.name}</div></td>
                  <td>{c.phone}</td><td><b className="pill">{c.points} pts</b></td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan="3" className="muted">No customers found</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
