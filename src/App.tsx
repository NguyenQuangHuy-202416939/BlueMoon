import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { UNAUTHORIZED_EVENT } from './api/axiosClient';
import { DashboardLayout, type NavSection } from './components/DashboardLayout';
import { LoginPage } from './components/LoginPage';
import { ProfileSection } from './components/ProfileSection';
import { CreateAccountModal, TempPasswordModal } from './components/modals/AccountModals';
import { useToast } from './components/ui/ToastProvider';
import { authService, meService } from './services';
import type { LoginResponse, MeResponse } from './types/account';

const OverviewSection = lazy(() =>
  import('./components/OverviewSection').then((m) => ({ default: m.OverviewSection })),
);
const AccountsSection = lazy(() =>
  import('./components/AccountsSection').then((m) => ({ default: m.AccountsSection })),
);
const ResidentAccountsSection = lazy(() =>
  import('./components/ResidentAccountsSection').then((m) => ({
    default: m.ResidentAccountsSection,
  })),
);
const ApartmentsSection = lazy(() =>
  import('./components/ApartmentsSection').then((m) => ({ default: m.ApartmentsSection })),
);
const ResidentsSection = lazy(() =>
  import('./components/ResidentsSection').then((m) => ({ default: m.ResidentsSection })),
);
const TemporaryResidencesSection = lazy(() =>
  import('./components/TemporaryResidencesSection').then((m) => ({
    default: m.TemporaryResidencesSection,
  })),
);
const VehiclesSection = lazy(() =>
  import('./components/VehiclesSection').then((m) => ({ default: m.VehiclesSection })),
);
const FeesSection = lazy(() =>
  import('./components/FeesSection').then((m) => ({ default: m.FeesSection })),
);
const PaymentsSection = lazy(() =>
  import('./components/PaymentsSection').then((m) => ({ default: m.PaymentsSection })),
);
const StatisticsSection = lazy(() =>
  import('./components/StatisticsSection').then((m) => ({ default: m.StatisticsSection })),
);
const ResidentPortalSection = lazy(() =>
  import('./components/ResidentPortalSection').then((m) => ({
    default: m.ResidentPortalSection,
  })),
);

function SectionFallback() {
  return (
    <div className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] p-10 text-center text-sm text-[#57534E]">
      Đang tải giao diện...
    </div>
  );
}

export function App() {
  const toast = useToast();
  const [user, setUser] = useState<MeResponse | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const userRef = useRef<MeResponse | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [accountsRefreshKey, setAccountsRefreshKey] = useState(0);
  const [createdTempPassword, setCreatedTempPassword] = useState<{
    title: string;
    username: string;
    password: string;
  } | null>(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const fetchMe = useCallback(async () => {
    const profile = await meService.getMe();
    setUser(profile);
    return profile;
  }, []);

  const handleLogout = useCallback(() => {
    authService.logout();
    setUser(null);
    setActiveSection('overview');
    setCreateModalOpen(false);
    setCreatedTempPassword(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      if (userRef.current) {
        handleLogout();
        toast.error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
      }
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [handleLogout, toast]);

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
        } else if (profile.vaiTro === 'CU_DAN') {
          setActiveSection('portal-overview');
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
      if (profile.batBuocDoiMatKhau || loginRes.batBuocDoiMatKhau) {
        setActiveSection('profile');
      } else if (profile.vaiTro === 'CU_DAN') {
        setActiveSection('portal-overview');
      } else {
        setActiveSection('overview');
      }
    } catch {
      authService.logout();
      setUser(null);
    }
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

  const isResidentPortal = user.vaiTro === 'CU_DAN';
  const canViewResidentModules =
    user.vaiTro === 'QUAN_LY_DAN_CU' || user.vaiTro === 'TRUONG_BQT';
  const canEditResidentModules = user.vaiTro === 'QUAN_LY_DAN_CU';
  const canViewResidentAccounts =
    user.vaiTro === 'ADMIN' || user.vaiTro === 'QUAN_LY_DAN_CU' || user.vaiTro === 'TRUONG_BQT';
  const canEditResidentAccounts =
    user.vaiTro === 'ADMIN' || user.vaiTro === 'QUAN_LY_DAN_CU';
  const canViewFeeModules = user.vaiTro === 'KE_TOAN' || user.vaiTro === 'TRUONG_BQT';
  const canEditFeeModules = user.vaiTro === 'KE_TOAN';

  const isPortalNav =
    activeSection === 'portal-overview' ||
    activeSection === 'portal-household' ||
    activeSection === 'portal-bills' ||
    activeSection === 'portal-payments';

  const effectiveSection: NavSection = user.batBuocDoiMatKhau
    ? 'profile'
    : isResidentPortal
      ? isPortalNav || activeSection === 'profile'
        ? activeSection
        : 'portal-overview'
      : isPortalNav ||
          (activeSection === 'accounts' && user.vaiTro !== 'ADMIN') ||
          (activeSection === 'resident-accounts' && !canViewResidentAccounts) ||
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
        onSelectSection={(next) => {
          if (user.batBuocDoiMatKhau && next !== 'profile') {
            setActiveSection('profile');
            return;
          }
          setActiveSection(next);
        }}
        onOpenCreateAccount={() => setCreateModalOpen(true)}
        onLogout={handleLogout}
      >
        <Suspense fallback={<SectionFallback />}>
          {effectiveSection === 'overview' && !isResidentPortal && (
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
          {effectiveSection === 'resident-accounts' && canViewResidentAccounts && (
            <ResidentAccountsSection canEdit={canEditResidentAccounts} />
          )}
          {isResidentPortal &&
            (effectiveSection === 'portal-overview' ||
              effectiveSection === 'portal-household' ||
              effectiveSection === 'portal-bills' ||
              effectiveSection === 'portal-payments') && (
              <ResidentPortalSection section={effectiveSection} onNavigate={setActiveSection} />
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
                const updated = await fetchMe();
                if (!updated.batBuocDoiMatKhau) {
                  setActiveSection(updated.vaiTro === 'CU_DAN' ? 'portal-overview' : 'overview');
                }
              }}
            />
          )}
        </Suspense>
      </DashboardLayout>

      {createModalOpen && user.vaiTro === 'ADMIN' && !user.batBuocDoiMatKhau && (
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
