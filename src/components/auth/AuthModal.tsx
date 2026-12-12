import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import ModalShell from "../common/ModalShell/ModalShell";
import { Button } from "../common/FormComponents";
import styles from "./AuthModal.module.css";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type Mode = "signin" | "signup";

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { signInWithPassword, signUpWithPassword, signInWithMagicLink } =
    useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [magicSent, setMagicSent] = useState(false);

  const title = mode === "signup" ? "Create account" : "Sign in";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } =
      mode === "signup"
        ? await signUpWithPassword(email, password, name)
        : await signInWithPassword(email, password);

    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      onClose();
    }
  };

  const handleMagicLink = async () => {
    setLoading(true);
    setError(null);

    const { error } = await signInWithMagicLink(email);

    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setMagicSent(true);
    }
  };

  const toggleMode = () => {
    setMode(mode === "signup" ? "signin" : "signup");
    setError(null);
  };

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} title={title}>
      {magicSent ? (
        <div className={styles.success}>
          <p>✅ Check your email!</p>
          <p className={styles.successText}>
            We've sent you a magic link. Click it to sign in.
          </p>
        </div>
      ) : (
        <>
          <form onSubmit={handleSubmit} className={styles.form}>
            {mode === "signup" && (
              <label className={styles.field}>
                <span className={styles.label}>Name</span>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={styles.input}
                  disabled={loading}
                />
              </label>
            )}

            <label className={styles.field}>
              <span className={styles.label}>Email</span>
              <input
                type="email"
                autoFocus
                autoComplete="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={styles.input}
                disabled={loading}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Password</span>
              <input
                type="password"
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={styles.input}
                disabled={loading}
              />
            </label>

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              loadingText={mode === "signup" ? "Creating…" : "Signing in…"}
              disabled={loading || !email || !password}
            >
              {mode === "signup" ? "Create account" : "Sign in"}
            </Button>

            {mode === "signin" && (
              <button
                type="button"
                className={styles.magicLink}
                onClick={handleMagicLink}
                disabled={loading || !email}
              >
                Email me a magic link instead
              </button>
            )}

            {error && <p className={styles.error}>{error}</p>}
          </form>

          <button type="button" className={styles.toggle} onClick={toggleMode}>
            {mode === "signup"
              ? "Already have an account? Sign in"
              : "Need an account? Sign up"}
          </button>

          {import.meta.env.DEV && (
            <p className={styles.devHint}>
              Dev login: tattoo@tattoo.com / 1234
            </p>
          )}
        </>
      )}
    </ModalShell>
  );
}
