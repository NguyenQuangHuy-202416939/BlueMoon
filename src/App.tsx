import { useCallback, useEffect, useState } from 'react';
import { AccountsSection } from './components/AccountsSection';
import { FeesSection } from './components/FeesSection';
import { PaymentsSection } from './components/PaymentsSection';
import { StatisticsSection } from './components/StatisticsSection';
import { ApartmentsSection } from './components/ApartmentsSection';
import { DashboardLayout, type NavSection } from './components/DashboardLayout';
import { LoginPage } from './components/LoginPage';
import { OverviewSection } from './components/OverviewSection';
import { ProfileSection } from './components/ProfileSection';
import { ResidentsSection } from './components/ResidentsSection';
import { TemporaryResidencesSection } from './components/TemporaryResidencesSection';
import { VehiclesSection } from './components/VehiclesSection';
import { CreateAccountModal, TempPasswordModal } from './components/modals/AccountModals';
import { authService, meService } from './services';
import type { LoginResponse, MeResponse } from './types/account';

export function App() {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [accountsRefreshKey, setAccountsRefreshKey] = useState(0);
  const [createdTempPassword, setCreatedTempPassword] = useState<{
    title: string;
    username: string;
    password: string;
  } | null>(null);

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
      setActiveSection(
        profile.batBuocDoiMatKhau || loginRes.batBuocDoiMatKhau ? 'profile' : 'overview',
      );
    } catch {
      authService.logout();
      setUser(null);
    }
  }

  function handleLogout() {
    authService.logout();
    setUser(null);
    setActiveSection('overview');
    setCreateModalOpen(false);
    setCreatedTempPassword(null);
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-architectural flex items-center justify-center text-sm text-[#57534E]">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLoginSuccess={(res) => void handleLoginSuccess(res)} />;
  }

  const canViewResidentModules =
    user.vaiTro === 'QUAN_LY_DAN_CU' || user.vaiTro === 'TRUONG_BQT';
  const canEditResidentModules = user.vaiTro === 'QUAN_LY_DAN_CU';
  const canViewFeeModules = user.vaiTro === 'KE_TOAN' || user.vaiTro === 'TRUONG_BQT';
  const canEditFeeModules = user.vaiTro === 'KE_TOAN';

  const effectiveSection: NavSection =
    (activeSection === 'accounts' && user.vaiTro !== 'ADMIN') ||
    ((activeSection === 'apartments' ||
      activeSection === 'residents' ||
      activeSection === 'temporary-residences' ||
      activeSection === 'vehicles') &&
      !canViewResidentModules) ||
    ((activeSection === 'fees' ||
      activeSection === 'payments' ||
      activeSection === 'statistics') &&
      !canViewFeeModules)
      ? 'overview'
      : activeSection;

  return (
    <>
      <DashboardLayout
        user={user}
        activeSection={effectiveSection}
        onSelectSection={setActiveSection}
        onOpenCreateAccount={() => setCreateModalOpen(true)}
        onLogout={handleLogout}
      >
        {effectiveSection === 'overview' && (
          <OverviewSection
            user={user}
            onNavigate={setActiveSection}
            refreshKey={accountsRefreshKey}
            onAccountMutated={() => setAccountsRefreshKey((k) => k + 1)}
          />
        )}
        {effectiveSection === 'accounts' && user.vaiTro === 'ADMIN' && (
          <AccountsSection currentUsername={user.tenDangNhap} refreshKey={accountsRefreshKey} />
        )}
        {effectiveSection === 'apartments' && canViewResidentModules && (
          <ApartmentsSection canEdit={canEditResidentModules} />
        )}
        {effectiveSection === 'residents' && canViewResidentModules && (
          <ResidentsSection canEdit={canEditResidentModules} />
        )}
        {effectiveSection === 'temporary-residences' && canViewResidentModules && (
          <TemporaryResidencesSection canEdit={canEditResidentModules} />
        )}
        {effectiveSection === 'vehicles' && canViewResidentModules && (
          <VehiclesSection canEdit={canEditResidentModules} />
        )}
        {effectiveSection === 'fees' && canViewFeeModules && (
          <FeesSection canEdit={canEditFeeModules} />
        )}
        {effectiveSection === 'payments' && canViewFeeModules && (
          <PaymentsSection canEdit={canEditFeeModules} />
        )}
        {effectiveSection === 'statistics' && canViewFeeModules && (
          <StatisticsSection canEdit={canEditFeeModules} />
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

      {createModalOpen && user.vaiTro === 'ADMIN' && (
        <CreateAccountModal
          onClose={() => setCreateModalOpen(false)}
          onCreated={(created) => {
            setCreateModalOpen(false);
            setAccountsRefreshKey((k) => k + 1);
            setCreatedTempPassword({
              title: `Đã tạo tài khoản ${created.account.hoTen} (${created.account.maTV})`,
              username: created.account.tenDangNhap,
              password: created.matKhauTamThoi,
            });
          }}
        />
      )}

      {createdTempPassword && (
        <TempPasswordModal
          title={createdTempPassword.title}
          username={createdTempPassword.username}
          password={createdTempPassword.password}
          onClose={() => setCreatedTempPassword(null)}
        />
      )}
    </>
  );
}

export default App;
