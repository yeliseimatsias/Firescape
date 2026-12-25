import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";

const RANKED = ["plan-2", "plan-3", "plan-4", "plan-5", "plan-6", "plan-7", "plan-8", "plan-9"];
const TRAIN = ["plan-1", ...RANKED];
const BASE = 100;
const FLOOR = 0.5;
const CURVE = 60;
const HINT_PENALTY = 0.4;

function curveMultiplier(elapsedSeconds: number) {
  const t = Math.min(1, Math.max(0, elapsedSeconds / CURVE));
  const remain = 1 - t;
  return FLOOR + 1.5 * remain * remain;
}

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

function secondsBetween(from: string, to: string) {
  return Math.max(0, (new Date(to).getTime() - new Date(from).getTime()) / 1000);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  }

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const admin = createClient(url, service);
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "Нужен вход" }, 401);
  const userId = userData.user.id;
  const body = await req.json();
  const action = body.action;

  if (action === "abort-open") {
    const { data: open } = await admin
      .from("attempts")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["assigned", "preview", "navigation"]);
    for (const attempt of open ?? []) {
      if (attempt.status === "assigned") {
        await admin.from("attempts").update({ status: "aborted" }).eq("id", attempt.id);
      } else {
        await closeAbort(admin, attempt);
      }
    }
    return json({ ok: true });
  }

  if (action === "start-ranked") {
    const { data: busy } = await admin
      .from("attempts")
      .select("id")
      .eq("user_id", userId)
      .in("status", ["assigned", "preview", "navigation"])
      .eq("mode", "ranked");
    if (busy && busy.length) return json({ error: "Сначала закройте текущую попытку" }, 400);
    const { data: clears } = await admin.from("clears").select("map_id").eq("user_id", userId);
    const closed = new Set((clears ?? []).map((row) => row.map_id));
    const left = RANKED.filter((id) => !closed.has(id));
    if (!left.length) return json({ error: "Рейтинговых карт не осталось" }, 400);
    const mapId = left[Math.floor(Math.random() * left.length)];
    const { data: attempt, error } = await admin
      .from("attempts")
      .insert({ user_id: userId, map_id: mapId, mode: "ranked", status: "assigned" })
      .select("id, map_id")
      .single();
    if (error) return json({ error: error.message }, 400);
    return json({ attemptId: attempt.id, mapId: attempt.map_id });
  }

  if (action === "start-training") {
    const mapId = String(body.mapId || "");
    if (!TRAIN.includes(mapId)) return json({ error: "Нет такой карты" }, 400);
    const { data: profile } = await admin.from("profiles").select("tutorial_done").eq("id", userId).single();
    if (mapId === "plan-1" && !profile?.tutorial_done) return json({ error: "Сначала туториал" }, 400);
    if (mapId !== "plan-1") {
      const { data: clear } = await admin.from("clears").select("map_id").eq("user_id", userId).eq("map_id", mapId).maybeSingle();
      if (!clear) return json({ error: "Эта карта ещё не закрыта" }, 400);
    }
    const { data: attempt, error } = await admin
      .from("attempts")
      .insert({ user_id: userId, map_id: mapId, mode: "training", status: "assigned" })
      .select("id, map_id")
      .single();
    if (error) return json({ error: error.message }, 400);
    return json({ attemptId: attempt.id, mapId: attempt.map_id });
  }

  const attemptId = String(body.attemptId || "");
  const { data: attempt } = await admin.from("attempts").select("*").eq("id", attemptId).eq("user_id", userId).maybeSingle();
  if (!attempt) return json({ error: "Попытка не найдена" }, 404);

  if (action === "begin-preview") {
    if (attempt.status !== "assigned") return json({ error: "Осмотр уже начат" }, 400);
    const now = new Date().toISOString();
    await admin.from("attempts").update({ status: "preview", preview_started_at: now }).eq("id", attempt.id);
    return json({ ok: true });
  }

  if (action === "end-preview") {
    if (attempt.status === "navigation" && attempt.preview_ended_at && attempt.nav_started_at) {
      return json({ ok: true });
    }
    if (attempt.status !== "preview" || !attempt.preview_started_at) return json({ error: "Осмотр не идёт" }, 400);
    const now = new Date().toISOString();
    await admin
      .from("attempts")
      .update({ status: "navigation", preview_ended_at: now, nav_started_at: now })
      .eq("id", attempt.id);
    return json({ ok: true });
  }

  if (action === "finish") {
    if (attempt.status !== "navigation" || !attempt.preview_started_at || !attempt.nav_started_at || !attempt.preview_ended_at) {
      return json({ error: "Навигация не идёт" }, 400);
    }
    const now = new Date().toISOString();
    const hints = Math.max(0, Math.min(2, Number(body.hintsUsed) || 0));
    const previewSeconds = secondsBetween(attempt.preview_started_at, attempt.preview_ended_at);
    const navSeconds = secondsBetween(attempt.nav_started_at, now);
    const previewMultiplier = curveMultiplier(previewSeconds);
    const floor = Math.max(0, FLOOR - HINT_PENALTY * hints);
    const navMultiplier = Math.max(floor, curveMultiplier(navSeconds) - HINT_PENALTY * hints);
    const score = BASE * previewMultiplier * navMultiplier;
    await admin
      .from("attempts")
      .update({
        status: "finished",
        nav_ended_at: now,
        hints_used: hints,
        preview_multiplier: previewMultiplier,
        nav_multiplier: navMultiplier,
        nav_seconds: navSeconds,
        score,
        reached_exit: true,
      })
      .eq("id", attempt.id);
    if (attempt.mode === "ranked") {
      await admin.from("clears").upsert({
        user_id: userId,
        map_id: attempt.map_id,
        score,
        preview_multiplier: previewMultiplier,
        nav_multiplier: navMultiplier,
        nav_seconds: navSeconds,
        reached_exit: true,
        closed_at: now,
      });
    }
    return json({
      mapId: attempt.map_id,
      counted: attempt.mode === "ranked",
      aborted: false,
      previewMultiplier,
      navMultiplier,
      navSeconds,
      score,
    });
  }

  if (action === "abort") {
    if (attempt.mode !== "ranked") {
      if (!["assigned", "preview", "navigation"].includes(attempt.status)) {
        return json({ error: "Попытку нельзя оборвать" }, 400);
      }
      const now = new Date().toISOString();
      await admin.from("attempts").update({ status: "aborted", score: 0, nav_ended_at: now }).eq("id", attempt.id);
      return json({ ok: true, counted: false, aborted: true, mapId: attempt.map_id, score: 0, previewMultiplier: 0, navMultiplier: 0, navSeconds: 0 });
    }
    if (!["preview", "navigation"].includes(attempt.status)) return json({ error: "Попытку нельзя оборвать" }, 400);
    const closed = await closeAbort(admin, attempt);
    return json(closed);
  }

  return json({ error: "Неизвестное действие" }, 400);
});

async function closeAbort(admin: ReturnType<typeof createClient>, attempt: Record<string, unknown>) {
  const now = new Date().toISOString();
  await admin.from("attempts").update({ status: "aborted", score: 0, nav_ended_at: now }).eq("id", attempt.id);
  if (attempt.mode === "ranked") {
    await admin.from("clears").upsert({
      user_id: attempt.user_id,
      map_id: attempt.map_id,
      score: 0,
      preview_multiplier: 0,
      nav_multiplier: 0,
      nav_seconds: 0,
      reached_exit: false,
      closed_at: now,
    });
  }
  return {
    mapId: attempt.map_id,
    counted: false,
    aborted: true,
    previewMultiplier: 0,
    navMultiplier: 0,
    navSeconds: 0,
    score: 0,
  };
}
