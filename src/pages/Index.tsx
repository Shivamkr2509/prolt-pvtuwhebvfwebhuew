import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Index now redirects to the main Landing page to avoid duplicate marketing pages
const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/", { replace: true });
  }, [navigate]);

  return null;
};

export default Index;