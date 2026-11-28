import { EmployeesPage } from './features/employees/EmployeesPage';

export function App() {
  return (
    <div className="layout">
      <header className="topbar">
        <strong>AMACCAO</strong>
        <nav>
          {/* Thêm menu cho trang mới ở đây */}
          <a href="#" className="active">
            Nhân viên
          </a>
        </nav>
      </header>
      <main className="content">
        <EmployeesPage />
      </main>
    </div>
  );
}
