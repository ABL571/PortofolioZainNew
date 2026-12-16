import { useEffect, useRef } from 'react';
import { EDUCATION } from '../portfolio/education';
import { EXPERIENCES } from '../portfolio/experience';
import { OWNER_PROFILE } from '../portfolio/profile';
import { PROJECTS } from '../portfolio/projects';
import { SKILL_GROUPS } from '../portfolio/skills';
import { useTerminalStore } from '../store/useTerminalStore';

export function AccessiblePortfolioModal() {
  const open = useTerminalStore((s) => s.accessibleViewOpen);
  const setOpen = useTerminalStore((s) => s.setAccessibleViewOpen);
  const openViewer = useTerminalStore((s) => s.openViewer);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div
      className="accessible-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Accessible plain-text portfolio view"
    >
      <div className="accessible-doc">
        <div className="accessible-header">
          <div>
            <h1>{OWNER_PROFILE.fullName}</h1>
            <p>{OWNER_PROFILE.positioning}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="tb-btn"
            onClick={() => setOpen(false)}
          >
            Return to Terminal (Esc)
          </button>
        </div>

        <section aria-labelledby="acc-about">
          <h2 id="acc-about">Profile</h2>
          <p>{OWNER_PROFILE.summary}</p>
          <p>
            Location: {OWNER_PROFILE.location} | Preferred ecosystem:{' '}
            {OWNER_PROFILE.preferredEcosystem}
          </p>
        </section>

        <section aria-labelledby="acc-exp">
          <h2 id="acc-exp">Employment Experience</h2>
          {EXPERIENCES.map((exp) => (
            <article key={exp.id} className="acc-entry">
              <h3>
                {exp.position} — {exp.company}
              </h3>
              <p className="acc-meta">
                {exp.period} | {exp.location}
              </p>
              <ul>
                {exp.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              {exp.exposure && <p>Exposure: {exp.exposure.join(', ')}</p>}
              {exp.teachingTechnologies && (
                <p>Teaching technologies: {exp.teachingTechnologies.join(', ')}</p>
              )}
              {exp.contextNote && <p>{exp.contextNote}</p>}
            </article>
          ))}
        </section>

        <section aria-labelledby="acc-edu">
          <h2 id="acc-edu">Education</h2>
          {EDUCATION.map((ed) => (
            <article key={ed.id} className="acc-entry">
              <h3>
                {ed.institution} — {ed.degree}
              </h3>
              <p className="acc-meta">Enrolled {ed.enrollmentYear}</p>
              <ul>
                {ed.academicFocus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section aria-labelledby="acc-proj">
          <h2 id="acc-proj">Featured Projects</h2>
          {PROJECTS.map((proj) => (
            <article key={proj.id} className="acc-entry">
              <h3>
                {proj.name} ({proj.category})
              </h3>
              <p className="acc-meta">Status: {proj.status}</p>
              <p>{proj.shortOverview}</p>
              <p>{proj.businessContext}</p>
              <ul>
                {proj.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {proj.modules && (
                <div>
                  <h4>Modules</h4>
                  <ul>
                    {proj.modules.map((m) => (
                      <li key={m.id}>
                        <strong>{m.name}</strong> ({m.category}): {m.description} [{m.status}]
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {proj.screenshots.length > 0 && (
                <p>
                  <button
                    type="button"
                    className="tb-btn"
                    onClick={() => openViewer(proj.screenshots, 0)}
                  >
                    View Sanitized Screenshots ({proj.screenshots.length})
                  </button>
                </p>
              )}
            </article>
          ))}
        </section>

        <section aria-labelledby="acc-skills">
          <h2 id="acc-skills">Technical Skills</h2>
          {SKILL_GROUPS.map((g) => (
            <div key={g.id} className="acc-entry">
              <h3>{g.title}</h3>
              <ul>
                {g.items.map((item) => (
                  <li key={item.name}>
                    {item.name} — {item.context}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section aria-labelledby="acc-contact">
          <h2 id="acc-contact">Contact</h2>
          <ul>
            <li>
              Email: <a href={`mailto:${OWNER_PROFILE.email}`}>{OWNER_PROFILE.email}</a>
            </li>
            <li>
              GitHub:{' '}
              <a href={OWNER_PROFILE.githubUrl} target="_blank" rel="noreferrer">
                {OWNER_PROFILE.githubUrl}
              </a>
            </li>
            <li>
              LinkedIn:{' '}
              <a href={OWNER_PROFILE.linkedinUrl} target="_blank" rel="noreferrer">
                {OWNER_PROFILE.linkedinUrl}
              </a>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
