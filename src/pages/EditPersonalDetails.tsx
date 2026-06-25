import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Deprecated: Redirects to unified consumer profile page
const EditPersonalDetails = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to the unified profile page
    navigate("/consumer-profile", { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Redirecting...</div>
    </div>
  );
};

export default EditPersonalDetails;
