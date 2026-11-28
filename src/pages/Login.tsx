import { useState, type FormEvent } from "react";
import { LogIn, UserPlus } from "lucide-react";
import GameButton from "../components/GameButton";
import { useAuth } from "../hooks/useAuth";
import "./login.css";

type Mode = "signIn" | "signUp";

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);
    if (!email.trim() || password.length < 6) {
      setError("Enter your email and a password of at least 6 characters.");
      return;
    }
    if (mode === "signUp" && !username.trim()) {
      setError("Choose a trainer name.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signIn") {
        await signIn(email, password);
      } else {
        const { needsConfirmation } = await signUp(email, password, username);
        if (needsConfirmation) setNotice("Check your email to confirm your account, then sign in.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <img className="login__landscape" src="/assets/environments/adventure-landscape.svg" alt="" aria-hidden="true" />
      <main className="login__card">
        <div className="login__brand">
          <img src="/assets/branding/logo.svg" alt="" width={48} height={48} />
          <span>
            Pokémon <strong>Scroll</strong>
          </span>
        </div>
        <h1 className="login__title">{mode === "signIn" ? "Welcome back, Trainer" : "Begin your adventure"}</h1>
        <p className="text-muted">Explore real places, discover creatures and earn Reel Passes.</p>

        <form className="login__form" onSubmit={onSubmit} noValidate>
          {mode === "signUp" && (
            <div className="field">
              <label className="field__label" htmlFor="login-username">
                Trainer name
              </label>
              <div className="field__control">
                <input
                  id="login-username"
                  className="field__input"
                  maxLength={24}
                  autoComplete="nickname"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </div>
            </div>
          )}
          <div className="field">
            <label className="field__label" htmlFor="login-email">
              Email
            </label>
            <div className="field__control">
              <input
                id="login-email"
                className="field__input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="login-password">
              Password
            </label>
            <div className="field__control">
              <input
                id="login-password"
                className="field__input"
                type="password"
                autoComplete={mode === "signIn" ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="field__error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="login__notice" role="status">
              {notice}
            </p>
          )}

          <GameButton
            type="submit"
            variant="primary"
            size="lg"
            block
            loading={busy}
            icon={mode === "signIn" ? <LogIn size={18} aria-hidden="true" /> : <UserPlus size={18} aria-hidden="true" />}
          >
            {mode === "signIn" ? "Sign in" : "Create trainer"}
          </GameButton>
        </form>

        <button
          type="button"
          className="login__switch"
          onClick={() => {
            setMode(mode === "signIn" ? "signUp" : "signIn");
            setError(null);
            setNotice(null);
          }}
        >
          {mode === "signIn" ? "New here? Create a trainer account" : "Already exploring? Sign in"}
        </button>
      </main>
    </div>
  );
}
