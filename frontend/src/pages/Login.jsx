import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Link, useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { readDraftRequest } from "@/lib/draftRequest";
import AuthLayout, { OrDivider } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";

export const homeForRole = (role) =>
  role === "admin" ? "/admin_dashboard" : role === "assignee" ? "/assignee_dashboard" : "/dashboard";

/** Where to go after signing in: back to an unsent request from the landing page, if there is one. */
export const afterSignIn = (role) => (role === "user" && readDraftRequest() ? "/submit" : homeForRole(role));

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const finish = (user) => {
    login(user);
    navigate(afterSignIn(user.role));
  };

  const handleManualLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post("/auth/login", { email, password });
      finish(response.data.user); // cookies set automatically by backend
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Check your email and password.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLoginSuccess = async (credentialResponse) => {
    setError("");
    try {
      const response = await api.post("/auth/google", { token: credentialResponse.credential });
      finish(response.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Google login failed. Please try again.");
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to submit requests and follow your tickets."
      footer={
        <>
          New to CEiVoice?{" "}
          <Link to="/signup" className="font-medium text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <div className="flex justify-center [&>div]:w-full">
        <GoogleLogin onSuccess={handleGoogleLoginSuccess} onError={() => setError("Google login failed.")} width="360" shape="pill" size="large" />
      </div>

      <OrDivider />

      <form onSubmit={handleManualLogin} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Email" htmlFor="email">
          <Input id="email" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password" htmlFor="password">
          <PasswordInput id="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}
