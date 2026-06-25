import { getOpsRoleData } from "@/lib/opsRBACData";
import OpsHeadDashboard from "@/pages/employee/ops/OpsHeadDashboard";
import PTPDashboard from "@/pages/employee/ops/PTPDashboard";
import OpsCRMWorklist from "@/pages/employee/ops/OpsCRMWorklist";
import FieldTaskList from "@/pages/employee/ops/FieldTaskList";

const OpsRoleDashboard = () => {
  const { opsRole } = getOpsRoleData();
  if (opsRole === "ops_head") return <OpsHeadDashboard />;
  if (opsRole === "ptp_state_head") return <PTPDashboard />;
  if (opsRole === "ops_crm") return <OpsCRMWorklist />;
  if (opsRole === "field_maintenance") return <FieldTaskList />;
  return <OpsHeadDashboard />;
};

export default OpsRoleDashboard;
