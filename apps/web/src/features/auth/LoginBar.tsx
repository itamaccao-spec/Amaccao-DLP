import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { api, auth } from '../../services/api';

// Ô đăng nhập gọn trên header. Dev (REQUIRE_ADMIN=false) không bắt buộc; production thì cần.
export function LoginBar() {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [loggedIn, setLoggedIn] = useState(Boolean(auth.token()));
  const [error, setError] = useState<string | null>(null);

  const login = async () => {
    setError(null);
    try {
      const res = await api.session.login(user, pass);
      auth.set(res.token);
      setLoggedIn(true);
      setPass('');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const logout = () => {
    auth.clear();
    setLoggedIn(false);
  };

  if (loggedIn) {
    return (
      <Button variant="ghost" onClick={logout}>
        Đăng xuất
      </Button>
    );
  }

  return (
    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
      <input placeholder="Tài khoản" value={user} onChange={(e) => setUser(e.target.value)} />
      <input
        type="password"
        placeholder="Mật khẩu"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && login()}
      />
      <Button onClick={login}>Đăng nhập</Button>
      {error && <span className="error">{error}</span>}
    </span>
  );
}
