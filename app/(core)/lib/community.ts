// app/(core)/lib/community.ts
//
// Every read and write of the community tables goes through here, so the
// components never build queries themselves. The rules (who may write what,
// rate limits, auto-hiding reported presets) live in the database — see
// supabase/migrations — and these helpers only surface their errors.
//
// Request budget — keep it this way, the anon key is public and every request
// counts against the free quota:
//   - a simulation's presets: 1 request per visit (cached 5 min), sorted and
//     paged in the browser; the section only asks once it is near the viewport;
//   - "which did I like": 1 request per list, only when signed in;
//   - saved configurations: 1 request per session for all simulations;
//   - article drafts: 1 request each time the list is opened (without the
//     texts), 1 per draft opened, 1 per press of "Save to account";
//   - named setups: 1 request per session, when their dialog or /account opens;
//   - the profile, with the picture: 1 request per sign-in;
//   - the presets one likes: 1 request per visit to /account;
//   - the community page: 2 requests per visit (presets, members), 1 per
//     search of a member; 2 for a member's page;
//   - badges and longest streak on /account: 1 request per visit;
//   - notifications: 1 request per page load, 1 when they are read;
//   - active days: 1 read per page load that shows the streak, 1 write a day;
//   - feedback: 1 write per message sent;
//   - profile answers: 1 request per sign-in, with the profile.
"use client";
import { getSupabase } from "./supabase";

export type PresetInputs = Record<string, string | number | boolean>;

export interface Preset {
  id: string;
  sim_id: string;
  title: string;
  description: string;
  inputs: PresetInputs;
  author_id: string;
  likes_count: number;
  featured: boolean;
  hidden: boolean;
  created_at: string;
  /** The preset this one was made from. */
  remix_of: string | null;
  author: { display_name: string } | null;
}

export type PresetSort = "top" | "new";

/** Grid rows shown at first and added per "Show more" (client-side; see
 *  listPresets). The first rows are reserved in CSS before the list loads. */
export const PRESET_PAGE_ROWS = 1;
/** Presets fetched per simulation, in one request, then sorted in the browser. */
export const PRESET_FETCH_LIMIT = 60;
/** How long a fetched list is reused before the next visit refetches it. */
const PRESET_CACHE_MS = 5 * 60 * 1000;
export const PRESET_TITLE_MAX = 80;
export const PRESET_DESCRIPTION_MAX = 500;

// The author join names its foreign key: presets and profiles are also linked
// through preset_likes and preset_reports, and PostgREST refuses to guess.
const PRESET_COLUMNS =
  "id, sim_id, title, description, inputs, author_id, likes_count, featured, hidden, created_at, remix_of, author:profiles!presets_author_id_fkey(display_name)";

type Result<T> = { data: T; error: string | null };

async function client() {
  const supabase = await getSupabase();
  if (!supabase) throw new Error("Community features are not configured.");
  return supabase;
}

// Database errors are terse; turn the ones a user can act on into sentences.
// The rate-limit and rule names come from the triggers in supabase/migrations.
// Components show these through t(); the i18n marker comment before each one
// is what lets `npm run i18n:extract` find them.
function friendly(message: string | undefined | null): string | null {
  if (!message) return null;
  if (message.includes("rate_limited")) {
    // The rejected write rolled back its own alert; the database re-checks the
    // counters and notifies the maintainers once per window (Discord migration).
    void getSupabase().then((supabase) => supabase?.rpc("report_rate_limit"));
    return /* i18n */ "You're doing that too often. Please wait a while and try again.";
  }
  if (message.includes("too_many_drafts"))
    return /* i18n */ "Your account can hold 10 drafts. Delete one to save another.";
  if (message.includes("account_too_new"))
    return /* i18n */ "New accounts can report after 24 hours.";
  if (
    message.includes("display_name_taken") ||
    message.includes("profiles_display_name_lower")
  )
    return /* i18n */ "That nickname is already taken.";
  if (message.includes("nickname_required"))
    return /* i18n */ "Choose a nickname of your own first.";
  if (message.includes("too_many_setups"))
    return /* i18n */ "You can keep up to 100 named setups. Delete one first.";
  if (message.includes("duplicate key"))
    return /* i18n */ "You've already done that for this preset.";
  if (message.includes("violates check constraint"))
    return /* i18n */ "Some of the text isn't allowed (too long, too short, or it contains a link).";
  if (message.includes("row-level security"))
    return /* i18n */ "You can't do that.";
  if (message.includes("JWT") || message.includes("not_authenticated"))
    return /* i18n */ "Your session expired. Please sign in again.";
  return message;
}

// --- Presets ----------------------------------------------------------------

// One request per simulation per visit: the list is fetched once (the best
// PRESET_FETCH_LIMIT by the "top" order), cached in memory, and both orders
// plus "Show more" are computed from it in the browser. Switching Top/New or
// paging never touches the network; only a publish/delete invalidates it.
const presetCache = new Map<string, { at: number; data: Preset[] }>();
const presetInflight = new Map<string, Promise<Result<Preset[]>>>();

export function listPresets(simId: string): Promise<Result<Preset[]>> {
  const cached = presetCache.get(simId);
  if (cached && Date.now() - cached.at < PRESET_CACHE_MS) {
    return Promise.resolve({ data: cached.data, error: null });
  }
  // Two callers at once (a remount, StrictMode) share one request.
  const pending = presetInflight.get(simId);
  if (pending) return pending;

  const request = (async () => {
    const { data, error } = await (await client())
      .from("presets")
      .select(PRESET_COLUMNS)
      .eq("sim_id", simId)
      .eq("hidden", false)
      .order("featured", { ascending: false })
      .order("likes_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(PRESET_FETCH_LIMIT);

    const presets = (data as unknown as Preset[]) ?? [];
    if (!error) presetCache.set(simId, { at: Date.now(), data: presets });
    return { data: presets, error: friendly(error?.message) };
  })().finally(() => presetInflight.delete(simId));

  presetInflight.set(simId, request);
  return request;
}

/** Drop a simulation's cached list (after a publish or delete). */
export function invalidatePresets(simId: string) {
  presetCache.delete(simId);
}

/** Keep the cached list in step with local edits (likes) without refetching. */
export function updateCachedPreset(
  simId: string,
  id: string,
  patch: Partial<Preset>
) {
  const cached = presetCache.get(simId);
  if (!cached) return;
  cached.data = cached.data.map((p) => (p.id === id ? { ...p, ...patch } : p));
}

/** Order a fetched list for display. Ties fall back to newest first. */
export function sortPresets<T extends Preset>(
  presets: T[],
  sort: PresetSort
): T[] {
  const newest = (a: T, b: T) => b.created_at.localeCompare(a.created_at);
  return [...presets].sort(
    sort === "top"
      ? (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          b.likes_count - a.likes_count ||
          newest(a, b)
      : newest
  );
}

export async function listMyPresets(userId: string): Promise<Result<Preset[]>> {
  const { data, error } = await (await client())
    .from("presets")
    .select(PRESET_COLUMNS)
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);
  return {
    data: (data as unknown as Preset[]) ?? [],
    error: friendly(error?.message),
  };
}

export async function publishPreset(preset: {
  simId: string;
  title: string;
  description: string;
  inputs: PresetInputs;
  remixOf: string | null;
}): Promise<Result<Preset | null>> {
  const { data, error } = await (
    await client()
  )
    .from("presets")
    .insert({
      sim_id: preset.simId,
      title: preset.title.trim(),
      description: preset.description.trim(),
      inputs: preset.inputs,
      remix_of: preset.remixOf,
    })
    .select(PRESET_COLUMNS)
    .single();
  if (!error) invalidatePresets(preset.simId);
  return {
    data: (data as unknown as Preset) ?? null,
    error: friendly(error?.message),
  };
}

export async function deletePreset(
  id: string,
  simId: string
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("presets")
    .delete()
    .eq("id", id);
  if (!error) invalidatePresets(simId);
  return { data: null, error: friendly(error?.message) };
}

/** Signs the starter presets (20260926000000_official_presets.sql). */
const OFFICIAL_AUTHOR = "00000000-0000-4000-8000-00000000c0de";

/** The latest presets of every simulation, without our own starter ones. */
export async function listCommunityPresets(): Promise<Result<Preset[]>> {
  const { data, error } = await (await client())
    .from("presets")
    .select(PRESET_COLUMNS)
    .eq("hidden", false)
    .neq("author_id", OFFICIAL_AUTHOR)
    .order("created_at", { ascending: false })
    .limit(PRESET_FETCH_LIMIT);
  return {
    data: (data as unknown as Preset[]) ?? [],
    error: friendly(error?.message),
  };
}

/** A member's public presets. */
export async function listMemberPresets(
  nickname: string
): Promise<Result<Preset[]>> {
  const { data, error } = await (
    await client()
  )
    .from("presets")
    // An inner join: the filter on the author then drops the other presets.
    .select(PRESET_COLUMNS.replace("_fkey(", "_fkey!inner("))
    .eq("author.display_name", nickname)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(200);
  return {
    data: (data as unknown as Preset[]) ?? [],
    error: friendly(error?.message),
  };
}

export interface MemberBadge {
  /** An id of data/badges.js. */
  badge: string;
  level: number;
}

export interface MemberProfile {
  id: string;
  /** A data URL; null without one, or if it is private or was hidden. */
  picture: string | null;
  /** YYYY-MM. */
  joined: string;
  /** Whether the streak is on the public page. */
  show_streak: boolean;
  /** Versions other members made of their presets. */
  remixes: number;
  badges: MemberBadge[];
  /** The latest run of days, which may be over, and the longest. Null when
   *  there is none, or its owner keeps it private. */
  streak: { last_day: string; days: number; longest: number } | null;
}

/** Null when nobody has that nickname. */
export async function getMemberProfile(
  nickname: string
): Promise<Result<MemberProfile | null>> {
  const { data, error } = await (
    await client()
  ).rpc("member_profile", { p_nickname: nickname });
  return {
    data: data as MemberProfile | null,
    error: friendly(error?.message),
  };
}

export interface MemberFound {
  nickname: string;
  presets: number;
  picture: string | null;
}

/** Members whose nickname contains the text, the most active first (8 at most). */
export async function findMembers(
  search: string
): Promise<Result<MemberFound[]>> {
  const { data, error } = await (
    await client()
  ).rpc("find_members", { p_search: search });
  return {
    data: (data as MemberFound[] | null) ?? [],
    error: friendly(error?.message),
  };
}

export async function setShowStreak(
  userId: string,
  show: boolean
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("profiles")
    .update({ show_streak: show })
    .eq("id", userId);
  return { data: null, error: friendly(error?.message) };
}

/** The presets the user likes, the latest like first. */
export async function listLikedPresets(
  userId: string
): Promise<Result<Preset[]>> {
  const { data, error } = await (await client())
    .from("preset_likes")
    .select(`preset:presets!preset_likes_preset_id_fkey(${PRESET_COLUMNS})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(PRESET_FETCH_LIMIT);
  const rows = (data ?? []) as unknown as { preset: Preset | null }[];
  return {
    // Null: hidden after reports.
    data: rows.flatMap(({ preset }) => preset ?? []),
    error: friendly(error?.message),
  };
}

// --- Likes & reports ----------------------------------------------------------

/** Which of these presets the signed-in user has liked. */
export async function getMyLikes(
  presetIds: string[]
): Promise<Result<Set<string>>> {
  if (presetIds.length === 0) return { data: new Set(), error: null };
  const { data, error } = await (await client())
    .from("preset_likes")
    .select("preset_id")
    .in("preset_id", presetIds);
  return {
    data: new Set((data ?? []).map((row) => row.preset_id as string)),
    error: friendly(error?.message),
  };
}

export async function setLiked(
  presetId: string,
  liked: boolean,
  userId: string
): Promise<Result<null>> {
  const supabase = await client();
  const { error } = liked
    ? await supabase.from("preset_likes").insert({ preset_id: presetId })
    : await supabase
        .from("preset_likes")
        .delete()
        .eq("preset_id", presetId)
        .eq("user_id", userId);
  return { data: null, error: friendly(error?.message) };
}

export async function reportPreset(
  presetId: string,
  reason: string
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("preset_reports")
    .insert({ preset_id: presetId, reason: reason.slice(0, 200) });
  return { data: null, error: friendly(error?.message) };
}

export async function reportPicture(userId: string): Promise<Result<null>> {
  const { error } = await (await client())
    .from("picture_reports")
    .insert({ user_id: userId });
  // Reported before: nothing left to do.
  const done = error?.message.includes("duplicate key");
  return { data: null, error: done ? null : friendly(error?.message) };
}

// --- Saved configurations (the Save button, across devices) --------------------

// Every saved configuration of the user arrives in one request per session
// (a user has at most one row per simulation, each a few hundred bytes); the
// Save/Delete buttons then keep this copy in step instead of refetching.
let configCache: {
  userId: string;
  configs: Promise<Map<string, PresetInputs>>;
} | null = null;

function loadConfigs(userId: string) {
  if (configCache?.userId !== userId) {
    const configs = (async () => {
      const { data, error } = await (await client())
        .from("user_configs")
        .select("sim_id, inputs")
        .order("updated_at"); // the Map stays oldest first, see saveCloudConfig
      if (error) {
        configCache = null; // retry on the next call
        return new Map<string, PresetInputs>();
      }
      return new Map(
        (data ?? []).map((row) => [
          row.sim_id as string,
          row.inputs as PresetInputs,
        ])
      );
    })();
    configCache = { userId, configs };
  }
  return configCache!.configs;
}

export async function getCloudConfig(
  userId: string,
  simId: string
): Promise<Result<PresetInputs | null>> {
  const configs = await loadConfigs(userId);
  return { data: configs.get(simId) ?? null, error: null };
}

/** Ids of the simulations with a saved configuration, most recent first. */
export async function listSavedSimulations(
  userId: string
): Promise<Result<string[]>> {
  const configs = await loadConfigs(userId);
  return {
    data: [...configs.keys()].reverse(),
    // A failed load drops the cache.
    error: configCache ? null : "load failed",
  };
}

export async function saveCloudConfig(
  userId: string,
  simId: string,
  inputs: PresetInputs
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("user_configs")
    .upsert(
      { sim_id: simId, inputs, updated_at: new Date().toISOString() },
      { onConflict: "user_id,sim_id" }
    );
  if (!error) {
    const configs = await loadConfigs(userId);
    configs.delete(simId); // back in as the most recent
    configs.set(simId, inputs);
  }
  return { data: null, error: friendly(error?.message) };
}

export async function deleteCloudConfig(
  userId: string,
  simId: string
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("user_configs")
    .delete()
    .eq("sim_id", simId);
  if (!error) (await loadConfigs(userId)).delete(simId);
  return { data: null, error: friendly(error?.message) };
}

// --- Article drafts (/blog/create) ----------------------------------------------

export interface CloudDraft {
  id: string;
  title: string;
  updated_at: string;
}

/** A draft's JSON may be this long; the database allows a little more. */
export const DRAFT_MAX_BYTES = 1_000_000;

export async function listCloudDrafts(): Promise<Result<CloudDraft[]>> {
  const { data, error } = await (await client())
    .from("article_drafts")
    .select("id, title, updated_at")
    .order("updated_at", { ascending: false });
  return { data: data ?? [], error: friendly(error?.message) };
}

export async function getCloudDraft(
  id: string
): Promise<Result<{ content: unknown; updated_at: string } | null>> {
  const { data, error } = await (await client())
    .from("article_drafts")
    .select("content, updated_at")
    .eq("id", id)
    .maybeSingle();
  return { data, error: friendly(error?.message) };
}

/**
 * Saves a draft over the version it comes from (`cloudAt`, null for a new one)
 * and returns the new version. No data and no error: the copy in the account is
 * no longer that version, and nothing was written.
 */
export async function saveCloudDraft(draft: {
  id: string;
  title: string;
  content: object;
  cloudAt: string | null;
}): Promise<Result<string | null>> {
  const { id, content, cloudAt } = draft;
  const title = draft.title.slice(0, 300);
  const table = (await client()).from("article_drafts");
  const { data, error } = await (cloudAt
    ? table
        .update({ title, content })
        .eq("id", id)
        .eq("updated_at", cloudAt)
        .select("updated_at")
        .maybeSingle()
    : table.insert({ id, title, content }).select("updated_at").maybeSingle());
  // 23505: this id is already in the account.
  if (error && error.code !== "23505")
    return { data: null, error: friendly(error.message) };
  return { data: data?.updated_at ?? null, error: null };
}

export async function deleteCloudDraft(id: string): Promise<Result<null>> {
  const { error } = await (await client())
    .from("article_drafts")
    .delete()
    .eq("id", id);
  return { data: null, error: friendly(error?.message) };
}

// --- Named setups -----------------------------------------------------------------

export interface Setup {
  id: string;
  sim_id: string;
  name: string;
  inputs: PresetInputs;
}

export const SETUP_NAME_MAX = 60;
const SETUP_COLUMNS = "id, sim_id, name, inputs";

let setupsCache: { userId: string; data: Setup[] } | null = null;

/** The user's named setups, for every simulation, latest first. */
export async function listSetups(userId: string): Promise<Result<Setup[]>> {
  if (setupsCache?.userId === userId)
    return { data: setupsCache.data, error: null };
  const { data, error } = await (await client())
    .from("saved_setups")
    .select(SETUP_COLUMNS)
    .order("created_at", { ascending: false });
  const setups = (data ?? []) as Setup[];
  if (!error) setupsCache = { userId, data: setups };
  return { data: setups, error: friendly(error?.message) };
}

export async function saveSetup(
  simId: string,
  name: string,
  inputs: PresetInputs
): Promise<Result<Setup | null>> {
  const { data, error } = await (await client())
    .from("saved_setups")
    .insert({ sim_id: simId, name: name.trim(), inputs })
    .select(SETUP_COLUMNS)
    .single();
  if (!error && setupsCache)
    setupsCache.data = [data as Setup, ...setupsCache.data];
  return { data: data as Setup | null, error: friendly(error?.message) };
}

export async function deleteSetup(id: string): Promise<Result<null>> {
  const { error } = await (await client())
    .from("saved_setups")
    .delete()
    .eq("id", id);
  if (!error && setupsCache)
    setupsCache.data = setupsCache.data.filter((setup) => setup.id !== id);
  return { data: null, error: friendly(error?.message) };
}

// --- Account --------------------------------------------------------------------

export async function updateDisplayName(
  userId: string,
  displayName: string
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("profiles")
    .update({ display_name: displayName.trim() })
    .eq("id", userId);
  return {
    data: null,
    error: error?.message.includes("violates check constraint")
      ? /* i18n */ "That nickname can't be used: 2–32 characters, no links, and nothing that looks official (PhysicsHub, admin, moderator…)."
      : friendly(error?.message),
  };
}

// --- Profile answers ----------------------------------------------------------

/**
 * Which wording of the consent the user agreed to. Change it together with the
 * text in MemberDetails.tsx and in the privacy policy: whoever agreed to an
 * older one agreed to that one only.
 */
export const CONSENT_VERSION = "2026-12-30";

export interface MemberDetails {
  age_band: string | null;
  roles: string[] | null;
  country: string | null;
  level: string | null;
  /** Null: asked, and nothing was given. */
  consent_version: string | null;
  /** Separate permissions, each off until the member ticks it. */
  allow_email: boolean;
  allow_research: boolean;
  allow_activity: boolean;
}

export const NO_DETAILS: MemberDetails = {
  age_band: null,
  roles: null,
  country: null,
  level: null,
  consent_version: null,
  allow_email: false,
  allow_research: false,
  allow_activity: false,
};

export async function saveMemberDetails(
  details: MemberDetails
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("member_details")
    .upsert(details, { onConflict: "user_id" });
  return { data: null, error: friendly(error?.message) };
}

// --- Active days (the streak, see utils/activity.ts) ----------------------------

/** The latest days first, as YYYY-MM-DD. Enough for a streak of three months. */
export async function listActiveDays(): Promise<Result<string[]>> {
  const { data, error } = await (await client())
    .from("active_days")
    .select("day")
    .order("day", { ascending: false })
    .limit(100);
  return {
    data: (data ?? []).map((row) => row.day as string),
    error: friendly(error?.message),
  };
}

export async function addActiveDay(day: string): Promise<Result<null>> {
  const { error } = await (await client())
    .from("active_days")
    .upsert({ day }, { onConflict: "user_id,day", ignoreDuplicates: true });
  return { data: null, error: friendly(error?.message) };
}

// --- Notifications ----------------------------------------------------------------

export interface Notification {
  kind: "like" | "remix" | "badge";
  /** The liked preset, or the new one made from yours. */
  preset_id: string | null;
  /** Your preset's title. */
  title: string | null;
  likes: number | null;
  /** Who made the remix. Likes are private: only how many. */
  actor: string | null;
  happened_at: string;
  /** An id of data/badges.js. */
  badge: string | null;
  level: number | null;
  unread: boolean;
}

export async function listNotifications(): Promise<Result<Notification[]>> {
  const { data, error } = await (await client()).rpc("my_notifications");
  return {
    data: (data as Notification[] | null) ?? [],
    error: friendly(error?.message),
  };
}

export async function markNotificationsRead(): Promise<Result<null>> {
  const { error } = await (await client()).rpc("mark_notifications_read");
  return { data: null, error: friendly(error?.message) };
}

/** `image` from toAvatar() (utils/avatarImage.ts); null removes the picture. */
export async function saveAvatar(
  userId: string,
  image: string | null,
  shared: boolean
): Promise<Result<null>> {
  const table = (await client()).from("avatars");
  const { error } = await (image
    ? table.upsert({ image, shared }, { onConflict: "user_id" })
    : table.delete().eq("user_id", userId));
  return { data: null, error: friendly(error?.message) };
}

/** Whether others see the picture on the public page. */
export async function setAvatarShared(
  userId: string,
  shared: boolean
): Promise<Result<null>> {
  const { error } = await (await client())
    .from("avatars")
    .update({ shared })
    .eq("user_id", userId);
  return { data: null, error: friendly(error?.message) };
}

// --- Feedback -------------------------------------------------------------------

export const FEEDBACK_COMMENT_MAX = 4000;

/** With or without an account: the database adds who and when. */
export async function saveFeedback(feedback: {
  rating: number;
  comment: string;
  page: string;
  user_agent: string;
  language: string;
  viewport: string;
  theme: "light" | "dark";
}): Promise<Result<null>> {
  const { error } = await (await client()).from("feedback").insert(feedback);
  return { data: null, error: friendly(error?.message) };
}

/** Everything stored about the user, as one JSON document (GDPR export).
 *  Throws if any part can't be read: an export must never be silently partial. */
export async function exportMyData(userId: string) {
  const supabase = await client();
  const tables = {
    profile: supabase.from("profiles").select("*").eq("id", userId),
    avatar: supabase.from("avatars").select("*"),
    presets: supabase.from("presets").select("*").eq("author_id", userId),
    savedConfigs: supabase.from("user_configs").select("*"),
    namedSetups: supabase.from("saved_setups").select("*"),
    articleDrafts: supabase.from("article_drafts").select("*"),
    likes: supabase.from("preset_likes").select("*"),
    reports: supabase.from("preset_reports").select("*"),
    pictureReports: supabase.from("picture_reports").select("*"),
    profileAnswers: supabase.from("member_details").select("*"),
    feedback: supabase.from("feedback").select("*"),
    givenBadges: supabase.from("member_badges").select("*"),
    activeDays: supabase.from("active_days").select("*"),
    notificationsRead: supabase.from("notification_reads").select("*"),
  };
  const stored = Object.fromEntries(
    await Promise.all(
      Object.entries(tables).map(async ([name, query]) => {
        const { data, error } = await query;
        if (error) throw new Error(error.message);
        return [name, data] as const;
      })
    )
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return {
    exportedAt: new Date().toISOString(),
    account: { id: user?.id, email: user?.email, created_at: user?.created_at },
    ...stored,
  };
}

export async function deleteMyAccount(): Promise<Result<null>> {
  const supabase = await client();
  const { error } = await supabase.rpc("delete_my_account");
  // The user no longer exists server-side, so only the local session is cleared.
  if (!error) {
    configCache = null;
    setupsCache = null;
    await supabase.auth.signOut({ scope: "local" });
  }
  return { data: null, error: friendly(error?.message) };
}
