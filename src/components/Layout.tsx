import { NavLink, Outlet } from 'react-router-dom';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="header-bar">
        <span>SUPPLY CHAIN OPERATIONS DASHBOARD</span>
      </header>
      
      <nav className="tab-nav">
        <NavLink 
          to="/" 
          className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`}
          end
        >
          Dashboard
        </NavLink>
        <NavLink 
          to="/supply-demand" 
          className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`}
        >
          Supply vs Demand
        </NavLink>
        <NavLink 
          to="/indent-fulfilment" 
          className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`}
        >
          Indent vs Fulfilment
        </NavLink>
        <NavLink 
          to="/master-data" 
          className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`}
        >
          Master Data
        </NavLink>
      </nav>

      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
