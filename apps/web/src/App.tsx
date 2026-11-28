import { useState } from 'react';
import { EmployeesPage } from './features/employees/EmployeesPage';
import { DevicesPage } from './features/devices/DevicesPage';
import { EventsPage } from './features/events/EventsPage';
import { ActivitiesPage } from './features/activities/ActivitiesPage';
import { PolicyPage } from './features/policy/PolicyPage';
import { AuditPage } from './features/audit/AuditPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { LoginBar } from './features/auth/LoginBar';

type Tab = 'devices' | 'events' | 'activities' | 'policy' | 'reports' | 'audit' | 'employees';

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
            className={tab === 'events' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('events');
            }}
          >
            Sự kiện
          </a>
          <a
            href="#"
            className={tab === 'activities' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('activities');
            }}
          >
            Hoạt động
          </a>
          <a
            href="#"
            className={tab === 'policy' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('policy');
            }}
          >
            Chính sách
          </a>
          <a
            href="#"
            className={tab === 'reports' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('reports');
            }}
          >
            Báo cáo
          </a>
          <a
            href="#"
            className={tab === 'audit' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault();
              setTab('audit');
            }}
          >
            Kiểm toán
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
        <LoginBar />
      </header>
      <main className="content">
        {tab === 'devices' && <DevicesPage />}
        {tab === 'events' && <EventsPage />}
        {tab === 'activities' && <ActivitiesPage />}
        {tab === 'policy' && <PolicyPage />}
        {tab === 'reports' && <ReportsPage />}
        {tab === 'audit' && <AuditPage />}
        {tab === 'employees' && <EmployeesPage />}
      </main>
    </div>
  );
}
