import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import UnifiedCustomerDetail from "@/components/employee/UnifiedCustomerDetail";
import { getCustomers } from "@/lib/employeeMockData";

const FinanceCustomerDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const customer = getCustomers().find(c => c.id === id);

  if (!customer) return <div className="text-center py-12 text-muted-foreground">Customer not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/employee/finance")} className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
        <h1 className="text-2xl font-bold text-foreground">{customer.companyName}</h1>
      </div>
      <UnifiedCustomerDetail customerId={id!} />
    </div>
  );
};

export default FinanceCustomerDetail;
