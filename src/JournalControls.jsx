import { useState } from "react";

export function EditorAccess({ journal }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function submit(event) {
    event.preventDefault();
    const ok = await journal.signIn(email, password);
    if (ok) setPassword("");
  }

  if (!journal.authReady) return <span className="journal-meta">Checking login…</span>;
  if (journal.session) return (
    <div className="editor-account">
      <span className="journal-meta">{journal.isOwner ? "Your editor" : "Reader account"}</span>
      <button className="text-button" disabled={Boolean(journal.busy)} onClick={journal.signOut}>Sign out</button>
    </div>
  );

  return (
    <details className="editor-access">
      <summary>Editor login</summary>
      <form className="editor-login" onSubmit={submit}>
        <h2>Welcome home.</h2>
        <p>Sign in with your existing journal owner account.</p>
        <label htmlFor="editor-email">Email</label>
        <input id="editor-email" type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required disabled={Boolean(journal.busy)} />
        <label htmlFor="editor-password">Password</label>
        <input id="editor-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required disabled={Boolean(journal.busy)} />
        <button className="journal-button" type="submit" disabled={!journal.configured || Boolean(journal.busy)}>{journal.busy === "login" ? "Signing in…" : "Sign in"}</button>
        {journal.authError && <p role="alert">{journal.authError}</p>}
      </form>
    </details>
  );
}

export function JournalNotices({ journal }) {
  return (
    <div className="journal-notices">
      {journal.configurationError && <p className="journal-alert" role="alert">{journal.configurationError}</p>}
      {journal.publicError && <div className="journal-alert" role="alert"><p>{journal.publicError}</p><button className="text-button" onClick={journal.refreshPublished} disabled={journal.publicLoading}>Retry public entries</button></div>}
      {journal.session && !journal.isOwner && <p className="journal-alert">This account can read the journal. Editing belongs to Harshita’s owner account.</p>}
      {journal.session && journal.authError && <p className="journal-alert" role="alert">{journal.authError}</p>}
      {journal.isOwner && <section className="editor-toolbar" aria-label="Journal editor">
        <div><strong>Your private writing desk</strong><p>Save draft to sync privately. Publish to share with everyone.</p></div>
        <div className="editor-toolbar-actions">
          <button className="journal-button secondary" onClick={journal.refreshDrafts} disabled={Boolean(journal.busy) || journal.draftLoading}>Refresh drafts</button>
          {journal.draftsReady && journal.importCount > 0 && <button className="journal-button" onClick={journal.importBrowserWriting} disabled={Boolean(journal.busy) || journal.draftLoading}>{journal.busy === "import" ? "Importing…" : `Import browser writing (${journal.importCount})`}</button>}
        </div>
      </section>}
      {journal.isOwner && journal.draftLoading && <p className="journal-message" role="status">Loading your saved drafts…</p>}
      {journal.isOwner && journal.draftError && <p className="journal-alert" role="alert">{journal.draftError}</p>}
      {journal.isOwner && journal.storageError && <p className="journal-alert" role="alert">{journal.storageError}</p>}
      {journal.actionError && <p className="journal-alert" role="alert">{journal.actionError}</p>}
      {journal.notice && <p className="journal-message" role="status">{journal.notice}</p>}
    </div>
  );
}

export function JournalEntry({ section, isEpilogue, journal }) {
  const publicRow = journal.published[section.id];
  const text = journal.entries[section.id] ?? "";
  const unsaved = text !== (journal.saved[section.id]?.content ?? "");
  const disabled = !journal.draftsReady || journal.draftLoading || Boolean(journal.busy);
  const recovery = journal.localWriting[section.id];
  const canRecover = typeof recovery === "string" && recovery !== text;
  const publishMatches = publicRow && publicRow.content === text;

  return (
    <div className="writing">
      <div className="writing-heading">
        {journal.isOwner ? <label htmlFor={`entry-${section.id}`}>{section.title}</label> : <h3>{section.title}</h3>}
        <span>{journal.isOwner ? "YOUR PRIVATE DRAFT" : "IN MY OWN WORDS"}</span>
      </div>

      {journal.isOwner ? <>
        <textarea
          id={`entry-${section.id}`}
          value={text}
          disabled={disabled}
          onChange={event => journal.edit(section.id, event.target.value)}
          placeholder={isEpilogue ? "I’m writing to you from the life we once imagined…" : "Here, in this little part of my life…"}
          spellCheck
        />
        <div className="entry-actions">
          <button className="journal-button secondary" disabled={disabled} onClick={() => journal.save(section.id)}>{journal.busy === section.id ? "Working…" : "Save draft"}</button>
          <button className="journal-button" disabled={disabled} onClick={() => journal.save(section.id, true)}>{publicRow ? "Update published entry" : "Publish"}</button>
          {canRecover && <button className="text-button" disabled={disabled} onClick={() => {
            if (unsaved && !window.confirm("Replace the text in this box with your browser recovery copy?")) return;
            journal.edit(section.id, recovery);
          }}>Restore browser copy</button>}
        </div>
        <div className="writing-footer">
          <span>{unsaved ? "Unsaved changes — save to sync across devices." : journal.saved[section.id] ? "Draft saved across devices." : "Your words begin here."}</span>
          <span>{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
        </div>
        <p className="publication-state">{publicRow ? publishMatches ? "This version is published." : "Readers still see your previously published version." : "Not published. Only you can see this draft."}</p>
      </> : (
        publicRow ? <div className="published-entry">{publicRow.content}</div> :
        <p className="unwritten-entry">{journal.publicLoading ? "Loading this little part of life…" : journal.publicError || journal.configurationError ? "This entry is temporarily unavailable." : "A little part of life, still being written."}</p>
      )}
    </div>
  );
}
