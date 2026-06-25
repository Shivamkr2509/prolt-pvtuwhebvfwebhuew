import React from "react";
import { Toaster } from "@/components/ui/toaster";
import Footer from "@/components/Footer";
import TermsOfService from "./pages/TermsOfService";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ThemeProvider } from "@/components/ThemeProvider";
import { UserProvider } from "@/contexts/UserContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { BiddingEngineProvider } from "@/contexts/BiddingEngineContext";
import { SalesNotificationProvider } from "@/contexts/SalesNotificationContext";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ConsumerHome from "./pages/ConsumerHome";
import ConsumerOnboarding from "./pages/ConsumerOnboarding";
import ConsumerProfile from "./pages/ConsumerProfile";
import EditPersonalDetails from "./pages/EditPersonalDetails";
import EditBusinessDetails from "./pages/EditBusinessDetails";
import Calculator from "./pages/Calculator";
import MonthlyInsights from "./pages/MonthlyInsights";
import InsightsExplorer from "./pages/InsightsExplorer";
import OAMonthlyInsights from "./pages/OAMonthlyInsights";
import Onboarding from "./pages/Onboarding";
import Logs from "./pages/Logs";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Help from "./pages/Help";
import Settings from "./pages/Settings";
import SavingsAssistant from "./pages/SavingsAssistant";
import TraderCalculator from "./pages/TraderCalculator";
import TraderDashboard from "./pages/TraderDashboard";
import TraderOnboarding from "./pages/TraderOnboarding";
import TraderProfitDashboard from "./pages/TraderProfitDashboard";
import MarketIntelligence from "./pages/MarketIntelligence";
import NotificationHistory from "./pages/NotificationHistory";
import AnnouncementsArchive from "./pages/AnnouncementsArchive";
import ProltMeterInsights from "./pages/ProltMeterInsights";
import InstantMeterDataResult from "./pages/InstantMeterDataResult";
import MeterLatestData from "./pages/MeterLatestData";
import BillsDocuments from "./pages/BillsDocuments";
import DocumentRepository from "./pages/DocumentRepository";
import NewsNotifications from "./pages/NewsNotifications";
import Circulars from "./pages/Circulars";
import RegulationProcedure from "./pages/RegulationProcedure";
import BusinessRules from "./pages/BusinessRules";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import EnergyRequest from "./pages/EnergyRequest";
import Statements from "./pages/Statements";
import Invoices from "./pages/Invoices";
import Reports from "./pages/Reports";
import NotFound from "./pages/NotFound";
import SalesDashboard from "./pages/SalesDashboard";
import SalesCustomerDetail from "./pages/SalesCustomerDetail";
import InitialSetup from "./pages/InitialSetup";
import RequestStatus from "./pages/RequestStatus";
import TraderCommandCenter from "./pages/TraderCommandCenter";
import CustomerApprovalDashboard from "./pages/CustomerApprovalDashboard";
import MarketPulse from "./pages/MarketPulse";
import { PageTransition } from "./components/PageTransition";
import { RouteTransitionSkeleton } from "./components/RouteTransitionSkeleton";
import EmployeeLogin from "./pages/EmployeeLogin";
import EmployeeLayout from "./components/employee/EmployeeLayout";
import OpsLayout from "./components/employee/OpsLayout";
import EmployeeProfile from "./pages/employee/EmployeeProfile";
import UnifiedAuditLog from "./pages/employee/UnifiedAuditLog";
import FinanceDashboard from "./pages/employee/finance/FinanceDashboard";
import FinanceCustomerDetail from "./pages/employee/finance/FinanceCustomerDetail";
import InvoiceRepository from "./pages/employee/finance/InvoiceRepository";
import StateConfiguration from "./pages/employee/tech/StateConfiguration";
import LandedCostEngine from "./pages/employee/tech/LandedCostEngine";
import DiscomTODMaintenance from "./pages/employee/tech/DiscomTODMaintenance";
import TechAuditLog from "./pages/employee/tech/TechAuditLog";
import DocumentRepositoryLayout from "./pages/employee/document-repository/DocumentRepositoryLayout";
import DocumentsPage from "./pages/employee/document-repository/DocumentsPage";
import ArchivePage from "./pages/employee/document-repository/ArchivePage";
import MarketNewsPage from "./pages/employee/document-repository/MarketNewsPage";
import ResourceCenter from "./pages/ResourceCenter";
// MCPMonitor removed from sales — kept in tech if needed later
import SalesOperationalDashboard from "./pages/employee/sales/SalesOperationalDashboard";
import SalesNewCustomer from "./pages/employee/sales/SalesNewCustomer";
import ManagementInsights from "./pages/employee/sales/ManagementInsights";
import TodaysTrades from "./pages/employee/sales/TodaysTrades";
import SalesLeadPool from "./pages/employee/sales/SalesLeadPool";
import SalesLeadDetail from "./pages/employee/sales/SalesLeadDetail";
import ManagerCommandCenter from "./pages/employee/sales/ManagerCommandCenter";
import NationalAnalytics from "./pages/employee/sales/NationalAnalytics";
import CRMMyTickets from "./pages/employee/sales/CRMMyTickets";
import CRMReports from "./pages/employee/sales/CRMReports";
import CRMDocumentRepository from "./pages/employee/sales/CRMDocumentRepository";
import OpsRoleDashboard from "./pages/employee/ops/OpsRoleDashboard";
import TradeMonitorHub from "./pages/employee/ops/TradeMonitorHub";
import TeamAnalytics from "./pages/employee/ops/TeamAnalytics";
import TradeExecutionHub from "./pages/employee/ops/TradeExecutionHub";
import OnboardingPipeline from "./pages/employee/ops/OnboardingPipeline";
import OpsReports from "./pages/employee/ops/OpsReports";
import OpsCRMWorklist from "./pages/employee/ops/OpsCRMWorklist";
import OpsTicketDetail from "./pages/employee/ops/OpsTicketDetail";
import FieldTaskList from "./pages/employee/ops/FieldTaskList";
import FieldTaskDetail from "./pages/employee/ops/FieldTaskDetail";
const queryClient = new QueryClient();

// Animated Routes wrapper component
function AnimatedRoutes() {
  const location = useLocation();
  const showFooter = !location.pathname.startsWith('/employee');

  return (
    <>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Landing /></PageTransition>} />
        <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
        <Route path="/home" element={<PageTransition><Index /></PageTransition>} />
        <Route path="/consumer-home" element={<PageTransition><ConsumerHome /></PageTransition>} />
        <Route path="/consumer-onboarding" element={<PageTransition><ConsumerOnboarding /></PageTransition>} />
        <Route path="/consumer-profile" element={<PageTransition><ConsumerProfile /></PageTransition>} />
        <Route path="/edit-personal" element={<PageTransition><EditPersonalDetails /></PageTransition>} />
        <Route path="/edit-business" element={<PageTransition><EditBusinessDetails /></PageTransition>} />
        <Route path="/dashboard" element={<PageTransition><Dashboard /></PageTransition>} />
        <Route path="/calculator" element={<PageTransition><Calculator /></PageTransition>} />
        <Route path="/calculator/insights/:monthISO" element={<PageTransition><MonthlyInsights /></PageTransition>} />
        <Route path="/insights" element={<PageTransition><InsightsExplorer /></PageTransition>} />
        <Route path="/insights/oa" element={<PageTransition><OAMonthlyInsights /></PageTransition>} />
        <Route path="/insights-explorer" element={<PageTransition><InsightsExplorer /></PageTransition>} />
        <Route path="/savings-assistant" element={<PageTransition><SavingsAssistant /></PageTransition>} />
        <Route path="/onboarding" element={<PageTransition><Onboarding /></PageTransition>} />
        <Route path="/logs" element={<PageTransition><Logs /></PageTransition>} />
        <Route path="/about" element={<PageTransition><About /></PageTransition>} />
        <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
        <Route path="/help" element={<PageTransition><Help /></PageTransition>} />
        <Route path="/settings" element={<PageTransition><Settings /></PageTransition>} />
        <Route path="/bills-documents" element={<PageTransition><BillsDocuments /></PageTransition>} />
        <Route path="/document-repository" element={<PageTransition><DocumentRepository /></PageTransition>} />
        <Route path="/energy-request" element={<PageTransition><EnergyRequest /></PageTransition>} />
        <Route path="/statements" element={<PageTransition><Statements /></PageTransition>} />
        <Route path="/invoices" element={<PageTransition><Invoices /></PageTransition>} />
        <Route path="/reports" element={<PageTransition><Reports /></PageTransition>} />
        <Route path="/request-status" element={<PageTransition><RequestStatus /></PageTransition>} />
        <Route path="/customer-approval" element={<PageTransition><CustomerApprovalDashboard /></PageTransition>} />
        <Route path="/prolt-meter-insights" element={<PageTransition><ProltMeterInsights /></PageTransition>} />
        <Route path="/prolt-meter-insights/instant-data/:recordId" element={<PageTransition><InstantMeterDataResult /></PageTransition>} />
        <Route path="/prolt-meter-insights/latest-data" element={<PageTransition><MeterLatestData /></PageTransition>} />
        <Route path="/notification-history" element={<PageTransition><NotificationHistory /></PageTransition>} />
        <Route path="/news-notifications" element={<PageTransition><NewsNotifications /></PageTransition>} />
        <Route path="/circulars" element={<PageTransition><Circulars /></PageTransition>} />
        <Route path="/regulations" element={<PageTransition><RegulationProcedure /></PageTransition>} />
        <Route path="/business-rules" element={<PageTransition><BusinessRules /></PageTransition>} />
        <Route path="/resource-center" element={<PageTransition><ResourceCenter /></PageTransition>} />
        <Route path="/privacy-policy" element={<PageTransition><PrivacyPolicy /></PageTransition>} />
        <Route path="/terms-of-service" element={<PageTransition><TermsOfService /></PageTransition>} />
        <Route path="/announcements" element={<PageTransition><AnnouncementsArchive /></PageTransition>} />
        <Route path="/initial-setup" element={<PageTransition><InitialSetup /></PageTransition>} />

        {/* Trader routes */}
        <Route path="/trader-calculator" element={<PageTransition><TraderCalculator /></PageTransition>} />
        <Route path="/trader-dashboard" element={<PageTransition><TraderDashboard /></PageTransition>} />
        <Route path="/trader-profit-dashboard" element={<PageTransition><TraderProfitDashboard /></PageTransition>} />
        <Route path="/market-watch" element={<PageTransition><MarketIntelligence /></PageTransition>} />
        <Route path="/trader-notifications" element={<PageTransition><NotificationHistory /></PageTransition>} />
        <Route path="/trader-onboarding" element={<PageTransition><TraderOnboarding /></PageTransition>} />
        <Route path="/trader-command-center" element={<PageTransition><TraderCommandCenter /></PageTransition>} />
        <Route path="/market-pulse" element={<PageTransition><MarketPulse /></PageTransition>} />
        <Route path="/sales-dashboard" element={<PageTransition><SalesDashboard /></PageTransition>} />
        <Route path="/sales-customer/:id" element={<PageTransition><SalesCustomerDetail /></PageTransition>} />
        {/* Employee Command Center */}
        <Route path="/employee-login" element={<PageTransition><EmployeeLogin /></PageTransition>} />
        <Route path="/employee" element={<EmployeeLayout />}>
          <Route path="profile" element={<EmployeeProfile />} />
          <Route path="audit-log" element={<UnifiedAuditLog />} />
          {/* Finance */}
          <Route path="finance" element={<FinanceDashboard />} />
          <Route path="finance/customer/:id" element={<FinanceCustomerDetail />} />
          <Route path="finance/invoices" element={<InvoiceRepository />} />
          {/* Tech */}
          <Route path="tech/state-config" element={<StateConfiguration />} />
          <Route path="tech/landed-cost" element={<Navigate to="/employee/tech/open-access-charges" replace />} />
          <Route path="tech/open-access-charges" element={<LandedCostEngine />} />
          <Route path="tech/discom-tod" element={<DiscomTODMaintenance />} />
          <Route path="tech/documents" element={<Navigate to="/employee/document-repository/documents" replace />} />
          <Route path="tech/audit-logs" element={<TechAuditLog />} />
          {/* Document Repository */}
          <Route path="document-repository" element={<DocumentRepositoryLayout />}>
            <Route index element={<Navigate to="/employee/document-repository/documents" replace />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="archive" element={<ArchivePage />} />
            <Route path="market-news" element={<MarketNewsPage />} />
          </Route>
          {/* Sales */}
          <Route path="sales" element={<SalesOperationalDashboard />} />
          <Route path="sales/my-tickets" element={<CRMMyTickets />} />
          <Route path="sales/command-center" element={<ManagerCommandCenter />} />
          <Route path="sales/national" element={<NationalAnalytics />} />
          <Route path="sales/listings" element={<SalesDashboard />} />
          <Route path="sales/todays-trades" element={<TodaysTrades />} />
          <Route path="sales/leads" element={<SalesLeadPool />} />
          <Route path="sales/lead/:id" element={<SalesLeadDetail />} />
          <Route path="sales/new-customer" element={<SalesNewCustomer />} />
          <Route path="sales/insights" element={<ManagementInsights />} />
          <Route path="sales/customer/:id" element={<SalesCustomerDetail />} />
          <Route path="sales/reports" element={<CRMReports />} />
          <Route path="sales/document-repository" element={<CRMDocumentRepository />} />
        </Route>
        {/* Operations Command Center */}
        <Route path="/employee/ops" element={<OpsLayout />}>
          <Route index element={<OpsRoleDashboard />} />
          <Route path="trade-monitor" element={<TradeMonitorHub />} />
          <Route path="team-analytics" element={<TeamAnalytics />} />
          <Route path="trade-execution" element={<TradeExecutionHub />} />
          <Route path="pipeline" element={<OnboardingPipeline />} />
          <Route path="reports" element={<OpsReports />} />
          <Route path="worklist" element={<OpsCRMWorklist />} />
          <Route path="ticket/:id" element={<OpsTicketDetail />} />
          <Route path="field-tasks" element={<FieldTaskList />} />
          <Route path="field-task/:id" element={<FieldTaskDetail />} />
        </Route>
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
      </Routes>
    </AnimatePresence>
    {showFooter && <Footer />}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <UserProvider>
          <NotificationProvider>
            <BiddingEngineProvider>
              <SalesNotificationProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <RouteTransitionSkeleton />
                  <AnimatedRoutes />
                </BrowserRouter>
              </TooltipProvider>
              </SalesNotificationProvider>
            </BiddingEngineProvider>
          </NotificationProvider>
        </UserProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
