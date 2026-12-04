import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import "./App.css";

const STORAGE_KEY = "somewhere-mine-journal";

function readJournal() {
  try {
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export default function App() {
  const home = useRef(null);
  const journalButton = useRef(null);
  const entryField = useRef(null);

  const [journalOpen, setJournalOpen] = useState(false);
  const [entry, setEntry] = useState(readJournal);
  const [saveStatus, setSaveStatus] = useState("");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const context = gsap.context(() => {
      gsap.from(".arrival > *", {
        y: 24,
        opacity: 0,
        duration: 1.3,
        stagger: 0.16,
        ease: "power3.out",
        delay: 0.2,
      });

      gsap.from(".window", {
        opacity: 0,
        duration: 2,
        ease: "power2.out",
      });
    }, home);

    return () => context.revert();
  }, []);

  useEffect(() => {
    setSaveStatus("Saving…");

    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, entry);
        setSaveStatus("Saved on this browser");
      } catch {
        setSaveStatus("Couldn't save. Keep a copy of your words.");
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [entry]);

  useEffect(() => {
    if (!journalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    entryField.current?.focus();

    function handleKey(event) {
      if (event.key === "Escape") setJournalOpen(false);

      // Keep keyboard focus inside the journal.
      if (event.key === "Tab") {
        event.preventDefault();

        if (document.activeElement === entryField.current) {
          journalButton.current?.focus();
        } else {
          entryField.current?.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
      document.getElementById("come-home")?.focus();
    };
  }, [journalOpen]);

  const date = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <main className="home" ref={home}>
      <div className="room-art" aria-hidden="true">
        <div className="wall-glow" />

        <div className="window">
          <div className="moon" />
          <div className="city">
            {Array.from({ length: 18 }, (_, index) => (
              <div
                className="building"
                key={index}
                style={{
                  "--height": `${22 + ((index * 37) % 65)}%`,
                  "--width": `${24 + ((index * 13) % 35)}px`,
                }}
              />
            ))}
          </div>
          <div className="window-frame vertical" />
          <div className="window-frame horizontal" />
        </div>

        <div className="lamp">
          <div className="lamp-shade" />
          <div className="lamp-stem" />
          <div className="lamp-base" />
        </div>

        <div className="sofa">
          <div className="cushion" />
          <div className="sofa-seat" />
        </div>

        <div className="floor" />
      </div>

      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Somewhere, Mine home">
          s,m.
        </a>
        <span>A PLACE TO BELONG</span>
      </header>

      <section className="arrival" id="home">
        <p className="eyebrow">THE LIGHTS ARE ON FOR YOU</p>

        <h1>
          Somewhere,
          <br />
          <em>Mine.</em>
        </h1>

        <p className="introduction">
          An ordinary life
          <br />
          I’m making room for.
        </p>

        <button
          className="enter-button"
          id="come-home"
          onClick={() => setJournalOpen(true)}
        >
          I’m home <span aria-hidden="true">↗</span>
        </button>

        <p className="small-note">
          Leave your shoes. Bring your whole self.
        </p>
      </section>

      <footer className="home-footer">
        <span>YOUR OWN LITTLE CORNER OF THE WORLD</span>
        <span>Stay awhile.</span>
      </footer>

      {journalOpen && (
        <div
          className="journal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setJournalOpen(false);
            }
          }}
        >
          <section
            className="journal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="journal-title"
          >
            <div className="journal-top">
              <span className="eyebrow">LIFE, HERE</span>
              <button
                ref={journalButton}
                className="close-button"
                onClick={() => setJournalOpen(false)}
                aria-label="Close journal"
              >
                ✕
              </button>
            </div>

            <p className="entry-date">{date}</p>
            <h2 id="journal-title">Dear ordinary life,</h2>

            <label className="sr-only" htmlFor="journal-entry">
              Your journal entry
            </label>
            <textarea
              ref={entryField}
              id="journal-entry"
              value={entry}
              onChange={(event) => setEntry(event.target.value)}
              placeholder="This evening, in my home…"
              spellCheck
            />

            <div className="journal-bottom">
              <span role="status">{saveStatus}</span>
              <span>Somewhere, Mine.</span>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}