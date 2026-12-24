import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { trackAuth } from "../../utils/analytics";

// A magic link confirms a new user's email at the moment of their first
// sign-in; a returning user's confirmation is from an earlier visit.
function isFirstSignIn(confirmedAt?: string, lastSignInAt?: string): boolean {
  if (!confirmedAt || !lastSignInAt) return false;
  return Math.abs(Date.parse(lastSignInAt) - Date.parse(confirmedAt)) < 60_000;
}

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      trackAuth(
        isFirstSignIn(user.email_confirmed_at, user.last_sign_in_at)
          ? "sign_up"
          : "login"
      );
      // Get the original destination from session storage (set in LoginPage)
      const from = sessionStorage.getItem("auth_redirect") || "/";
      sessionStorage.removeItem("auth_redirect");
      navigate(from, { replace: true });
    }
  }, [user, navigate]);

  // Check for error in URL
  const error = searchParams.get("error");
  const wrap = {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    minHeight: "60vh",
    gap: "0.75rem",
    textAlign: "center" as const,
  };
  if (error) {
    return (
      <div style={wrap}>
        <h2 style={{ color: "var(--color-text-primary)", margin: 0 }}>
          Authentication Error
        </h2>
        <p style={{ color: "var(--color-text-tertiary)" }}>{error}</p>
        <button onClick={() => navigate("/login")}>Go to Login</button>
      </div>
    );
  }

  return (
    <div style={wrap}>
      <p style={{ color: "var(--color-text-tertiary)" }}>Completing sign in…</p>
    </div>
  );
}
