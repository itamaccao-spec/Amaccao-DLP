import { useState } from 'react';
import { EmployeesPage } from './features/employees/EmployeesPage';
import { DevicesPage } from './features/devices/DevicesPage';

type Tab = 'devices' | 'employees';

export function App() {
  const [tab, setTab] = useState<Tab>('devices');

  return (
    <div className="layout">
      <header className="topbar">
        <strong>AMACCAO DLP</strong>
        <nav>
          <a
            href="#"
            className={tab === 'devices' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('devices');
            }}
          >
            Máy tính
          </a>
          <a
            href="#"
            className={tab === 'employees' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('employees');
            }}
          >
            Nhân viên
          </a>
        </nav>
      </header>
      <main className="content">{tab === 'devices' ? <DevicesPage /> : <EmployeesPage />}</main>
    </div>
  );
}
