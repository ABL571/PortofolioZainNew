import { useEffect, useRef } from 'react';
import { EDUCATION } from '../portfolio/education';
import { EXPERIENCES } from '../portfolio/experience';
import { OWNER_PROFILE } from '../portfolio/profile';
import { PROJECTS } from '../portfolio/projects';
import { SKILL_GROUPS } from '../portfolio/skills';
import { useTerminalStore } from '../store/useTerminalStore';

export function PrintableCvModal() {
  const open = useTerminalStore((s) => s.printCvOpen);
  const setOpen = useTerminalStore((s) => s.setPrintCvOpen);
  const printBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (open) {
      printBtnRef.current?.focus();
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
      className="cv-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Printable ATS Curriculum Vitae"
      data-testid="printable-cv-modal"
    >
      <div className="cv-toolbar no-print">
        <span className="c-blue">ATS-Clean Curriculum Vitae — {OWNER_PROFILE.fullName}</span>
        <div className="cv-toolbar-actions">
          <button
            ref={printBtnRef}
            type="button"
            className="tb-btn"
            onClick={() => window.print()}
          >
            Print / Save as PDF
          </button>
          <button type="button" className="tb-btn" onClick={() => setOpen(false)}>
            Close (Esc)
          </button>
        </div>
      </div>

      <article className="cv-sheet">
        <header className="cv-head">
          <h1>{OWNER_PROFILE.fullName}</h1>
          <div className="cv-role">{OWNER_PROFILE.positioning}</div>
          <div className="cv-contact-line">
            <span>{OWNER_PROFILE.location}</span>
            <span>·</span>
            <span>{OWNER_PROFILE.email}</span>
            <span>·</span>
            <span>{OWNER_PROFILE.githubUrl}</span>
            <span>·</span>
            <span>{OWNER_PROFILE.linkedinUrl}</span>
          </div>
        </header>

        <section className="cv-section">
          <h2>Summary</h2>
          <p>{OWNER_PROFILE.summary}</p>
        </section>

        <section className="cv-section">
          <h2>Experience</h2>
          {EXPERIENCES.map((exp) => (
            <div key={exp.id} className="cv-item">
              <div className="cv-item-head">
                <strong>
                  {exp.position} — {exp.company}
                </strong>
                <span>
                  {exp.period} | {exp.location}
                </span>
              </div>
              <ul>
                {exp.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              {exp.exposure && (
                <p className="cv-sub">Technology exposure: {exp.exposure.join(', ')}</p>
              )}
              {exp.teachingTechnologies && (
                <p className="cv-sub">
                  Teaching technologies: {exp.teachingTechnologies.join(', ')}
                </p>
              )}
            </div>
          ))}
        </section>

        <section className="cv-section">
          <h2>Featured Projects</h2>
          {PROJECTS.map((proj) => (
            <div key={proj.id} className="cv-item">
              <div className="cv-item-head">
                <strong>{proj.name}</strong>
                <span>{proj.category}</span>
              </div>
              <p>{proj.shortOverview}</p>
              {proj.ownerContribution && <p className="cv-sub">{proj.ownerContribution}</p>}
            </div>
          ))}
        </section>

        <section className="cv-section">
          <h2>Education</h2>
          {EDUCATION.map((ed) => (
            <div key={ed.id} className="cv-item">
              <div className="cv-item-head">
                <strong>
                  {ed.degree} — {ed.institution}
                </strong>
                <span>Enrolled {ed.enrollmentYear}</span>
              </div>
              <p className="cv-sub">Academic focus: {ed.academicFocus.join(', ')}</p>
            </div>
          ))}
        </section>

        <section className="cv-section">
          <h2>Technical Skills</h2>
          {SKILL_GROUPS.map((g) => (
            <p key={g.id} className="cv-skill-line">
              <strong>{g.title}:</strong> {g.items.map((i) => i.name).join(', ')}
            </p>
          ))}
        </section>
      </article>
    </div>
  );
}
