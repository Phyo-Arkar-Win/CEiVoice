import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Link, useNavigate } from "react-router-dom";
import { Mail, User } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import AuthLayout, { OrDivider } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";
import { homeForRole } from "./Login";

export default function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const finish = (user) => {
    login(user);
    navigate(homeForRole(user.role)); // auto login after signup since backend sets cookies
  };

  const handleManualSignup = async (e) => {
    e.preventDefault();
    if (mismatch) return;
    setError("");
    setLoading(true);
    try {
      const response = await api.post("/auth/signup", { username, email, password, confirmPassword });
      finish(response.data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed. Please try again.");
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
      title="Create your account"
      subtitle="It takes a minute. Then tell us how we can help."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Log in
          </Link>
        </>
      }
    >
      <div className="flex justify-center [&>div]:w-full">
        <GoogleLogin onSuccess={handleGoogleLoginSuccess} onError={() => setError("Google login failed.")} text="signup_with" width="380" shape="pill" size="large" />
      </div>

      <OrDivider />

      <form onSubmit={handleManualSignup} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Username" htmlFor="username">
          <Input id="username" icon={User} autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </Field>
        <Field label="Email" htmlFor="email">
          <Input id="email" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="password">
            <PasswordInput id="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <Field label="Confirm" htmlFor="confirm">
            <PasswordInput
              id="confirm"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={mismatch}
              className={mismatch ? "pr-11 ring-rose-300 focus:ring-rose-500" : "pr-11"}
              required
            />
          </Field>
        </div>
        {mismatch && <p className="-mt-2 text-xs text-rose-600">Passwords don't match yet.</p>}
        <Button type="submit" size="lg" className="w-full" loading={loading} disabled={mismatch}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
