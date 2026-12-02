import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { MENU } from '../config/menu'

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  const items = MENU.filter((m) => m.roles.includes(user.role))

  return (
    <div className="app">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <div className="brand">School Management</div>
        <nav>
          {items.map((m) => (
            <NavLink
              key={m.to}
              to={m.to}
              end={m.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {m.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
            ☰
          </button>
          <div className="topbar-right">
            <span>
              {user.fullName} <span className="badge">{user.role}</span>
            </span>
            <button className="btn btn-light" onClick={logout}>
              Log out
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}