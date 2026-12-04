import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, JOURNAL_OWNER_ID, supabaseConfigurationError } from "./supabaseClient";
import { backUpEntry, fetchDrafts, fetchPublished, indexRows, missingBrowserDrafts, readBrowserWriting, writeDraft, publishSnapshot } from "./journalData";

function browserWriting() {
  try { return readBrowserWriting(window.localStorage); } catch { return {}; }
}

export default function useJournal(sectionIds) {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [published, setPublished] = useState({});
  const [publicLoading, setPublicLoading] = useState(Boolean(supabase));
  const [publicError, setPublicError] = useState("");
  const [entries, setEntries] = useState({});
  const [saved, setSaved] = useState({});
  const [draftsReady, setDraftsReady] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [localWriting, setLocalWriting] = useState(browserWriting);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [authError, setAuthError] = useState("");
  const [storageError, setStorageError] = useState("");
  const isOwner = session?.user?.id === JOURNAL_OWNER_ID;
  const state = useRef({ entries, saved, isOwner });
  state.current = { entries, saved, isOwner };
  const operation = useRef(false);
  const publicRequest = useRef(0);
  const draftRequest = useRef(0);

  const refreshPublished = useCallback(async () => {
    if (!supabase) return;
    const request = ++publicRequest.current;
    setPublicLoading(true);
    try {
      const rows = await fetchPublished(supabase);
      if (request !== publicRequest.current) return;
      setPublished(rows);
      setPublicError("");
    } catch (error) {
      if (request === publicRequest.current) setPublicError(`Couldn’t load published entries: ${error.message || "Please try again."}`);
    } finally {
      if (request === publicRequest.current) setPublicLoading(false);
    }
  }, []);

  const refreshDrafts = useCallback(async () => {
    if (!supabase || !state.current.isOwner) return;
    const request = ++draftRequest.current;
    setDraftLoading(true);
    try {
      const remote = await fetchDrafts(supabase);
      if (request !== draftRequest.current || !state.current.isOwner) return;
      const current = state.current;
      const nextEntries = Object.fromEntries(Object.entries(remote).map(([id, row]) => [id, row.content]));
      const nextSaved = { ...remote };
      // Refresh clean sections without overwriting unsaved writing or silently
      // replacing the version used to detect edits from another device.
      for (const [id, text] of Object.entries(current.entries)) {
        if (text !== (current.saved[id]?.content ?? "")) {
          nextEntries[id] = text;
          if (current.saved[id]) nextSaved[id] = current.saved[id];
          else delete nextSaved[id];
        }
      }
      setEntries(nextEntries);
      setSaved(nextSaved);
      setDraftsReady(true);
      setDraftError("");
    } catch (error) {
      if (request === draftRequest.current && state.current.isOwner) setDraftError(`Couldn’t load private drafts: ${error.message || "Please try again."}`);
    } finally {
      if (request === draftRequest.current) setDraftLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    let receivedEvent = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // Keep the callback synchronous; database requests run in effects.
      receivedEvent = true;
      if (alive) { setSession(nextSession); setAuthReady(true); }
    });
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive || receivedEvent) return;
      if (error) setAuthError(error.message);
      setSession(data?.session || null);
      setAuthReady(true);
    }).catch(() => {
      if (alive && !receivedEvent) { setAuthError("Couldn’t check your login. Please sign in again."); setAuthReady(true); }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => { refreshPublished(); return () => { publicRequest.current++; }; }, [refreshPublished]);

  useEffect(() => {
    if (isOwner) refreshDrafts();
    else {
      draftRequest.current++;
      setEntries({}); setSaved({}); setDraftsReady(false); setDraftLoading(false);
      setNotice(""); setActionError(""); setDraftError("");
    }
    return () => { draftRequest.current++; };
  }, [isOwner, refreshDrafts]);

  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== "visible" || operation.current) return;
      refreshPublished();
      if (state.current.isOwner) refreshDrafts();
    }
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [refreshPublished, refreshDrafts]);

  const hasUnsaved = isOwner && Object.entries(entries).some(([id, text]) => text !== (saved[id]?.content ?? ""));
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  function edit(id, text) {
    if (!isOwner || !draftsReady || draftLoading || operation.current) return;
    setEntries(previous => ({ ...previous, [id]: text }));
    setLocalWriting(previous => ({ ...previous, [id]: text }));
    setNotice(""); setActionError("");
    try { backUpEntry(window.localStorage, id, text); setStorageError(""); }
    catch { setStorageError("Browser backup is unavailable. Save your draft before leaving this page."); }
  }

  async function signIn(email, password) {
    if (!supabase || operation.current) return false;
    operation.current = true; setBusy("login"); setAuthError("");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      setSession(data.session);
      return true;
    } catch (error) { setAuthError(error.message || "Couldn’t sign in."); return false; }
    finally { operation.current = false; setBusy(""); }
  }

  async function signOut() {
    if (!supabase || operation.current) return;
    if (hasUnsaved && !window.confirm("You have unsaved changes. Sign out? A browser recovery copy is kept where storage is available.")) return;
    operation.current = true; setBusy("logout"); setAuthError("");
    try {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      setSession(null);
    } catch (error) { setAuthError(error.message || "Couldn’t sign out."); }
    finally { operation.current = false; setBusy(""); }
  }

  async function save(id, publish = false) {
    if (!supabase || !isOwner || !draftsReady || draftLoading || operation.current) return;
    operation.current = true; setBusy(id); setNotice(""); setActionError("");
    let draftSaved = false;
    try {
      const text = entries[id] ?? "";
      const row = await writeDraft(supabase, id, text, saved[id]);
      setSaved(previous => ({ ...previous, [id]: row }));
      draftSaved = true;
      if (publish) {
        const publicRow = await publishSnapshot(supabase, row);
        setPublished(previous => ({ ...previous, [id]: publicRow }));
        setNotice("Published. Anyone with your link can read this entry after refreshing.");
      } else setNotice("Draft saved across devices. Only you can read this version.");
    } catch (error) {
      setActionError(`${draftSaved && publish ? "Your draft is saved, but publishing failed. " : ""}${error.message || "Couldn’t save. Your text is still here."}`);
    } finally { operation.current = false; setBusy(""); }
  }

  const importRows = missingBrowserDrafts(localWriting, saved, entries, sectionIds);
  async function importBrowserWriting() {
    if (!supabase || !isOwner || !draftsReady || draftLoading || operation.current || !importRows.length) return;
    operation.current = true; setBusy("import"); setActionError(""); setNotice("");
    try {
      // INSERT, rather than UPSERT, prevents replacing any existing cloud draft.
      const { data, error } = await supabase.from("little_life_drafts").insert(importRows).select("section_id, content, updated_at");
      if (error) throw error;
      const imported = indexRows(data);
      setSaved(previous => ({ ...previous, ...imported }));
      setEntries(previous => ({ ...previous, ...Object.fromEntries(Object.entries(imported).map(([id, row]) => [id, row.content])) }));
      setNotice(`Imported ${data.length} entries as private drafts. Publish them individually when you’re ready.`);
    } catch (error) { setActionError(`Couldn’t import: ${error.message || "Please refresh and try again."} Your browser copies have not been removed.`); }
    finally { operation.current = false; setBusy(""); }
  }

  return {
    isOwner, session, authReady, authError, signIn, signOut,
    configured: Boolean(supabase), configurationError: supabaseConfigurationError,
    published, publicLoading, publicError, refreshPublished,
    entries, saved, draftsReady, draftLoading, draftError, refreshDrafts,
    localWriting, importCount: importRows.length, importBrowserWriting,
    busy, notice, actionError, storageError, hasUnsaved, edit, save,
  };
}
