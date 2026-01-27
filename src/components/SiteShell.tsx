"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import styles from "@/styles/SiteShell.module.css";
import type { Project, SiteConfig } from "@/lib/siteStore";

type SectionKey = "about" | "resume" | "projects" | "books" | "contact";

const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "about", label: "About Me" },
  { key: "resume", label: "Resume" },
  { key: "projects", label: "Projects" },
  { key: "books", label: "Book Recommendations" },
  { key: "contact", label: "Contact" },
];

function slug(key: string) {
  return `#${key}`;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await res.json().catch(() => null)) as T | null;
  if (!res.ok || !data) throw new Error("Request failed");
  return data;
}

async function apiUpload(file: File, folder: string) {
  const form = new FormData();
  form.set("file", file);
  form.set("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const data = (await res.json().catch(() => null)) as { ok: boolean; url?: string } | null;
  if (!res.ok || !data?.ok || !data.url) throw new Error("Upload failed");
  return data.url;
}

export default function SiteShell({ initialConfig }: { initialConfig: SiteConfig }) {
  const [active, setActive] = useState<SectionKey>("about");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [config, setConfig] = useState<SiteConfig>(initialConfig);

  const [authed, setAuthed] = useState(false);
  const [editMode, setEditMode] = useState(false);

  useEffect(() => {
    // Discover auth state (server sets cookie)
    apiJson<{ ok: boolean; data: SiteConfig; authed: boolean }>("/api/site")
      .then((r) => setAuthed(Boolean(r.authed)))
      .catch(() => setAuthed(false));
  }, []);

  useEffect(() => {
    const hash = window.location.hash.replace("#", "") as SectionKey;
    if (hash && SECTIONS.some((s) => s.key === hash)) setActive(hash);
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", slug(active));
  }, [active]);

  const navItems = useMemo(
    () =>
      SECTIONS.map((s) => ({
        ...s,
        isActive: s.key === active,
        onClick: () => {
          setActive(s.key);
          setMobileNavOpen(false);
        },
      })),
    [active],
  );

  async function handleLogin(email: string, password: string) {
    await apiJson<{ ok: boolean; error?: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAuthed(true);
    setEditMode(true);
  }

  async function handleLogout() {
    await apiJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
    setAuthed(false);
    setEditMode(false);
  }

  async function handleSave(next: SiteConfig) {
    await apiJson<{ ok: boolean; error?: string }>("/api/site", {
      method: "PUT",
      body: JSON.stringify(next),
    });
    setConfig(next);
    setEditMode(false);
  }

  return (
    <div className={styles.root} data-theme={config.theme ?? "light"}>
      <button
        className={styles.mobileToggle}
        aria-label="Toggle navigation menu"
        onClick={() => setMobileNavOpen((v) => !v)}
      >
        ☰
      </button>

      <aside className={`${styles.sidebar} ${mobileNavOpen ? styles.sidebarOpen : ""}`}>
        <div className={styles.sidebarHeader}>
          <h1 className={styles.name}>{config.name}</h1>
          <p className={styles.subtitle}>{config.subtitleLine1}</p>
          <p className={styles.subtitleSm}>{config.subtitleLine2}</p>

          <div className={styles.iconRow}>
            <a className={styles.iconLink} href={config.links.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a className={styles.iconLink} href={config.links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a className={styles.iconLink} href={`mailto:${config.links.email}`}>
              Email
            </a>
            {config.links.calendar ? (
              <a className={styles.iconLink} href={config.links.calendar} target="_blank" rel="noreferrer">
                Calendar
              </a>
            ) : null}
          </div>
        </div>

        <div className={styles.navCard}>
          <nav>
            <ul className={styles.navList}>
              {navItems.map((i) => (
                <li key={i.key}>
                  <button
                    className={`${styles.navBtn} ${i.isActive ? styles.navBtnActive : ""}`}
                    onClick={i.onClick}
                  >
                    {i.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.adminRow}>
            {!authed ? (
              <LoginButton onLogin={handleLogin} />
            ) : (
              <>
                <button className={styles.adminBtn} onClick={() => setEditMode((v) => !v)}>
                  {editMode ? "Exit Edit" : "Edit"}
                </button>
                <button className={styles.adminBtnSecondary} onClick={handleLogout}>
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.mainInner}>
          <h2 className={styles.sectionTitle}>{SECTIONS.find((s) => s.key === active)?.label}</h2>

          {active === "about" ? (
            <AboutSection config={config} editMode={editMode} onSave={handleSave} />
          ) : null}

          {active === "resume" ? (
            <ResumeSection config={config} editMode={editMode} onSave={handleSave} />
          ) : null}

          {active === "projects" ? (
            <ProjectsSection config={config} editMode={editMode} onSave={handleSave} />
          ) : null}

          {active === "books" ? <BooksSection config={config} editMode={editMode} onSave={handleSave} /> : null}
          {active === "contact" ? (
            <ContactSection config={config} editMode={editMode} onSave={handleSave} />
          ) : null}

          <div className={styles.quote}>
            <p className={styles.quoteText}>{config.quote.text}</p>
            <p className={styles.quoteAuthor}>{config.quote.author}</p>
          </div>

          <footer className={styles.footer}>
            <p>
              {config.footer.year} {config.name}. All rights reserved.
            </p>
            <p className={styles.footerSm}>{config.footer.line}</p>
          </footer>
        </div>
      </main>
    </div>
  );
}

function LoginButton({ onLogin }: { onLogin: (email: string, password: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  return (
    <div className={styles.loginWrap}>
      <button
        className={styles.adminBtn}
        onClick={() => {
          setOpen((v) => !v);
          setError(null);
        }}
      >
        Edit
      </button>
      {open ? (
        <form
          className={styles.loginForm}
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            setError(null);
            try {
              await onLogin(email, password);
              setOpen(false);
              setEmail("");
              setPassword("");
            } catch {
              setError("Invalid credentials.");
            } finally {
              setLoading(false);
            }
          }}
        >
          <input
            className={styles.input}
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className={styles.input}
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className={styles.saveBtn} type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
          {error ? <p className={styles.error}>{error}</p> : null}
        </form>
      ) : null}
    </div>
  );
}

function AboutSection({
  config,
  editMode,
  onSave,
}: {
  config: SiteConfig;
  editMode: boolean;
  onSave: (next: SiteConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState(config);
  useEffect(() => setDraft(config), [config]);

  if (editMode) {
    return (
      <div className={styles.card}>
        <label className={styles.label}>Color theme</label>
        <select
          className={styles.input}
          value={draft.theme ?? "light"}
          onChange={(e) => setDraft({ ...draft, theme: e.target.value as SiteConfig["theme"] })}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
          <option value="sepia">Sepia</option>
          <option value="ocean">Ocean</option>
          <option value="forest">Forest</option>
          <option value="sunset">Sunset</option>
          <option value="moonlight">Moonlight</option>
          <option value="retro">Retro</option>
          <option value="cyberpunk">Cyberpunk</option>
        </select>

        <label className={styles.label}>Name</label>
        <input
          className={styles.input}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <label className={styles.label}>Subtitle line 1</label>
        <input
          className={styles.input}
          value={draft.subtitleLine1}
          onChange={(e) => setDraft({ ...draft, subtitleLine1: e.target.value })}
        />
        <label className={styles.label}>Subtitle line 2</label>
        <input
          className={styles.input}
          value={draft.subtitleLine2}
          onChange={(e) => setDraft({ ...draft, subtitleLine2: e.target.value })}
        />

        <label className={styles.label}>GitHub URL</label>
        <input
          className={styles.input}
          value={draft.links.github}
          onChange={(e) => setDraft({ ...draft, links: { ...draft.links, github: e.target.value } })}
        />
        <label className={styles.label}>LinkedIn URL</label>
        <input
          className={styles.input}
          value={draft.links.linkedin}
          onChange={(e) => setDraft({ ...draft, links: { ...draft.links, linkedin: e.target.value } })}
        />
        <label className={styles.label}>Sidebar email (legacy)</label>
        <input
          className={styles.input}
          value={draft.links.email}
          onChange={(e) => setDraft({ ...draft, links: { ...draft.links, email: e.target.value } })}
        />
        <label className={styles.label}>Calendar URL</label>
        <input
          className={styles.input}
          value={draft.links.calendar ?? ""}
          onChange={(e) => setDraft({ ...draft, links: { ...draft.links, calendar: e.target.value } })}
        />

        <label className={styles.label}>Quote text</label>
        <textarea
          className={styles.textarea}
          value={draft.quote.text}
          onChange={(e) => setDraft({ ...draft, quote: { ...draft.quote, text: e.target.value } })}
        />
        <label className={styles.label}>Quote author</label>
        <input
          className={styles.input}
          value={draft.quote.author}
          onChange={(e) => setDraft({ ...draft, quote: { ...draft.quote, author: e.target.value } })}
        />

        <label className={styles.label}>Footer year</label>
        <input
          className={styles.input}
          inputMode="numeric"
          value={String(draft.footer.year)}
          onChange={(e) =>
            setDraft({ ...draft, footer: { ...draft.footer, year: Number(e.target.value || draft.footer.year) } })
          }
        />
        <label className={styles.label}>Footer line</label>
        <input
          className={styles.input}
          value={draft.footer.line}
          onChange={(e) => setDraft({ ...draft, footer: { ...draft.footer, line: e.target.value } })}
        />

        <label className={styles.label}>About paragraphs (one per line)</label>
        <textarea
          className={styles.textarea}
          value={draft.about.paragraphs.join("\n")}
          onChange={(e) =>
            setDraft({
              ...draft,
              about: { ...draft.about, paragraphs: e.target.value.split("\n").filter(Boolean) },
            })
          }
        />
        <label className={styles.label}>Profile image path (in /public)</label>
        <input
          className={styles.input}
          value={draft.about.profileImagePath}
          onChange={(e) => setDraft({ ...draft, about: { ...draft.about, profileImagePath: e.target.value } })}
        />
        <label className={styles.label}>Replace profile image (upload)</label>
        <input
          className={styles.input}
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const url = await apiUpload(f, "images");
              setDraft((prev) => ({ ...prev, about: { ...prev.about, profileImagePath: url } }));
            } finally {
              // allow re-selecting the same file
              e.currentTarget.value = "";
            }
          }}
        />
        <div className={styles.actions}>
          <button className={styles.saveBtn} onClick={() => onSave(draft)}>
            Save
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.aboutRow}>
      <div className={styles.aboutText}>
        {config.about.paragraphs.map((p, idx) => (
          <p key={idx} className={styles.p}>
            {p}
          </p>
        ))}
      </div>
      <div className={styles.aboutImage}>
        <div className={styles.imageFrame}>
          <Image
            src={config.about.profileImagePath}
            alt={`${config.name} Headshot`}
            fill
            className={styles.img}
            sizes="(max-width: 768px) 90vw, 340px"
            priority
          />
        </div>
      </div>
    </div>
  );
}

function ResumeSection({
  config,
  editMode,
  onSave,
}: {
  config: SiteConfig;
  editMode: boolean;
  onSave: (next: SiteConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState(config);
  useEffect(() => setDraft(config), [config]);

  return (
    <div className={styles.card}>
      <p className={styles.p}>
        <a className={styles.link} href={config.resume.pdfPath} target="_blank" rel="noreferrer">
          Open resume PDF
        </a>
      </p>
      <div className={styles.resumeEmbed}>
        <iframe className={styles.iframe} src={config.resume.pdfPath} title="Resume PDF" />
      </div>
      {editMode ? (
        <>
          <label className={styles.label}>Resume PDF path (in /public)</label>
          <input
            className={styles.input}
            value={draft.resume.pdfPath}
            onChange={(e) => setDraft({ ...draft, resume: { pdfPath: e.target.value } })}
          />
          <label className={styles.label}>Replace resume PDF (upload)</label>
          <input
            className={styles.input}
            type="file"
            accept="application/pdf"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const url = await apiUpload(f, "resume");
                setDraft((prev) => ({ ...prev, resume: { pdfPath: url } }));
              } finally {
                e.currentTarget.value = "";
              }
            }}
          />
          <div className={styles.actions}>
            <button className={styles.saveBtn} onClick={() => onSave(draft)}>
              Save
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

function ProjectsSection({
  config,
  editMode,
  onSave,
}: {
  config: SiteConfig;
  editMode: boolean;
  onSave: (next: SiteConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState(config);
  useEffect(() => setDraft(config), [config]);

  function updateProject(p: Project) {
    setDraft({ ...draft, projects: draft.projects.map((x) => (x.id === p.id ? p : x)) });
  }

  function addProject() {
    const id = cryptoId();
    setDraft({
      ...draft,
      projects: [
        ...draft.projects,
        { id, title: "New project", description: "", tags: [], imageUrl: "", githubUrl: "", presentationUrl: "" },
      ],
    });
  }

  function removeProject(id: string) {
    setDraft({ ...draft, projects: draft.projects.filter((p) => p.id !== id) });
  }

  return (
    <div className={styles.stack}>
      {draft.projects.length === 0 ? (
        <div className={styles.card}>
          <p className={styles.p}>No projects yet.</p>
          {editMode ? (
            <button className={styles.saveBtn} onClick={addProject}>
              Add your first project
            </button>
          ) : null}
        </div>
      ) : null}

      {draft.projects.map((p) => (
        <div key={p.id} className={styles.projectCard}>
          {editMode ? (
            <>
              <label className={styles.label}>Image URL</label>
              <input
                className={styles.input}
                value={p.imageUrl ?? ""}
                onChange={(e) => updateProject({ ...p, imageUrl: e.target.value })}
              />
              <label className={styles.label}>Replace image (upload)</label>
              <input
                className={styles.input}
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const url = await apiUpload(f, "projects");
                    updateProject({ ...p, imageUrl: url });
                  } finally {
                    e.currentTarget.value = "";
                  }
                }}
              />
              <label className={styles.label}>Title</label>
              <input
                className={styles.input}
                value={p.title}
                onChange={(e) => updateProject({ ...p, title: e.target.value })}
              />
              <label className={styles.label}>Description</label>
              <textarea
                className={styles.textarea}
                value={p.description}
                onChange={(e) => updateProject({ ...p, description: e.target.value })}
              />
              <label className={styles.label}>Tags (comma separated)</label>
              <input
                className={styles.input}
                value={p.tags.join(", ")}
                onChange={(e) =>
                  updateProject({
                    ...p,
                    tags: e.target.value
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
              />
              <label className={styles.label}>GitHub link</label>
              <input
                className={styles.input}
                value={p.githubUrl ?? ""}
                onChange={(e) => updateProject({ ...p, githubUrl: e.target.value })}
              />
              <label className={styles.label}>Presentation embed/link (Google Slides, Figma, YouTube, etc.)</label>
              <input
                className={styles.input}
                value={p.presentationUrl ?? ""}
                onChange={(e) => updateProject({ ...p, presentationUrl: e.target.value })}
              />
              <div className={styles.actions}>
                <button className={styles.adminBtnSecondary} onClick={() => removeProject(p.id)}>
                  Remove
                </button>
              </div>
            </>
          ) : (
            <>
              <h3 className={styles.projectTitle}>{p.title}</h3>
              {p.imageUrl ? (
                // Plain img keeps this section simple; Next/Image remote config is optional.
                <img className={styles.projectImg} src={p.imageUrl} alt={`${p.title} image`} />
              ) : null}
              {p.description ? <p className={styles.p}>{p.description}</p> : null}
              {p.tags.length ? (
                <div className={styles.tagRow}>
                  {p.tags.map((t) => (
                    <span key={t} className={styles.tag}>
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className={styles.projectLinks}>
                {p.githubUrl ? (
                  <a className={styles.link} href={p.githubUrl} target="_blank" rel="noreferrer">
                    GitHub →
                  </a>
                ) : null}
              </div>
              {p.presentationUrl ? (
                <div className={styles.embed}>
                  <iframe className={styles.iframe} src={p.presentationUrl} title={`${p.title} embed`} />
                </div>
              ) : null}
            </>
          )}
        </div>
      ))}

      {editMode ? (
        <div className={styles.actions}>
          <button className={styles.adminBtn} onClick={addProject}>
            Add project
          </button>
          <button className={styles.saveBtn} onClick={() => onSave(draft)}>
            Save projects
          </button>
        </div>
      ) : null}
    </div>
  );
}

function BooksSection({
  config,
  editMode,
  onSave,
}: {
  config: SiteConfig;
  editMode: boolean;
  onSave: (next: SiteConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState(config);
  useEffect(() => setDraft(config), [config]);

  function updateBook(idx: number, next: SiteConfig["books"][number]) {
    const books = [...draft.books];
    books[idx] = next;
    setDraft({ ...draft, books });
  }

  function addBook() {
    setDraft({ ...draft, books: [...draft.books, { title: "", author: "", url: "" }] });
  }

  function removeBook(idx: number) {
    setDraft({ ...draft, books: draft.books.filter((_, i) => i !== idx) });
  }

  if (editMode) {
    return (
      <div className={styles.stack}>
        {draft.books.length === 0 ? (
          <div className={styles.card}>
            <p className={styles.p}>No books yet.</p>
            <button className={styles.saveBtn} onClick={addBook}>
              Add your first book
            </button>
          </div>
        ) : null}

        {draft.books.map((b, idx) => (
          <div key={`${b.title}_${idx}`} className={styles.projectCard}>
            <label className={styles.label}>Title</label>
            <input
              className={styles.input}
              value={b.title}
              onChange={(e) => updateBook(idx, { ...b, title: e.target.value })}
            />
            <label className={styles.label}>Author</label>
            <input
              className={styles.input}
              value={b.author ?? ""}
              onChange={(e) => updateBook(idx, { ...b, author: e.target.value })}
            />
            <label className={styles.label}>URL</label>
            <input
              className={styles.input}
              value={b.url ?? ""}
              onChange={(e) => updateBook(idx, { ...b, url: e.target.value })}
            />
            <div className={styles.actions}>
              <button className={styles.adminBtnSecondary} onClick={() => removeBook(idx)}>
                Remove
              </button>
            </div>
          </div>
        ))}

        <div className={styles.actions}>
          <button className={styles.adminBtn} onClick={addBook}>
            Add book
          </button>
          <button className={styles.saveBtn} onClick={() => onSave(draft)}>
            Save books
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      {config.books.length === 0 ? <p className={styles.p}>No books yet.</p> : null}
      {config.books.map((b, idx) => (
        <p key={`${b.title}_${idx}`} className={styles.p}>
          {b.url ? (
            <a className={styles.link} href={b.url} target="_blank" rel="noreferrer">
              {b.title}
            </a>
          ) : (
            b.title
          )}
          {b.author ? ` — ${b.author}` : ""}
        </p>
      ))}
    </div>
  );
}

function ContactSection({
  config,
  editMode,
  onSave,
}: {
  config: SiteConfig;
  editMode: boolean;
  onSave: (next: SiteConfig) => Promise<void>;
}) {
  const [draft, setDraft] = useState(config);
  useEffect(() => setDraft(config), [config]);

  const c = draft.contact;

  if (editMode) {
    return (
      <div className={styles.card}>
        <label className={styles.label}>Contact blurb</label>
        <textarea
          className={styles.textarea}
          value={c.blurb}
          onChange={(e) => setDraft({ ...draft, contact: { ...c, blurb: e.target.value } })}
        />

        <label className={styles.label}>School email</label>
        <input
          className={styles.input}
          value={c.schoolEmail}
          onChange={(e) => setDraft({ ...draft, contact: { ...c, schoolEmail: e.target.value } })}
        />

        <label className={styles.label}>Personal email</label>
        <input
          className={styles.input}
          value={c.personalEmail}
          onChange={(e) => setDraft({ ...draft, contact: { ...c, personalEmail: e.target.value } })}
        />

        <label className={styles.label}>LinkedIn URL</label>
        <input
          className={styles.input}
          value={c.linkedinUrl}
          onChange={(e) => setDraft({ ...draft, contact: { ...c, linkedinUrl: e.target.value } })}
        />

        <label className={styles.label}>Phone</label>
        <input
          className={styles.input}
          value={c.phone}
          onChange={(e) => setDraft({ ...draft, contact: { ...c, phone: e.target.value } })}
        />

        <div className={styles.actions}>
          <button className={styles.saveBtn} onClick={() => onSave(draft)}>
            Save
          </button>
        </div>
      </div>
    );
  }

  // view mode (use `config` so it reflects last saved)
  const view = config.contact;
  return (
    <div className={styles.card}>
      <p className={styles.p}>{view.blurb}</p>
      <p className={styles.p}>
        School email:{" "}
        <a className={styles.link} href={`mailto:${view.schoolEmail}`}>
          {view.schoolEmail}
        </a>
      </p>
      <p className={styles.p}>
        Personal email:{" "}
        <a className={styles.link} href={`mailto:${view.personalEmail}`}>
          {view.personalEmail}
        </a>
      </p>
      <p className={styles.p}>
        LinkedIn:{" "}
        <a className={styles.link} href={view.linkedinUrl} target="_blank" rel="noreferrer">
          {view.linkedinUrl}
        </a>
      </p>
      <p className={styles.p}>
        Phone:{" "}
        <a className={styles.link} href={`tel:${view.phone.replace(/[^0-9+]/g, "")}`}>
          {view.phone}
        </a>
      </p>
    </div>
  );
}

function cryptoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `id_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}


