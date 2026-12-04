export const OLD_STORAGE_KEY = "architecture-of-my-little-life-v1";
const RECOVERY_KEY = "little-life-editor-recovery-v1";

export function readStringMap(storage, key) {
  try {
    const value = JSON.parse(storage.getItem(key) || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, text]) => typeof text === "string"));
  } catch {
    return {};
  }
}

export function readBrowserWriting(storage) {
  let legacy = {};
  try {
    const firstEntry = storage.getItem("somewhere-mine-journal");
    if (firstEntry) legacy = { "home-living": firstEntry };
  } catch {
    // A browser with blocked storage can still read the public journal.
  }
  return { ...legacy, ...readStringMap(storage, OLD_STORAGE_KEY), ...readStringMap(storage, RECOVERY_KEY) };
}

export function backUpEntry(storage, id, content) {
  const recovery = readStringMap(storage, RECOVERY_KEY);
  storage.setItem(RECOVERY_KEY, JSON.stringify({ ...recovery, [id]: content }));
}

export function indexRows(rows) {
  return Object.fromEntries((rows || []).map(row => [row.section_id, row]));
}

export async function fetchPublished(client) {
  const { data, error } = await client.from("little_life_published").select("section_id, content, published_at");
  if (error) throw error;
  return indexRows(data);
}

export async function fetchDrafts(client) {
  const { data, error } = await client.from("little_life_drafts").select("section_id, content, updated_at");
  if (error) throw error;
  return indexRows(data);
}

export async function writeDraft(client, id, content, previous) {
  const updatedAt = new Date(Math.max(Date.now(), (Date.parse(previous?.updated_at) || 0) + 1)).toISOString();
  const row = { section_id: id, content, updated_at: updatedAt };
  const query = previous
    ? client.from("little_life_drafts").update(row).eq("section_id", id).eq("updated_at", previous.updated_at)
    : client.from("little_life_drafts").insert(row);
  const { data, error } = await query.select("section_id, content, updated_at").maybeSingle();
  if (error?.code === "23505" || (!error && !data)) {
    throw new Error("This draft changed on another device. Your text is kept here; reload the page to see the saved version, then use Restore browser copy if needed.");
  }
  if (error) throw error;
  return data;
}

export async function publishSnapshot(client, row) {
  // Publish the exact saved text reviewed on this device, even if a different
  // device updates the private draft while this request is in progress.
  const { data, error } = await client.from("little_life_published")
    .upsert({ section_id: row.section_id, content: row.content, published_at: new Date().toISOString() }, { onConflict: "section_id" })
    .select("section_id, content, published_at").single();
  if (error) throw error;
  return data;
}

export function missingBrowserDrafts(browserWriting, saved, entries, allowedIds) {
  return allowedIds.filter(id =>
    !saved[id] && !Object.hasOwn(entries, id) && browserWriting[id]?.trim()
  ).map(id => ({ section_id: id, content: browserWriting[id] }));
}
