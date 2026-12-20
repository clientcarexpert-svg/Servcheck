import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";
import CheckQuoteModal from "../components/CheckQuoteModal";

export default function CheckQuote() {
  const navigate = useNavigate();
  const { user, isLoadingAuth } = useAuth();

  // Mechanics should not access the consumer quote checker
  useEffect(() => {
    if (!isLoadingAuth && (user?.role === "mechanic" || user?.role === "mobile_mechanic")) {
      navigate("/mechanic-portal", { replace: true });
    }
  }, [user, isLoadingAuth]);

  if (!isLoadingAuth && (user?.role === "mechanic" || user?.role === "mobile_mechanic")) return null;

  return <CheckQuoteModal onClose={() => navigate("/")} />;
}
