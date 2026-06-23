import { Router, type IRouter } from "express";
import {
  authLimiter,
  registerLimiter,
  tradeLimiter,
  withdrawLimiter,
  marketDataLimiter,
} from "../middlewares/rate-limit.middleware";
import healthRouter from "./health";
import authRouter from "./auth";
import { themePublicRouter, themeAdminRouter } from "./theme";
import userRouter from "./user";
import marketRouter from "./market";
import orderRouter from "./order";
import orderbookRouter from "./orderbook";
import tradeRouter from "./trade";
import walletRouter from "./wallet";
import adminRouter from "./admin";
import adminMarketRouter from "./admin-market";
import adminWalletsRouter from "./admin-wallets";
import adminCmsRouter from "./admin-cms";
import adminMonitoringRouter from "./admin-monitoring";
import adminEngineRouter from "./admin-engine";
import adminFeatureFlagsRouter from "./admin-feature-flags";
import adminSettingsHistoryRouter from "./admin-settings-history";
import adminFinanceRouter from "./admin-finance";
import adminTreasuryRouter from "./admin-treasury";
import adminDepositsRouter from "./admin-deposits";
import adminWithdrawalsRouter from "./admin-withdrawals";
import adminVipRouter from "./admin-vip";
import adminNotificationsRouter from "./admin-notifications";
import adminRiskRouter from "./admin-risk";
import adminSurveillanceRouter from "./admin-surveillance";
import adminComplianceRouter from "./admin-compliance";
import adminHealthRouter from "./admin-health";
import adminSystemRouter from "./admin-system";
import kycRouter from "./kyc";
import wsRouter from "./ws";
// Blockchain
import networksRouter from "./networks";
import coinsBlockchainRouter from "./coins-blockchain";
import depositBlockchainRouter from "./deposit-blockchain";
import withdrawBlockchainRouter from "./withdraw-blockchain";
import addressBookRouter from "./address-book";
import listingRouter from "./listing";
import adminBlockchainRouter from "./admin-blockchain";
import adminNodesRouter from "./admin-nodes";
import adminCoinsBlockchainRouter from "./admin-coins-blockchain";
import adminAdvancedRouter from "./admin-advanced";
// Advanced Trading
import futuresRouter from "./futures";
import marginRouter from "./margin";
import earnRouter from "./earn";
import stakingRouter from "./staking";
import copyTradingRouter from "./copy-trading";
import aiTradingRouter from "./ai-trading";
import launchpadRouter from "./launchpad";
import p2pRouter from "./p2p";
import otcRouter from "./otc";
import vipRouter from "./vip";
import institutionRouter from "./institution";
import alertsRouter from "./alerts";
import portfolioRouter from "./portfolio";
import leaderboardRouter from "./leaderboard";
import insightsRouter from "./insights";
import mobileRouter from "./mobile";
import mobileDeviceRouter from "./mobile-device";
import mobileVersionRouter from "./mobile-version";
import mobileNotificationRouter from "./mobile-notification";
import adminMobileRouter from "./admin-mobile";
// Enterprise Platform
import adminCrmRouter from "./admin-crm";
import adminBiRouter from "./admin-bi";
import adminCampaignsRouter from "./admin-campaigns";
import adminMarketingRouter from "./admin-marketing";
import adminLoyaltyRouter from "./admin-loyalty";
import adminReferralEngineRouter from "./admin-referral-engine";
import adminSupportTicketsRouter from "./admin-support-tickets";
import adminPromotionsRouter from "./admin-promotions";
import adminInfrastructureRouter from "./admin-infrastructure";
import metricsRouter from "./metrics";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/v1/auth", authLimiter, authRouter);
router.use("/v1/auth/register", registerLimiter); // tighter register limit
router.use("/v1/user", userRouter);
router.use("/v1/market", marketDataLimiter, marketRouter);
router.use("/v1/order", tradeLimiter, orderRouter);
router.use("/v1/orderbook", marketDataLimiter, orderbookRouter);
router.use("/v1/trade", tradeRouter);
router.use("/v1/wallet", walletRouter);
router.use("/v1/admin", adminRouter);
router.use("/v1/admin/market", adminMarketRouter);
router.use("/v1/admin/wallets", adminWalletsRouter);
router.use("/v1/admin/cms", adminCmsRouter);
router.use("/v1/admin/monitoring", adminMonitoringRouter);
router.use("/v1/admin/engine", adminEngineRouter);
router.use("/v1/admin/feature-flags", adminFeatureFlagsRouter);
router.use("/v1/admin/settings-history", adminSettingsHistoryRouter);
router.use("/v1/admin/finance", adminFinanceRouter);
router.use("/v1/admin/treasury", adminTreasuryRouter);
router.use("/v1/admin/deposits", adminDepositsRouter);
router.use("/v1/admin/withdrawals", adminWithdrawalsRouter);
router.use("/v1/admin/vip", adminVipRouter);
router.use("/v1/admin/notifications", adminNotificationsRouter);
router.use("/v1/admin/risk", adminRiskRouter);
router.use("/v1/admin/surveillance", adminSurveillanceRouter);
router.use("/v1/admin/compliance", adminComplianceRouter);
router.use("/v1/admin/health", adminHealthRouter);
router.use("/v1/admin/system", adminSystemRouter);
router.use("/v1/kyc", kycRouter);
router.use("/v1/ws", wsRouter);
// Blockchain routes
router.use("/v1/networks", networksRouter);
router.use("/v1/coins", coinsBlockchainRouter);
router.use("/v1/deposit", depositBlockchainRouter);
router.use("/v1/withdraw", withdrawLimiter, withdrawBlockchainRouter);
router.use("/v1/address", addressBookRouter);
router.use("/v1/listing", listingRouter);
router.use("/v1/admin/blockchain", adminBlockchainRouter);
router.use("/v1/admin/node", adminNodesRouter);
router.use("/v1/admin/coin", adminCoinsBlockchainRouter);
router.use("/v1/admin/advanced", adminAdvancedRouter);
// Advanced Trading routes
router.use("/v1/futures", futuresRouter);
router.use("/v1/margin", marginRouter);
router.use("/v1/earn", earnRouter);
router.use("/v1/staking", stakingRouter);
router.use("/v1/copy", copyTradingRouter);
router.use("/v1/ai", aiTradingRouter);
router.use("/v1/launchpad", launchpadRouter);
router.use("/v1/p2p", p2pRouter);
router.use("/v1/otc", otcRouter);
router.use("/v1/vip", vipRouter);
router.use("/v1/institution", institutionRouter);
router.use("/v1/alerts", alertsRouter);
router.use("/v1/portfolio", portfolioRouter);
router.use("/v1/leaderboard", leaderboardRouter);
router.use("/v1/insights", insightsRouter);
// Mobile API
router.use("/v1/mobile", mobileRouter);
router.use("/v1/mobile/device", mobileDeviceRouter);
router.use("/v1/mobile/version", mobileVersionRouter);
router.use("/v1/mobile/notification", mobileNotificationRouter);
router.use("/v1/admin/mobile", adminMobileRouter);
// Infrastructure / DevOps
router.use("/v1/metrics", metricsRouter);
router.use("/v1/admin/infrastructure", adminInfrastructureRouter);
// Enterprise Platform routes
router.use("/v1/admin/crm", adminCrmRouter);
router.use("/v1/admin/bi", adminBiRouter);
router.use("/v1/admin/campaigns", adminCampaignsRouter);
router.use("/v1/admin/marketing", adminMarketingRouter);
router.use("/v1/admin/loyalty", adminLoyaltyRouter);
router.use("/v1/admin/referral", adminReferralEngineRouter);
router.use("/v1/admin/support-tickets", adminSupportTicketsRouter);
router.use("/v1/admin/promotions", adminPromotionsRouter);

// Theme Engine
router.use("/v1/theme", themePublicRouter);
router.use("/v1/admin/theme", themeAdminRouter);

export default router;
