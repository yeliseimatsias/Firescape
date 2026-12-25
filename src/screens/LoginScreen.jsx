import { useState } from "react";
import { IconLock, IconLogIn, IconMail, IconUserPlus } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";
import { signIn } from "../lib/api.js";

export default function LoginScreen({ onRegister }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(email, password);
    } catch (signError) {
      setError(signError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <MenuShell wide>
      <div className="menu-pane">
        <h1 className="brand">Firescape</h1>
        <p className="lead">Изучите план эвакуации. Потом выйдите по тёмной карте.</p>
      </div>
      <form className="panel stack" onSubmit={submit}>
        <h2 className="screen-title title-with-icon">
          <IconLogIn size={24} />
          Вход
        </h2>
        <p className="muted">Почта и пароль. Рейтинг привязан к аккаунту.</p>
        <label>
          <span className="label-text">
            <IconMail size={16} />
            Почта
          </span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            spellCheck={false}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          <span className="label-text">
            <IconLock size={16} />
            Пароль
          </span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>
          <IconLogIn />
          {busy ? "Входим…" : "Войти"}
        </button>
        <button type="button" className="secondary" onClick={onRegister}>
          <IconUserPlus />
          Регистрация
        </button>
      </form>
    </MenuShell>
  );
}
