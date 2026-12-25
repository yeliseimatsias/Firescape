import { supabase, supabaseReady } from "./supabase.js";

async function invoke(action, body = {}) {
  if (!supabaseReady) throw new Error("Supabase не подключён: нет ключа в env");
  const { data, error } = await supabase.functions.invoke("game", {
    body: { action, ...body },
  });
  if (error) throw new Error(error.message || "Сервер не ответил");
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data.session;
}

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error(error.message);
  if (!data.session) {
    const signed = await signIn(email, password);
    return signed;
  }
  return data.session;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function currentSession() {
  if (!supabaseReady) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuth(callback) {
  if (!supabaseReady) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}

export async function loadProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, nickname, tutorial_done")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createProfile(userId, nickname) {
  const { error } = await supabase.from("profiles").insert({
    id: userId,
    nickname,
    tutorial_done: false,
  });
  if (error) {
    if (error.code === "23505") throw new Error("Этот ник уже занят");
    throw new Error(error.message);
  }
}

export async function markTutorialDone(userId) {
  const { error } = await supabase.from("profiles").update({ tutorial_done: true }).eq("id", userId);
  if (error) throw new Error(error.message);
}

export async function loadClears(userId) {
  const { data, error } = await supabase
    .from("clears")
    .select("map_id, score, preview_multiplier, nav_multiplier, nav_seconds, reached_exit, closed_at")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  return data || [];
}

export async function loadTrainingAttempts(userId) {
  const { data, error } = await supabase
    .from("attempts")
    .select("map_id, score, preview_multiplier, nav_multiplier, nav_seconds, reached_exit, status, created_at")
    .eq("user_id", userId)
    .eq("mode", "training")
    .in("status", ["finished", "aborted"])
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function loadLeaderboard() {
  const { data, error } = await supabase.from("leaderboard").select("*").order("score", { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export function startRanked() {
  return invoke("start-ranked");
}

export function beginPreview(attemptId) {
  return invoke("begin-preview", { attemptId });
}

export function startTraining(mapId) {
  return invoke("start-training", { mapId });
}

export function endPreview(attemptId) {
  return invoke("end-preview", { attemptId });
}

export function finishAttempt(attemptId, hintsUsed) {
  return invoke("finish", { attemptId, hintsUsed });
}

export function abortAttempt(attemptId) {
  return invoke("abort", { attemptId });
}

export function abortOpen() {
  return invoke("abort-open");
}
