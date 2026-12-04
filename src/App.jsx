import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import "./App.css";
import MusicPlayer from "./MusicPlayer";
import useJournal from "./useJournal";
import { EditorAccess, JournalEntry, JournalNotices } from "./JournalControls";
import "./journal-sync.css";

const chapters = [
  {
    title: "A Place That Belongs to Me",
    description: "My home. My keys. My own way of living.",
    sections: [
      { id: "home-living", title: "The living room" },
      { id: "home-coding", title: "My coding corner" },
      { id: "home-balcony", title: "The balcony" },
      { id: "home-library", title: "My little library" },
      { id: "home-bedroom", title: "The bedroom" },
      { id: "home-chai", title: "Coffee, chai & little rituals" },
    ],
  },
  {
    title: "A Career That Gives Me Wings",
    description: "Meaningful work, with room left for living.",
    sections: [{ id: "career", title: "A working afternoon" }],
  },
  {
    title: "Eight Little Paws",
    description: "Two adopted dogs. An unreasonable amount of love.",
    sections: [{ id: "dogs", title: "Our little pack" }],
  },
  {
    title: "Love Without a Cage",
    description: "Closeness, with space to remain myself.",
    sections: [{ id: "love", title: "Love, freely chosen" }],
  },
  {
    title: "A Circle of My Own",
    description: "People with whom I can simply be.",
    sections: [{ id: "friends", title: "An evening with my people" }],
  },
  {
    title: "The Luxury of Financial Freedom",
    description: "Enough security to choose my own life.",
    sections: [{ id: "freedom", title: "The quiet luxury of enough" }],
  },
  {
    title: "A Mind That Never Stops Discovering",
    description: "There is always something wonderful to understand.",
    sections: [{ id: "discovery", title: "Following my curiosity" }],
  },
  {
    title: "Making Peace with My Seasons",
    description: "A life with room for my changing energy.",
    sections: [{ id: "seasons", title: "Living gently with myself" }],
  },
  {
    title: "The Woman in the Mirror",
    description: "Learning to feel at home in myself.",
    sections: [{ id: "mirror", title: "Getting ready, for myself" }],
  },
  {
    title: "The World Beyond My Window",
    description: "New streets, unfamiliar skies, little adventures.",
    sections: [{ id: "world", title: "Somewhere I have never been" }],
  },
  {
    title: "The Art of Doing Nothing",
    description: "An afternoon does not have to earn its existence.",
    sections: [{ id: "rest", title: "Absolutely nothing urgent" }],
  },
  {
    title: "An Ordinary Tuesday",
    description: "The beautiful, unremarkable shape of my life.",
    sections: [{ id: "tuesday", title: "A whole ordinary day" }],
  },
  {
    title: "I Belong to Myself",
    description: "A letter to the woman I was on 4 December 2026.",
    sections: [{ id: "epilogue", title: "Dear Harshita," }],
  },
];

function Photograph({ id, title }) {
  const [missing, setMissing] = useState(false);

  return (
    <figure className={`photograph ${missing ? "awaiting-photo" : ""}`}>
      {missing ? (
        <div className="photo-placeholder">
          <span className="tiny-label">A PICTURE TO COME</span>
          <p>{title}</p>
          <span>We’re still imagining this little part of life.</span>
        </div>
      ) : (
        <img
          src={`/images/${id}.png`}
          alt={title}
          loading="lazy"
          onError={() => setMissing(true)}
        />
      )}

      <figcaption>{title}</figcaption>
    </figure>
  );
}

const sectionIds = chapters.flatMap(chapter => chapter.sections.map(section => section.id));

export default function App() {
  const [activeChapter, setActiveChapter] = useState(0);
  const journal = useJournal(sectionIds);
  const publicText = Object.fromEntries(
    Object.entries(journal.published).map(([id, row]) => [id, row.content])
  );
  const entries = journal.isOwner
    ? { ...journal.localWriting, ...publicText, ...journal.entries }
    : publicText;
  const saveStatus = journal.isOwner
    ? journal.hasUnsaved ? "Unsaved draft changes" : "Your private writing desk"
    : journal.publicError ? "Connection interrupted" : journal.publicLoading ? "Loading entries…" : "Published writing";
  const chapterContent = useRef(null);
  const chapterHeading = useRef(null);
  const shouldFocusHeading = useRef(false);

  const chapter = chapters[activeChapter];
  const isEpilogue = activeChapter === chapters.length - 1;

  useEffect(() => {
    if (shouldFocusHeading.current) {
      chapterHeading.current?.focus({ preventScroll: true });
      shouldFocusHeading.current = false;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        ".chapter-heading, .scene",
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.1,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    }, chapterContent);

    return () => context.revert();
  }, [activeChapter]);

  function selectChapter(index) {
    if (index === activeChapter) return;
    shouldFocusHeading.current = true;
    setActiveChapter(index);
  }

  function downloadWriting() {
    const writing = chapters
      .map((item) => {
        const sections = item.sections
          .map(
            (section) =>
              `## ${section.title}\n\n${entries[section.id] || ""}`
          )
          .join("\n\n");

        return `# ${item.title}\n\n${sections}`;
      })
      .join("\n\n---\n\n");

    const file = new Blob(
      [
        "# The Architecture of My Little Life\n",
        "\nAn ordinary life, beautifully mine.\n\n",
        writing,
      ],
      { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-little-life.md";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="book">
      <header className="book-header">
        <a href="#contents" className="signature">
          Harshita’s little life
        </a>

        <button className="text-button" onClick={downloadWriting}>
          {journal.isOwner ? "Download my writing ↗" : "Download published writing ↗"}
        </button>

        <EditorAccess journal={journal} />
        <MusicPlayer />
      </header>

      <section className="cover">
        <p className="tiny-label">A PERSONAL ATLAS OF POSSIBILITY</p>

        <h1>
          The Architecture
          <br />
          of <em>My Little Life</em>
        </h1>

        <div className="cover-bottom">
          <p>An ordinary life, beautifully mine.</p>
          <span>TWELVE CHAPTERS & A LETTER</span>
        </div>
      </section>

      <JournalNotices journal={journal} />
      <div className="journal-reader-refresh">
        <button className="text-button" onClick={journal.refreshPublished} disabled={journal.publicLoading || !journal.configured}>
          {journal.publicLoading ? "Refreshing…" : "Refresh published entries"}
        </button>
      </div>

      <div className="book-layout">
        <nav className="contents" id="contents" aria-label="Chapters">
          <p className="tiny-label contents-label">THE CHAPTERS</p>

          {chapters.map((item, index) => (
            <button
              key={item.title}
              className={`chapter-link ${
                activeChapter === index ? "selected" : ""
              }`}
              aria-current={activeChapter === index ? "page" : undefined}
              onClick={() => selectChapter(index)}
            >
              <span className="chapter-number">
                {index === 12 ? "E" : String(index + 1).padStart(2, "0")}
              </span>
              <span>{item.title}</span>
            </button>
          ))}

          <p className="contents-note">
            A few photographs.
            <br />
            A place for your words.
            <br />
            A life imagined from the inside.
          </p>
        </nav>

        <main className="chapter-content" ref={chapterContent}>
          <header className="chapter-heading">
            <p className="tiny-label">
              {isEpilogue
                ? "EPILOGUE"
                : `CHAPTER ${String(activeChapter + 1).padStart(2, "0")}`}
            </p>

            <h2 ref={chapterHeading} tabIndex={-1}>
              {chapter.title}
            </h2>

            <p>{chapter.description}</p>
          </header>

          {chapter.sections.map((section, index) => (
            <article className="scene" key={section.id}>
              <div className="scene-number">
                {String(index + 1).padStart(2, "0")} / A LITTLE SCENE
              </div>

              <Photograph
                key={section.id}
                id={section.id}
                title={section.title}
              />

              <JournalEntry section={section} isEpilogue={isEpilogue} journal={journal} />
            </article>
          ))}

          <footer className="chapter-footer">
            <span role="status">{saveStatus}</span>

            {activeChapter < chapters.length - 1 && (
              <button
                className="text-button"
                onClick={() => selectChapter(activeChapter + 1)}
              >
                The next chapter →
              </button>
            )}
          </footer>
        </main>
      </div>

      <footer className="book-footer">
        <span>THE ARCHITECTURE OF MY LITTLE LIFE</span>
        <p>I belong to myself.</p>
      </footer>
    </div>
  );
}