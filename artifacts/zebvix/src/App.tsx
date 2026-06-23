import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from 'next-themes';
import { ZebvixThemeProvider } from '@/components/providers/ThemeProvider';
import { ProtectedRoute } from '@/components/ProtectedRoute';

import LandingPage from '@/pages/landing';
import MarketsPage from '@/pages/markets';
import TradePage from '@/pages/trade';
import LoginPage from '@/pages/auth/login';
import RegisterPage from '@/pages/auth/register';
import ForgotPasswordPage from '@/pages/auth/forgot-password';
import ResetPasswordPage from '@/pages/auth/reset-password';
import VerifyEmailPage from '@/pages/auth/verify-email';
import DashboardPage from '@/pages/dashboard';
import WalletPage from '@/pages/wallet';
import PortfolioPage from '@/pages/portfolio';
import OrdersPage from '@/pages/orders';
import ProfilePage from '@/pages/profile';
import SecurityPage from '@/pages/security';
import ApiKeysPage from '@/pages/api-keys';
import NotificationsPage from '@/pages/notifications';
import ReferralPage from '@/pages/referral';
import DepositPage from '@/pages/deposit';
import WithdrawPage from '@/pages/withdraw';
import AddressBookPage from '@/pages/address-book';
import ListingPage from '@/pages/listing';

// Advanced Trading
import FuturesPage from '@/pages/futures';
import MarginPage from '@/pages/margin';
import EarnPage from '@/pages/earn';
import StakingPage from '@/pages/staking';
import CopyTradingPage from '@/pages/copy-trading';
import AiTradingPage from '@/pages/ai-trading';
import LaunchpadPage from '@/pages/launchpad';
import P2PPage from '@/pages/p2p';
import OtcPage from '@/pages/otc';
import VipPage from '@/pages/vip';
import InstitutionPage from '@/pages/institution';
import AlertsPage from '@/pages/alerts';
import LeaderboardPage from '@/pages/leaderboard';
import InsightsPage from '@/pages/insights';

// Admin pages
import AdminDashboard from '@/pages/admin/dashboard';
import AdminUsers from '@/pages/admin/users';
import AdminUserDetail from '@/pages/admin/user-detail';
import AdminOrders from '@/pages/admin/orders';
import AdminTrades from '@/pages/admin/trades';
import AdminMarkets from '@/pages/admin/markets';
import AdminAnalytics from '@/pages/admin/analytics';
import AdminSettings from '@/pages/admin/settings';
import AdminAuditLogs from '@/pages/admin/audit-logs';
import AdminEnginePage from '@/pages/admin/engine';
import AdminFeatureFlagsPage from '@/pages/admin/feature-flags';
import AdminSettingsHistoryPage from '@/pages/admin/settings-history';
import AdminFinancePage from '@/pages/admin/finance';
import AdminTreasuryPage from '@/pages/admin/treasury';
import AdminDepositsPage from '@/pages/admin/deposits';
import AdminWithdrawalsPage from '@/pages/admin/withdrawals';
import AdminVipPage from '@/pages/admin/vip';
import AdminNotificationsPage from '@/pages/admin/notifications';
import AdminRiskPage from '@/pages/admin/risk';
import AdminSurveillancePage from '@/pages/admin/surveillance';
import AdminCompliancePage from '@/pages/admin/compliance';
import AdminHealthPage from '@/pages/admin/health';
import AdminSystemPage from '@/pages/admin/system';
import AdminRoles from '@/pages/admin/roles';
import AdminKYC from '@/pages/admin/kyc';
import AdminCoins from '@/pages/admin/coins';
import AdminFees from '@/pages/admin/fees';
import AdminReferrals from '@/pages/admin/referrals';
import AdminWallets from '@/pages/admin/wallets';
import AdminSupport from '@/pages/admin/support';
import AdminReports from '@/pages/admin/reports';
import AdminMedia from '@/pages/admin/media';
import AdminSecurityCenter from '@/pages/admin/security-center';
import AdminDeveloper from '@/pages/admin/developer';
import AdminBackups from '@/pages/admin/backups';
import AdminInfrastructurePage from '@/pages/admin/infrastructure';
import AdminDeploymentPage from '@/pages/admin/deployment';
import AdminBackupRestorePage from '@/pages/admin/backup';
import AdminMonitoring from '@/pages/admin/monitoring';
import AdminCms from '@/pages/admin/cms';

// Admin Advanced Trading
import AdminEarnAdminPage from '@/pages/admin/earn-admin';
import AdminCopyAdminPage from '@/pages/admin/copy-admin';
import AdminAiAdminPage from '@/pages/admin/ai-admin';
import AdminLaunchpadAdminPage from '@/pages/admin/launchpad-admin';
import AdminP2pAdminPage from '@/pages/admin/p2p-admin';
import AdminOtcAdminPage from '@/pages/admin/otc-admin';
import AdminInstitutionAdminPage from '@/pages/admin/institution-admin';
import AdminTradingControlsPage from '@/pages/admin/trading-controls';

// Blockchain admin pages
import AdminBlockchainPage from '@/pages/admin/blockchain';
import AdminBlockchainNetworksPage from '@/pages/admin/blockchain-networks';
import AdminBlockchainNodesPage from '@/pages/admin/blockchain-nodes';
import AdminBlockchainDepositsPage from '@/pages/admin/blockchain-deposits';
import AdminBlockchainWithdrawalsPage from '@/pages/admin/blockchain-withdrawals';
import AdminBlockchainTreasuryPage from '@/pages/admin/blockchain-treasury';
import AdminBlockchainListingsPage from '@/pages/admin/blockchain-listings';
import AdminBlockchainGasPage from '@/pages/admin/blockchain-gas';
import AdminBlockchainLogsPage from '@/pages/admin/blockchain-logs';
import AdminMobileCenterPage from '@/pages/admin/mobile-center';
import AdminMobileDevicesPage from '@/pages/admin/mobile-devices';
import AdminMobilePushPage from '@/pages/admin/mobile-push';
import AdminMobileVersionsPage from '@/pages/admin/mobile-versions';

// Enterprise Platform
import AdminCrmPage from '@/pages/admin/crm';
import AdminBIDashboardPage from '@/pages/admin/bi-dashboard';
import AdminSupportTicketsPage from '@/pages/admin/support-tickets';
import AdminCampaignsPage from '@/pages/admin/campaigns';
import AdminMarketingPage from '@/pages/admin/marketing';
import AdminLoyaltyPage from '@/pages/admin/loyalty';
import AdminReferralEnginePage from '@/pages/admin/referral-engine';
import AdminSeoPage from '@/pages/admin/seo';
import AdminPromotionsPage from '@/pages/admin/promotions';

import SupportPage from '@/pages/support';
import SettingsPage from '@/pages/settings';
import DownloadPage from '@/pages/download';
import KycPage from '@/pages/kyc';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/markets" component={MarketsPage} />
      <Route path="/trade/:symbol" component={TradePage} />
      <Route path="/auth/login" component={LoginPage} />
      <Route path="/auth/register" component={RegisterPage} />
      <Route path="/auth/forgot-password" component={ForgotPasswordPage} />
      <Route path="/auth/reset-password" component={ResetPasswordPage} />
      <Route path="/auth/verify-email" component={VerifyEmailPage} />

      {/* Protected Routes */}
      <Route path="/dashboard">
        <ProtectedRoute><DashboardPage /></ProtectedRoute>
      </Route>
      <Route path="/wallet">
        <ProtectedRoute><WalletPage /></ProtectedRoute>
      </Route>
      <Route path="/deposit">
        <ProtectedRoute><DepositPage /></ProtectedRoute>
      </Route>
      <Route path="/withdraw">
        <ProtectedRoute><WithdrawPage /></ProtectedRoute>
      </Route>
      <Route path="/address-book">
        <ProtectedRoute><AddressBookPage /></ProtectedRoute>
      </Route>
      <Route path="/listing">
        <ProtectedRoute><ListingPage /></ProtectedRoute>
      </Route>
      <Route path="/portfolio">
        <ProtectedRoute><PortfolioPage /></ProtectedRoute>
      </Route>
      <Route path="/orders">
        <ProtectedRoute><OrdersPage /></ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute><ProfilePage /></ProtectedRoute>
      </Route>
      <Route path="/security">
        <ProtectedRoute><SecurityPage /></ProtectedRoute>
      </Route>
      <Route path="/api-keys">
        <ProtectedRoute><ApiKeysPage /></ProtectedRoute>
      </Route>
      <Route path="/notifications">
        <ProtectedRoute><NotificationsPage /></ProtectedRoute>
      </Route>
      <Route path="/referral">
        <ProtectedRoute><ReferralPage /></ProtectedRoute>
      </Route>
      <Route path="/support">
        <ProtectedRoute><SupportPage /></ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute><SettingsPage /></ProtectedRoute>
      </Route>
      <Route path="/kyc">
        <ProtectedRoute><KycPage /></ProtectedRoute>
      </Route>

      {/* Advanced Trading Routes */}
      <Route path="/futures/:symbol">
        <ProtectedRoute><FuturesPage /></ProtectedRoute>
      </Route>
      <Route path="/futures">
        <ProtectedRoute><FuturesPage /></ProtectedRoute>
      </Route>
      <Route path="/margin">
        <ProtectedRoute><MarginPage /></ProtectedRoute>
      </Route>
      <Route path="/earn">
        <ProtectedRoute><EarnPage /></ProtectedRoute>
      </Route>
      <Route path="/staking">
        <ProtectedRoute><StakingPage /></ProtectedRoute>
      </Route>
      <Route path="/copy-trading">
        <ProtectedRoute><CopyTradingPage /></ProtectedRoute>
      </Route>
      <Route path="/ai-trading">
        <ProtectedRoute><AiTradingPage /></ProtectedRoute>
      </Route>
      <Route path="/launchpad">
        <ProtectedRoute><LaunchpadPage /></ProtectedRoute>
      </Route>
      <Route path="/p2p">
        <ProtectedRoute><P2PPage /></ProtectedRoute>
      </Route>
      <Route path="/otc">
        <ProtectedRoute><OtcPage /></ProtectedRoute>
      </Route>
      <Route path="/vip">
        <ProtectedRoute><VipPage /></ProtectedRoute>
      </Route>
      <Route path="/institution">
        <ProtectedRoute><InstitutionPage /></ProtectedRoute>
      </Route>
      <Route path="/alerts">
        <ProtectedRoute><AlertsPage /></ProtectedRoute>
      </Route>
      <Route path="/leaderboard" component={LeaderboardPage} />
      <Route path="/insights" component={InsightsPage} />

      {/* Public pages */}
      <Route path="/download" component={DownloadPage} />

      {/* Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>
      </Route>
      <Route path="/admin/users/:id">
        <ProtectedRoute adminOnly><AdminUserDetail /></ProtectedRoute>
      </Route>
      <Route path="/admin/roles">
        <ProtectedRoute adminOnly><AdminRoles /></ProtectedRoute>
      </Route>
      <Route path="/admin/kyc">
        <ProtectedRoute adminOnly><AdminKYC /></ProtectedRoute>
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute adminOnly><AdminOrders /></ProtectedRoute>
      </Route>
      <Route path="/admin/trades">
        <ProtectedRoute adminOnly><AdminTrades /></ProtectedRoute>
      </Route>
      <Route path="/admin/markets">
        <ProtectedRoute adminOnly><AdminMarkets /></ProtectedRoute>
      </Route>
      <Route path="/admin/coins">
        <ProtectedRoute adminOnly><AdminCoins /></ProtectedRoute>
      </Route>
      <Route path="/admin/analytics">
        <ProtectedRoute adminOnly><AdminAnalytics /></ProtectedRoute>
      </Route>
      <Route path="/admin/reports">
        <ProtectedRoute adminOnly><AdminReports /></ProtectedRoute>
      </Route>
      <Route path="/admin/finance">
        <ProtectedRoute adminOnly><AdminFinancePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/treasury">
        <ProtectedRoute adminOnly><AdminTreasuryPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/wallets">
        <ProtectedRoute adminOnly><AdminWallets /></ProtectedRoute>
      </Route>
      <Route path="/admin/deposits">
        <ProtectedRoute adminOnly><AdminDepositsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/withdrawals">
        <ProtectedRoute adminOnly><AdminWithdrawalsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/fees">
        <ProtectedRoute adminOnly><AdminFees /></ProtectedRoute>
      </Route>
      <Route path="/admin/vip">
        <ProtectedRoute adminOnly><AdminVipPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/referrals">
        <ProtectedRoute adminOnly><AdminReferrals /></ProtectedRoute>
      </Route>
      <Route path="/admin/settings">
        <ProtectedRoute adminOnly><AdminSettings /></ProtectedRoute>
      </Route>
      <Route path="/admin/audit-logs">
        <ProtectedRoute adminOnly><AdminAuditLogs /></ProtectedRoute>
      </Route>
      <Route path="/admin/engine">
        <ProtectedRoute adminOnly><AdminEnginePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/feature-flags">
        <ProtectedRoute adminOnly><AdminFeatureFlagsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/settings-history">
        <ProtectedRoute adminOnly><AdminSettingsHistoryPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/notifications">
        <ProtectedRoute adminOnly><AdminNotificationsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/risk">
        <ProtectedRoute adminOnly><AdminRiskPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/surveillance">
        <ProtectedRoute adminOnly><AdminSurveillancePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/compliance">
        <ProtectedRoute adminOnly><AdminCompliancePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/health">
        <ProtectedRoute adminOnly><AdminHealthPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/system">
        <ProtectedRoute adminOnly><AdminSystemPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/monitoring">
        <ProtectedRoute adminOnly><AdminMonitoring /></ProtectedRoute>
      </Route>
      <Route path="/admin/cms">
        <ProtectedRoute adminOnly><AdminCms /></ProtectedRoute>
      </Route>
      <Route path="/admin/support">
        <ProtectedRoute adminOnly><AdminSupport /></ProtectedRoute>
      </Route>
      <Route path="/admin/media">
        <ProtectedRoute adminOnly><AdminMedia /></ProtectedRoute>
      </Route>
      <Route path="/admin/security-center">
        <ProtectedRoute adminOnly><AdminSecurityCenter /></ProtectedRoute>
      </Route>
      <Route path="/admin/developer">
        <ProtectedRoute adminOnly><AdminDeveloper /></ProtectedRoute>
      </Route>
      <Route path="/admin/backups">
        <ProtectedRoute adminOnly><AdminBackups /></ProtectedRoute>
      </Route>

      {/* DevOps & Infrastructure Routes */}
      <Route path="/admin/infrastructure">
        <ProtectedRoute adminOnly><AdminInfrastructurePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/deployments">
        <ProtectedRoute adminOnly><AdminDeploymentPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/backup-restore">
        <ProtectedRoute adminOnly><AdminBackupRestorePage /></ProtectedRoute>
      </Route>

      {/* Admin Advanced Trading Routes */}
      <Route path="/admin/earn">
        <ProtectedRoute adminOnly><AdminEarnAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/copy-trading">
        <ProtectedRoute adminOnly><AdminCopyAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/ai-trading">
        <ProtectedRoute adminOnly><AdminAiAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/launchpad">
        <ProtectedRoute adminOnly><AdminLaunchpadAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/p2p">
        <ProtectedRoute adminOnly><AdminP2pAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/otc">
        <ProtectedRoute adminOnly><AdminOtcAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/institution">
        <ProtectedRoute adminOnly><AdminInstitutionAdminPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/trading-controls">
        <ProtectedRoute adminOnly><AdminTradingControlsPage /></ProtectedRoute>
      </Route>

      {/* Admin Blockchain Routes */}
      <Route path="/admin/blockchain">
        <ProtectedRoute adminOnly><AdminBlockchainPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/networks">
        <ProtectedRoute adminOnly><AdminBlockchainNetworksPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/nodes">
        <ProtectedRoute adminOnly><AdminBlockchainNodesPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/deposits">
        <ProtectedRoute adminOnly><AdminBlockchainDepositsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/withdrawals">
        <ProtectedRoute adminOnly><AdminBlockchainWithdrawalsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/treasury">
        <ProtectedRoute adminOnly><AdminBlockchainTreasuryPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/listings">
        <ProtectedRoute adminOnly><AdminBlockchainListingsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/gas">
        <ProtectedRoute adminOnly><AdminBlockchainGasPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/blockchain/logs">
        <ProtectedRoute adminOnly><AdminBlockchainLogsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/mobile-center">
        <ProtectedRoute adminOnly><AdminMobileCenterPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/mobile-devices">
        <ProtectedRoute adminOnly><AdminMobileDevicesPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/mobile-push">
        <ProtectedRoute adminOnly><AdminMobilePushPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/mobile-versions">
        <ProtectedRoute adminOnly><AdminMobileVersionsPage /></ProtectedRoute>
      </Route>

      {/* Enterprise Platform Routes */}
      <Route path="/admin/crm">
        <ProtectedRoute adminOnly><AdminCrmPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/bi-dashboard">
        <ProtectedRoute adminOnly><AdminBIDashboardPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/support-tickets">
        <ProtectedRoute adminOnly><AdminSupportTicketsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/campaigns">
        <ProtectedRoute adminOnly><AdminCampaignsPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/marketing">
        <ProtectedRoute adminOnly><AdminMarketingPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/loyalty">
        <ProtectedRoute adminOnly><AdminLoyaltyPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/referral-engine">
        <ProtectedRoute adminOnly><AdminReferralEnginePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/seo">
        <ProtectedRoute adminOnly><AdminSeoPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/promotions">
        <ProtectedRoute adminOnly><AdminPromotionsPage /></ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
