import { useState, useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { isEmployeeAuthenticated, getEmployeeRole } from "@/lib/employeeAuth";
import EmployeeHeader from "./EmployeeHeader";
import EmployeeSidebar from "./EmployeeSidebar";

const EmployeeLayout = () => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isEmployeeAuthenticated()) navigate("/employee-login", { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-background font-outfit">
      <EmployeeHeader onToggleSidebar={() => setMobileOpen(!mobileOpen)} />
      <div className="flex flex-1 overflow-hidden">
        <EmployeeSidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default EmployeeLayout;
