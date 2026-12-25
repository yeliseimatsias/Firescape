import { useEffect, useMemo, useState } from "react";
import { supabaseReady } from "./lib/supabase.js";
import {
  abortAttempt,
  abortOpen,
  beginPreview,
  currentSession,
  endPreview,
  finishAttempt,
  loadClears,
  loadLeaderboard,
  loadProfile,
  loadTrainingAttempts,
  markTutorialDone,
  onAuth,
  signOut,
  startRanked,
  startTraining,
} from "./lib/api.js";
import { MAPS, RANKED_MAPS, TUTORIAL_MAP, mapById } from "./game/maps.js";
import MenuShell from "./components/MenuShell.jsx";
import AppMenu from "./components/AppMenu.jsx";
import ClosedRankedPlaque from "./components/ClosedRankedPlaque.jsx";
import { playClick } from "./game/sound.js";
import LoginScreen from "./screens/LoginScreen.jsx";
import RegisterScreen from "./screens/RegisterScreen.jsx";
import LobbyScreen from "./screens/LobbyScreen.jsx";
import TrainScreen from "./screens/TrainScreen.jsx";
import GameScreen from "./screens/GameScreen.jsx";
import ResultScreen from "./screens/ResultScreen.jsx";
import LeaderboardScreen from "./screens/LeaderboardScreen.jsx";
import ProfileScreen from "./screens/ProfileScreen.jsx";
import { TUTORIAL_STEPS } from "./screens/TutorialScreen.jsx";

export default function App() {
  const [screen, setScreen] = useState("boot");
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [clears, setClears] = useState([]);
  const [rows, setRows] = useState([]);
  const [viewed, setViewed] = useState(null);
  const [run, setRun] = useState(null);
  const [closedPlaque, setClosedPlaque] = useState(false);
  const [play, setPlay] = useState(null);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [profileTick, setProfileTick] = useState(0);

  const closedIds = useMemo(() => new Set(clears.map((item) => item.map_id)), [clears]);
  const rankedLeft = RANKED_MAPS.filter((item) => !closedIds.has(item.id)).length;
  const trainMaps = MAPS.filter((item) => item.id === "plan-1" ? profile?.tutorial_done : closedIds.has(item.id));

  useEffect(() => {
    function onClick(event) {
      if (event.target.closest("button")) playClick();
    }
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!supabaseReady) {
      setScreen("noconfig");
      return undefined;
    }
    currentSession().then((next) => setSession(next));
    return onAuth((next) => setSession(next));
  }, []);

  useEffect(() => {
    if (!supabaseReady) return undefined;
    if (!session) {
      setProfile(null);
      setScreen((current) => (current === "register" ? "register" : "login"));
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const nextProfile = await loadProfile(session.user.id);
        if (cancelled) return;
        if (!nextProfile) {
          setProfile(null);
          setScreen("register");
          return;
        }
        await abortOpen();
        const nextClears = await loadClears(session.user.id);
        if (cancelled) return;
        setProfile(nextProfile);
        setClears(nextClears);
        setScreen(nextProfile.tutorial_done ? "lobby" : "tutorial");
        if (!nextProfile.tutorial_done) {
          setPlay({ mode: "tutorial", plan: TUTORIAL_MAP, attemptId: null });
          setTutorialStep(0);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message);
          setScreen("lobby");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, profileTick]);

  async function refreshLobby() {
    const nextClears = await loadClears(session.user.id);
    setClears(nextClears);
    setScreen("lobby");
    setPlay(null);
    setViewed(null);
    setClosedPlaque(false);
  }

  async function openProfile(userId, nickname) {
    setBusy(true);
    setError("");
    try {
      const self = userId === session.user.id;
      const nextClears = await loadClears(userId);
      const nextTraining = self ? await loadTrainingAttempts(userId) : [];
      setViewed({ userId, nickname, self, clears: nextClears, training: nextTraining });
      setClosedPlaque(false);
      setScreen("profile");
    } catch (profileError) {
      setError(profileError.message);
    } finally {
      setBusy(false);
    }
  }

  async function openBoard() {
    setRows(await loadLeaderboard());
    setClosedPlaque(false);
    setScreen("board");
  }

  function openTutorial() {
    setClosedPlaque(false);
    setPlay({ mode: "tutorial", plan: TUTORIAL_MAP, attemptId: null });
    setTutorialStep(0);
    setScreen("tutorial");
  }

  function openPlay() {
    if (rankedLeft > 0) {
      beginRanked();
      return;
    }
    if (profile?.tutorial_done) setClosedPlaque(true);
  }

  function openTrain() {
    setClosedPlaque(false);
    setScreen("train");
  }

  function menu(current) {
    return (
      <AppMenu
        current={current}
        rankedOpen={rankedLeft > 0}
        canTrain={Boolean(profile?.tutorial_done)}
        busy={busy}
        onPlay={openPlay}
        onTrain={openTrain}
        onBoard={openBoard}
        onProfile={() => openProfile(session.user.id, profile.nickname)}
        onTutorial={openTutorial}
      />
    );
  }

  async function beginRanked() {
    setBusy(true);
    setError("");
    try {
      const started = await startRanked();
      const plan = mapById(started.mapId);
      if (!plan) throw new Error("Сервер выдал неизвестную карту");
      setPlay({ mode: "ranked", plan, attemptId: started.attemptId });
      setScreen("game");
    } catch (startError) {
      setError(startError.message);
    } finally {
      setBusy(false);
    }
  }

  async function beginTrain(plan) {
    setBusy(true);
    setError("");
    try {
      const started = await startTraining(plan.id);
      setPlay({ mode: "training", plan, attemptId: started.attemptId });
      setScreen("game");
    } catch (startError) {
      setError(startError.message);
    } finally {
      setBusy(false);
    }
  }

  async function finishTutorial() {
    await markTutorialDone(session.user.id);
    setProfile((current) => ({ ...current, tutorial_done: true }));
    await refreshLobby();
  }

  async function quitPlay() {
    if (play?.mode === "ranked" && play.attemptId) {
      const aborted = await abortAttempt(play.attemptId);
      setRun(aborted);
      setScreen("result");
      setPlay(null);
      return;
    }
    if (play?.mode === "tutorial") {
      await finishTutorial();
      return;
    }
    await refreshLobby();
  }

  if (screen === "boot") {
    return (
      <MenuShell wide>
        <h1 className="brand">Firescape</h1>
        <p>Загрузка…</p>
      </MenuShell>
    );
  }

  if (screen === "noconfig") {
    return (
      <MenuShell wide>
        <h1 className="brand">Firescape</h1>
        <section className="panel menu-pane">
          <h2 className="screen-title">Нет ключей Supabase</h2>
          <p>Положите `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` в файл `.env` и перезапустите `npm run dev`.</p>
        </section>
      </MenuShell>
    );
  }

  return (
    <>
      {screen === "login" && <LoginScreen onRegister={() => setScreen("register")} />}
      {screen === "register" && (
        <RegisterScreen
          existingUserId={session?.user?.id}
          onBack={() => (session ? signOut() : setScreen("login"))}
          onDone={() => setProfileTick((current) => current + 1)}
        />
      )}
      {screen === "lobby" && profile && (
        <LobbyScreen
          nickname={profile.nickname}
          rankedLeft={rankedLeft}
          canTrain={profile.tutorial_done}
          onPlay={openPlay}
          onProfile={() => openProfile(session.user.id, profile.nickname)}
          busy={busy}
          error={error}
          menu={menu("")}
        />
      )}
      {screen === "train" && (
        <TrainScreen maps={trainMaps} onPick={beginTrain} onBack={refreshLobby} menu={menu("train")} />
      )}
      {(screen === "game" || screen === "tutorial") && play && (
        <GameScreen
          plan={play.plan}
          playerName={profile?.nickname ?? "Игрок"}
          mode={play.mode}
          tutorialStep={play.mode === "tutorial" ? tutorialStep : -1}
          onTutorialNext={() => {
            setTutorialStep((current) => Math.min(current + 1, TUTORIAL_STEPS - 1));
          }}
          onTutorialSkip={finishTutorial}
          onPreviewReady={async () => {
            if (play.attemptId) await beginPreview(play.attemptId);
          }}
          onPreviewEnd={async () => {
            if (play.attemptId) await endPreview(play.attemptId);
          }}
          onFinish={async (local) => {
            if (!play.attemptId) {
              await finishTutorial();
              return;
            }
            const saved = await finishAttempt(play.attemptId, local.hintsUsed);
            setRun(saved);
            setScreen("result");
            setPlay(null);
          }}
          onQuit={quitPlay}
        />
      )}
      {screen === "result" && run && (
        <ResultScreen
          run={run}
          onLobby={refreshLobby}
          onBoard={openBoard}
        />
      )}
      {screen === "board" && (
        <LeaderboardScreen
          rows={rows}
          currentUserId={session?.user?.id}
          onBack={refreshLobby}
          onProfile={(row) => openProfile(row.user_id, row.nickname)}
          error={error}
          menu={menu("board")}
        />
      )}
      {screen === "profile" && viewed && (
        <ProfileScreen
          nickname={viewed.nickname}
          self={viewed.self}
          clears={viewed.clears}
          training={viewed.training}
          onBack={refreshLobby}
          onSignOut={viewed.self ? () => signOut() : undefined}
          menu={menu("profile")}
        />
      )}
      {closedPlaque && <ClosedRankedPlaque onTrain={openTrain} />}
    </>
  );
}
