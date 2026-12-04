import { useCallback, useEffect, useState } from 'react';
import { AccountsSection } from './components/AccountsSection';
import { DashboardLayout } from './components/DashboardLayout';
import { LoginPage } from './components/LoginPage';
import { OverviewSection } from './components/OverviewSection';
import { ProfileSection } from './components/ProfileSection';
import type { NavSection } from './components/Sidebar';
import { authService, meService } from './services';
import type { LoginResponse, MeResponse } from './types/account';

export function App() {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');

  const fetchMe = useCallback(async () => {
    const profile = await meService.getMe();
    setUser(profile);
    return profile;
  }, []);

  useEffect(() => {
    const token = authService.getToken();
    if (!token) {
      setCheckingSession(false);
      return;
    }

    fetchMe()
      .then((profile) => {
        if (profile.batBuocDoiMatKhau) {
          setActiveSection('profile');
        }
      })
      .catch(() => {
        authService.logout();
        setUser(null);
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, [fetchMe]);

  async function handleLoginSuccess(loginRes: LoginResponse) {
    try {
      const profile = await fetchMe();
      setActiveSection(profile.batBuocDoiMatKhau || loginRes.batBuocDoiMatKhau ? 'profile' : 'overview');
    } catch {
      authService.logout();
      setUser(null);
    }
  }

  function handleLogout() {
    authService.logout();
    setUser(null);
    setActiveSection('overview');
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-600">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLoginSuccess={(res) => void handleLoginSuccess(res)} />;
  }

  const effectiveSection: NavSection =
    activeSection === 'accounts' && user.vaiTro !== 'ADMIN' ? 'overview' : activeSection;

  return (
    <DashboardLayout
      user={user}
      activeSection={effectiveSection}
      onSelectSection={setActiveSection}
      onLogout={handleLogout}
    >
      {effectiveSection === 'overview' && (
        <OverviewSection user={user} onNavigate={setActiveSection} />
      )}
      {effectiveSection === 'accounts' && user.vaiTro === 'ADMIN' && (
        <AccountsSection currentUsername={user.tenDangNhap} />
      )}
      {effectiveSection === 'profile' && (
        <ProfileSection
          user={user}
          onPasswordChanged={async () => {
            await fetchMe();
          }}
        />
      )}
    </DashboardLayout>
  );
}

export default App;
