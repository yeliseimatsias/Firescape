import { useState } from "react";
import { IconArrowLeft, IconLock, IconMail, IconUser, IconUserPlus } from "../components/Icon.jsx";
import MenuShell from "../components/MenuShell.jsx";
import { createProfile, signUp } from "../lib/api.js";

export default function RegisterScreen({ onBack, existingUserId, onDone }) {
  const [step, setStep] = useState(existingUserId ? 2 : 1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [userId, setUserId] = useState(existingUserId || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function next(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (step === 1) {
        const session = await signUp(email, password);
        setUserId(session.user.id);
        setStep(2);
        return;
      }
      await createProfile(userId, name.trim());
      if (onDone) onDone();
    } catch (registerError) {
      setError(registerError.message);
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
      <form className="panel stack" onSubmit={next}>
        <h2 className="screen-title title-with-icon">
          <IconUserPlus size={24} />
          Регистрация
        </h2>
        {step === 1 ? (
          <>
            <p className="muted">Шаг 1 из 2. Почта и пароль. Письмо подтверждения не требуется.</p>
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
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="row">
              <button type="button" className="secondary" onClick={onBack}>
                <IconArrowLeft />
                Ко входу
              </button>
              <button type="submit" disabled={busy}>
                <IconUserPlus />
                {busy ? "Создаём…" : "Дальше"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="muted">Шаг 2 из 2. Уникальный ник для лидерборда.</p>
            <label>
              <span className="label-text">
                <IconUser size={16} />
                Ник
              </span>
              <input
                name="nickname"
                autoComplete="nickname"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            {error && <p className="error" role="alert">{error}</p>}
            <button type="submit" disabled={busy}>
              <IconUser />
              {busy ? "Сохраняем…" : "Продолжить"}
            </button>
          </>
        )}
      </form>
    </MenuShell>
  );
}
