import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Rules from './pages/Rules.jsx'
import Customers from './pages/Customers.jsx'
import Rewards from './pages/Rewards.jsx'
import Analytics from './pages/Analytics.jsx'
import Admin from './pages/Admin.jsx'
import './styles.css'

// TODO: A/C ge login eka awama owner saha admin routes role eken protect karanna
createRoot(document.getElementById('root')).render(
  <HashRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  </HashRouter>
)
