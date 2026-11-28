import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useEmployees } from './useEmployees';

export function EmployeesPage() {
  const { items, loading, error, create, remove } = useEmployees();
  const [form, setForm] = useState({ code: '', fullName: '', department: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await create({ ...form, department: form.department || null });
      setForm({ code: '', fullName: '', department: '' });
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card title="Thêm nhân viên">
        <form className="form-row" onSubmit={onSubmit}>
          <input
            placeholder="Mã NV"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
          />
          <input
            placeholder="Họ tên"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <input
            placeholder="Phòng ban"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
          <Button type="submit" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Thêm'}
          </Button>
        </form>
        {formError && <p className="error">{formError}</p>}
      </Card>

      <Card title="Danh sách nhân viên">
        {loading && <p>Đang tải...</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && items.length === 0 && <p>Chưa có nhân viên nào.</p>}
        {items.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Mã NV</th>
                <th>Họ tên</th>
                <th>Phòng ban</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.code}</td>
                  <td>{emp.fullName}</td>
                  <td>{emp.department ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <Button variant="ghost" onClick={() => remove(emp.id)}>
                      Xoá
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
