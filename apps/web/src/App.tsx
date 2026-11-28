import { useState, type ReactNode } from 'react';
import { EmployeesPage } from './features/employees/EmployeesPage';
import { DevicesPage } from './features/devices/DevicesPage';
import { EventsPage } from './features/events/EventsPage';
import { ActivitiesPage } from './features/activities/ActivitiesPage';
import { PolicyPage } from './features/policy/PolicyPage';
import { AuditPage } from './features/audit/AuditPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { LoginBar } from './features/auth/LoginBar';

type Tab = 'devices' | 'events' | 'activities' | 'policy' | 'reports' | 'audit' | 'employees';

// Icon nhỏ (stroke theo currentColor)
const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

const NAV: { id: Tab; label: string; sub: string; icon: ReactNode }[] = [
  {
    id: 'devices',
    label: 'Máy tính',
    sub: 'Quản lý máy trạm, xem màn hình, điều khiển từ xa',
    icon: icon(<><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></>),
  },
  {
    id: 'events',
    label: 'Sự kiện',
    sub: 'Vi phạm chính sách đã chặn/ghi nhận',
    icon: icon(<><path d="M12 9v4M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></>),
  },
  {
    id: 'activities',
    label: 'Hoạt động',
    sub: 'Nhật ký thụ động: file, web, app, gõ phím...',
    icon: icon(<><path d="M3 12h4l3 8 4-16 3 8h4" /></>),
  },
  {
    id: 'policy',
    label: 'Chính sách',
    sub: 'Công tắc khẩn cấp, cờ giám sát, mã hoá, từ khoá',
    icon: icon(<><path d="M12 2 4 5v6c0 5 3.4 8.5 8 11 4.6-2.5 8-6 8-11V5l-8-3Z" /></>),
  },
  {
    id: 'reports',
    label: 'Báo cáo',
    sub: 'Thống kê theo tháng, biểu đồ, dọn dữ liệu',
    icon: icon(<><path d="M3 3v18h18" /><rect x="7" y="10" width="3" height="7" /><rect x="13" y="6" width="3" height="11" /></>),
  },
  {
    id: 'audit',
    label: 'Kiểm toán',
    sub: 'Nhật ký thao tác quản trị',
    icon: icon(<><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>),
  },
  {
    id: 'employees',
    label: 'Nhân viên',
    sub: 'Danh bạ nhân viên',
    icon: icon(<><circle cx="9" cy="7" r="4" /><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9" /></>),
  },
];

export function App() {
  const [tab, setTab] = useState<Tab>('devices');
  const current = NAV.find((n) => n.id === tab)!;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2 4 5v6c0 5 3.4 8.5 8 11 4.6-2.5 8-6 8-11V5l-8-3Z" />
            </svg>
          </div>
          <div>
            <div className="brand-name">AMACCAO DLP</div>
            <div className="brand-sub">Data Loss Prevention</div>
          </div>
        </div>
        <div className="nav-section">Giám sát</div>
        <nav className="nav">
          {NAV.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${tab === n.id ? 'active' : ''}`}
              onClick={() => setTab(n.id)}
            >
              {n.icon}
              {n.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">© AMACCAO · bản nội bộ</div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div>
            <h1>{current.label}</h1>
            <p className="page-sub">{current.sub}</p>
          </div>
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
    </div>
  );
}
