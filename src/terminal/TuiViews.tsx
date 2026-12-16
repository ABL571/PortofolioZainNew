import { EDUCATION } from '../portfolio/education';
import { EXPERIENCES } from '../portfolio/experience';
import { OWNER_PROFILE } from '../portfolio/profile';
import { findProjectById, PROJECTS } from '../portfolio/projects';
import { SKILL_GROUPS } from '../portfolio/skills';
import type { ShellType, TuiViewPayload } from '../shell/types';
import {
  ArchitectureTui,
  DirListTui,
  ErpPipelineTui,
  MailComposerTui,
  SearchResultsTui,
  TourTui,
} from './InteractiveTuiViews';

interface TuiProps {
  onRunCommand: (cmd: string) => void;
  onCopyText?: (label: string, text: string) => void;
}

const ASCII_MONOGRAM = [
  '  ██████╗  ███████╗',
  ' ██╔═══██╗ ╚══███╔╝',
  ' ████████║   ███╔╝ ',
  ' ██╔═══██║  ███╔╝  ',
  ' ██║   ██║ ███████╗',
  ' ╚═╝   ╚═╝ ╚══════╝',
].join('\n');

export function WelcomeBanner({
  shell,
  onRunCommand,
}: {
  shell: ShellType;
  onRunCommand: (cmd: string) => void;
}) {
  const quickRows = [
    { cmd: 'tour', desc: 'Guided 5-step interactive walkthrough for recruiters' },
    { cmd: 'about', desc: 'Profile summary, location & .NET ecosystem focus' },
    { cmd: 'experience', desc: 'PT Mustika Jaya Lestari, PT TRUST, Logistics & KodeKiddo' },
    { cmd: 'projects', desc: 'ShowroomOS (5 modules), HuniRasa ERP, Cloom, AI Reporting' },
    { cmd: 'pipeline', desc: 'Interactive 6-stage Kemudi ERP vehicle pipeline simulator' },
    { cmd: 'architecture showroom-os', desc: 'Interactive system architecture diagram (Hub -> ERP/CRM/HRIS/WMS)' },
    { cmd: 'gallery showroom-os', desc: 'Open sanitized enterprise application screenshots' },
    { cmd: 'resume --print', desc: 'Generate ATS-clean printable CV (Save as PDF)' },
    { cmd: 'help', desc: 'Full Bash & PowerShell command manual' },
  ];

  return (
    <div className="tui-welcome">
      <div className="tui-hero-grid">
        <pre className="tui-ascii" aria-hidden="true">
          {ASCII_MONOGRAM}
        </pre>

        <div className="tui-identity">
          <div className="tui-identity-title">
            <span className="c-bold">{OWNER_PROFILE.fullName}</span>
            <span className="tui-sep">/</span>
            <span className="c-blue">Software Engineer</span>
          </div>
          <div className="tui-identity-sub">
            Enterprise Systems &amp; Full-Stack Development
          </div>
          <div className="tui-kv-compact">
            <div>
              <span className="tui-k">Host</span>
              <span className="tui-v">zain@portfolio</span>
            </div>
            <div>
              <span className="tui-k">Shell</span>
              <span className="tui-v c-green">{shell}</span>
            </div>
            <div>
              <span className="tui-k">Session</span>
              <span className="tui-v">interactive</span>
            </div>
            <div>
              <span className="tui-k">Education</span>
              <span className="tui-v">BINUS University (CS)</span>
            </div>
            <div>
              <span className="tui-k">Focus</span>
              <span className="tui-v">.NET · ERP · CRM · HRIS · WMS</span>
            </div>
            <div>
              <span className="tui-k">Location</span>
              <span className="tui-v">{OWNER_PROFILE.location}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="tui-frame">
        <div className="tui-frame-label">
          <span>QUICK START</span>
          <span className="tui-frame-hint">
            Type &apos;help&apos; to get started. Tab to complete · Ctrl+K for commands
          </span>
        </div>
        <div className="tui-cmd-list">
          {quickRows.map((row) => (
            <button
              key={row.cmd}
              type="button"
              className="tui-cmd-row"
              onClick={() => onRunCommand(row.cmd)}
            >
              <span className="tui-cmd-prompt">$</span>
              <span className="tui-cmd-name">{row.cmd}</span>
              <span className="tui-cmd-desc">{row.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TuiViewRenderer({
  view,
  onRunCommand,
  onCopyText,
}: {
  view: TuiViewPayload;
  onRunCommand: (cmd: string) => void;
  onCopyText?: (label: string, text: string) => void;
}) {
  switch (view.kind) {
    case 'about':
      return <AboutTui onRunCommand={onRunCommand} />;
    case 'experience':
      return <ExperienceTui onRunCommand={onRunCommand} />;
    case 'education':
      return <EducationTui />;
    case 'skills':
      return <SkillsTui />;
    case 'contact':
      return <ContactTui onRunCommand={onRunCommand} onCopyText={onCopyText} />;
    case 'projects-list':
      return <ProjectsListTui onRunCommand={onRunCommand} />;
    case 'project-detail':
      return (
        <ProjectDetailTui
          projectId={view.projectId}
          onRunCommand={onRunCommand}
          onCopyText={onCopyText}
        />
      );
    case 'fastfetch':
      return <FastfetchTui shell={view.shell} />;
    case 'help':
      return <HelpTui shell={view.shell} onRunCommand={onRunCommand} />;
    case 'tour':
      return (
        <TourTui
          initialStep={view.initialStep}
          onRunCommand={onRunCommand}
          onCopyText={onCopyText}
        />
      );
    case 'dir-list':
      return (
        <DirListTui
          targetPath={view.targetPath}
          shell={view.shell}
          items={view.items}
          onRunCommand={onRunCommand}
        />
      );
    case 'architecture':
      return <ArchitectureTui target={view.target} onRunCommand={onRunCommand} />;
    case 'pipeline':
      return <ErpPipelineTui onRunCommand={onRunCommand} />;
    case 'search-results':
      return (
        <SearchResultsTui
          query={view.query}
          hits={view.hits}
          onRunCommand={onRunCommand}
        />
      );
    case 'mail':
      return (
        <MailComposerTui
          initialSubject={view.initialSubject}
          onCopyText={onCopyText}
        />
      );
  }
}

function AboutTui({ onRunCommand }: TuiProps) {
  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>PROFILE</span>
        <span className="tui-frame-hint">{OWNER_PROFILE.positioning}</span>
      </div>
      <div className="tui-body">
        <div className="tui-kv-grid">
          <span className="tui-k">Full Name</span>
          <span className="tui-v c-bold">
            {OWNER_PROFILE.fullName} ({OWNER_PROFILE.preferredName})
          </span>
          <span className="tui-k">Location</span>
          <span className="tui-v">
            {OWNER_PROFILE.location} ({OWNER_PROFILE.nationality})
          </span>
          <span className="tui-k">Education</span>
          <span className="tui-v">
            {OWNER_PROFILE.education}, {OWNER_PROFILE.university}
          </span>
          <span className="tui-k">Preferred Stack</span>
          <span className="tui-v c-green">{OWNER_PROFILE.preferredEcosystem}</span>
        </div>
        <p className="tui-para">{OWNER_PROFILE.summary}</p>
        <div className="tui-footer-actions">
          <span className="tui-muted">Next:</span>
          <button type="button" className="tui-chip" onClick={() => onRunCommand('experience')}>
            experience
          </button>
          <button type="button" className="tui-chip" onClick={() => onRunCommand('projects')}>
            projects
          </button>
          <button type="button" className="tui-chip" onClick={() => onRunCommand('skills')}>
            skills
          </button>
        </div>
      </div>
    </div>
  );
}

function ExperienceTui({ onRunCommand }: TuiProps) {
  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>EMPLOYMENT EXPERIENCE</span>
        <span className="tui-frame-hint">{EXPERIENCES.length} roles</span>
      </div>
      <div className="tui-timeline">
        {EXPERIENCES.map((exp) => (
          <div key={exp.id} className="tui-tl-item">
            <div className="tui-tl-head">
              <div>
                <span className="c-green c-bold">{exp.company}</span>
                <span className="tui-sep">—</span>
                <span className="c-bold">{exp.position}</span>
              </div>
              <span className="tui-muted">
                {exp.period} · {exp.location}
              </span>
            </div>
            <ul className="tui-list">
              {exp.responsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {exp.exposure && (
              <div className="tui-meta-row">
                <span className="tui-k">Exposure:</span>
                <span>{exp.exposure.join(' · ')}</span>
              </div>
            )}
            {exp.teachingTechnologies && (
              <div className="tui-meta-row">
                <span className="tui-k">Teaching:</span>
                <span>{exp.teachingTechnologies.join(' · ')}</span>
              </div>
            )}
            {exp.relatedProjectIds && (
              <div className="tui-meta-row">
                <span className="tui-k">Related:</span>
                {exp.relatedProjectIds.map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    className="tui-chip"
                    onClick={() => onRunCommand(`projects show ${pid}`)}
                  >
                    projects show {pid}
                  </button>
                ))}
              </div>
            )}
            {exp.contextNote && <div className="tui-note">{exp.contextNote}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function EducationTui() {
  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>EDUCATION</span>
      </div>
      <div className="tui-body">
        {EDUCATION.map((ed) => (
          <div key={ed.id}>
            <div className="tui-tl-head">
              <span className="c-blue c-bold">{ed.institution}</span>
              <span className="tui-muted">Enrolled {ed.enrollmentYear}</span>
            </div>
            <div className="tui-subline">{ed.degree}</div>
            <ul className="tui-list">
              {ed.academicFocus.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkillsTui() {
  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>TECHNICAL SKILLS</span>
        <span className="tui-frame-hint">grouped by professional context</span>
      </div>
      <div className="tui-body tui-stack">
        {SKILL_GROUPS.map((g) => (
          <div key={g.id} className="tui-skill-group">
            <div className="tui-section-title">▸ {g.title}</div>
            <div className="tui-skill-grid">
              {g.items.map((item) => (
                <div key={item.name} className="tui-skill-row">
                  <span className="c-green">{item.name}</span>
                  <span className="tui-muted">{item.context}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectsListTui({ onRunCommand }: TuiProps) {
  const shortCat: Record<string, string> = {
    'showroom-os': 'Enterprise Automotive',
    'hunirasa-erp': 'Enterprise ERP',
    cloom: 'Manufacturing Systems',
    'citizen-reporting-ai': 'AI Application',
  };

  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>FEATURED PROJECTS</span>
        <span className="tui-frame-hint">click a row or run projects show &lt;id&gt;</span>
      </div>
      <div className="scrollx">
        <table className="tui-table">
          <thead>
            <tr>
              <th>NAME</th>
              <th>CATEGORY</th>
              <th>MEDIA</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {PROJECTS.map((p) => (
              <tr key={p.id}>
                <td>
                  <button
                    type="button"
                    className="inline-cmd-link c-blue c-bold"
                    onClick={() => onRunCommand(`projects show ${p.id}`)}
                  >
                    {p.id}
                  </button>
                </td>
                <td>{shortCat[p.id] ?? p.category}</td>
                <td className="tui-muted">
                  {p.screenshots.length > 0
                    ? `${p.screenshots.length} sanitized image(s)`
                    : 'text case study'}
                </td>
                <td className="tui-actions-cell">
                  <button
                    type="button"
                    className="tui-chip"
                    onClick={() => onRunCommand(`projects show ${p.id}`)}
                  >
                    show
                  </button>
                  {p.screenshots.length > 0 && (
                    <button
                      type="button"
                      className="tui-chip"
                      onClick={() => onRunCommand(`gallery ${p.id}`)}
                    >
                      gallery
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProjectDetailTui({
  projectId,
  onRunCommand,
  onCopyText,
}: {
  projectId: string;
  onRunCommand: (cmd: string) => void;
  onCopyText?: (label: string, text: string) => void;
}) {
  const project = findProjectById(projectId);
  if (!project) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?cmd=${encodeURIComponent(`projects show ${project.id}`)}`
      : `/?cmd=projects%20show%20${project.id}`;

  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>CASE STUDY :: {project.name.toUpperCase()}</span>
        <span className="tui-frame-hint">{project.category}</span>
      </div>
      <div className="tui-body tui-stack">
        <div className="tui-kv-grid">
          <span className="tui-k">Project ID</span>
          <span className="tui-v c-blue">{project.id}</span>
          {project.organization && (
            <>
              <span className="tui-k">Organization</span>
              <span className="tui-v">{project.organization}</span>
            </>
          )}
          <span className="tui-k">Status</span>
          <span className="tui-v c-yellow">{project.status}</span>
        </div>

        <p className="tui-para">{project.shortOverview}</p>
        <p className="tui-para tui-muted">{project.businessContext}</p>

        <div>
          <div className="tui-section-title">▸ Capabilities &amp; Features</div>
          <ul className="tui-list">
            {project.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>

        {project.ownerContribution && (
          <div>
            <div className="tui-section-title">▸ Contribution</div>
            <p className="tui-para">{project.ownerContribution}</p>
          </div>
        )}

        {project.modules && (
          <div>
            <div className="tui-section-title">▸ Modules ({project.modules.length})</div>
            <div className="tui-module-list">
              {project.modules.map((m) => (
                <div key={m.id} className="tui-module-box">
                  <div className="tui-tl-head">
                    <span>
                      <span className="c-green c-bold">{m.id}</span>
                      <span className="tui-sep">·</span>
                      <span className="c-bold">{m.name}</span>
                      <span className="tui-sep">—</span>
                      <span className="tui-muted">{m.category}</span>
                    </span>
                    <span className="tui-muted">{m.status}</span>
                  </div>
                  <p className="tui-para-sm">{m.description}</p>
                  {m.workflowPipeline && (
                    <div className="tui-pipeline">
                      {m.workflowPipeline.map((stage, i) => (
                        <span key={stage} className="tui-stage">
                          {stage}
                          {i < m.workflowPipeline!.length - 1 && (
                            <span className="tui-arrow"> → </span>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.screenshots.length > 0 && (
                    <div className="tui-footer-actions">
                      {m.screenshots.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="tui-chip"
                          onClick={() => onRunCommand(`open ${s.vfsPath}`)}
                        >
                          open {s.filename}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {project.screenshots.length > 0 && (
          <div className="tui-footer-actions">
            <span className="tui-muted">Actions:</span>
            <button
              type="button"
              className="tui-chip"
              onClick={() => onRunCommand(`gallery ${project.id}`)}
            >
              gallery {project.id} ({project.screenshots.length})
            </button>
            {(project.id === 'showroom-os' || project.id === 'cloom') && (
              <button
                type="button"
                className="tui-chip"
                onClick={() => onRunCommand(`architecture ${project.id}`)}
              >
                architecture
              </button>
            )}
            {project.id === 'showroom-os' && (
              <button
                type="button"
                className="tui-chip"
                onClick={() => onRunCommand('pipeline')}
              >
                ERP pipeline simulator
              </button>
            )}
            <button
              type="button"
              className="tui-chip"
              onClick={() => onCopyText?.(`${project.name} link`, shareUrl)}
            >
              copy share link
            </button>
          </div>
        )}

        {project.screenshots.length === 0 && (
          <div className="tui-footer-actions">
            <button
              type="button"
              className="tui-chip"
              onClick={() => onCopyText?.(`${project.name} link`, shareUrl)}
            >
              copy share link
            </button>
          </div>
        )}

        {project.documentation && project.documentation.length > 0 && (
          <div className="tui-footer-actions">
            <span className="tui-muted">Docs:</span>
            {project.documentation.map((d) => (
              <button
                key={d.filename}
                type="button"
                className="tui-chip"
                onClick={() =>
                  onRunCommand(`cat /home/zain/projects/${project.id}/documentation/${d.filename}`)
                }
              >
                cat {d.filename}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ContactTui({ onRunCommand, onCopyText }: TuiProps) {
  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>CONTACT</span>
        <span className="tui-frame-hint">click to copy or open directly</span>
      </div>
      <div className="tui-body tui-stack">
        <div className="tui-kv-grid">
          <span className="tui-k">Email</span>
          <a href={`mailto:${OWNER_PROFILE.email}`}>{OWNER_PROFILE.email}</a>
          <span className="tui-k">GitHub</span>
          <a href={OWNER_PROFILE.githubUrl} target="_blank" rel="noopener noreferrer">
            {OWNER_PROFILE.githubUrl}
          </a>
          <span className="tui-k">LinkedIn</span>
          <a href={OWNER_PROFILE.linkedinUrl} target="_blank" rel="noopener noreferrer">
            {OWNER_PROFILE.linkedinUrl}
          </a>
        </div>
        <div className="tui-footer-actions">
          <button
            type="button"
            className="tui-chip"
            onClick={() =>
              onCopyText ? onCopyText('email', OWNER_PROFILE.email) : onRunCommand('copy email')
            }
          >
            copy email
          </button>
          <button type="button" className="tui-chip" onClick={() => onRunCommand('mail')}>
            compose email
          </button>
          <button type="button" className="tui-chip" onClick={() => onRunCommand('resume --print')}>
            print / save PDF CV
          </button>
        </div>
      </div>
    </div>
  );
}

function FastfetchTui({ shell }: { shell: ShellType }) {
  return (
    <div className="tui-hero-grid">
      <pre className="tui-ascii" aria-hidden="true">
        {ASCII_MONOGRAM}
      </pre>
      <div className="tui-kv-grid">
        <span className="tui-k">User</span>
        <span className="tui-v c-blue c-bold">zain@portfolio</span>
        <span className="tui-k">Name</span>
        <span className="tui-v">{OWNER_PROFILE.fullName}</span>
        <span className="tui-k">Education</span>
        <span className="tui-v">
          {OWNER_PROFILE.university} ({OWNER_PROFILE.education})
        </span>
        <span className="tui-k">Focus</span>
        <span className="tui-v">Enterprise Software Engineering</span>
        <span className="tui-k">Ecosystem</span>
        <span className="tui-v c-green">{OWNER_PROFILE.preferredEcosystem}</span>
        <span className="tui-k">Shell</span>
        <span className="tui-v">{shell === 'bash' ? 'Bash' : 'PowerShell'}</span>
        <span className="tui-k">Environment</span>
        <span className="tui-v">Browser Virtual Terminal</span>
      </div>
    </div>
  );
}

function HelpTui({ shell, onRunCommand }: { shell: ShellType; onRunCommand: (cmd: string) => void }) {
  const portfolioCmds = [
    ['tour', 'Guided 5-step interactive walkthrough for recruiters'],
    ['about', 'Owner profile and summary'],
    ['experience', 'Employment history'],
    ['projects', 'List featured projects'],
    ['projects show <id>', 'Open full project case study'],
    ['architecture <id>', 'Interactive system diagram (showroom-os | cloom)'],
    ['pipeline', 'Interactive 6-stage Kemudi ERP vehicle pipeline simulator'],
    ['search <keyword>', 'Full-text search across portfolio (alias: rg)'],
    ['gallery <id>', 'View sanitized project screenshots'],
    ['open <path>', 'Open an image by VFS path'],
    ['skills / education', 'Technical skills and BINUS University background'],
    ['contact / mail / copy email', 'Links, email composer & 1-click clipboard copy'],
    ['resume --print', 'Open ATS-clean printable CV (Save as PDF)'],
  ];

  const shellCmds =
    shell === 'bash'
      ? [
          ['ls [-la|-lh] / tree / find', 'Browse virtual filesystem'],
          ['cd [dir|~|-] / pwd', 'Navigate directories'],
          ['cat / head / tail / grep', 'Read and search files'],
          ['wc / sort / uniq / file', 'Process text and inspect files'],
          ['mkdir / touch / cp / mv / rm', 'Writable sandbox inside ~/workspace'],
          ['nano <workspace-file>', 'Edit virtual files'],
          ['theme / sound / scanlines', 'Customize terminal appearance & audio'],
          ['pwsh', 'Switch active tab to PowerShell'],
        ]
      : [
          ['Get-ChildItem (ls, dir)', 'List directory items (object output)'],
          ['Set-Location (cd) / Get-Location', 'Navigate Windows-style paths'],
          ['Get-Content (cat) / Select-String', 'Read and search files'],
          ['Where-Object / Sort-Object / Measure-Object', 'Object pipeline processing'],
          ['New-Item / Copy-Item / Move-Item / Remove-Item', 'Writable sandbox in .\\workspace'],
          ['Invoke-Item (ii)', 'Open sanitized project screenshots'],
          ['theme / sound / scanlines', 'Customize terminal appearance & audio'],
          ['bash', 'Switch active tab to Bash'],
        ];

  return (
    <div className="tui-frame">
      <div className="tui-frame-label">
        <span>MANUAL :: {shell.toUpperCase()}</span>
        <span className="tui-frame-hint">pipes (|), redirection (&gt; &gt;&gt;), chaining (&amp;&amp; || ;) supported</span>
      </div>
      <div className="tui-body tui-stack">
        <div>
          <div className="tui-section-title">▸ Portfolio Utilities (click to run)</div>
          <div className="tui-cmd-list">
            {portfolioCmds.map(([cmd, desc]) => (
              <div key={cmd} className="tui-help-row">
                <button
                  type="button"
                  className="inline-cmd-link c-blue"
                  onClick={() => {
                    if (!cmd.includes('<') && !cmd.includes('/')) onRunCommand(cmd);
                  }}
                >
                  {cmd}
                </button>
                <span className="tui-muted">{desc}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="tui-section-title">▸ Native {shell === 'bash' ? 'Bash' : 'PowerShell'} Commands</div>
          <div className="tui-cmd-list">
            {shellCmds.map(([cmd, desc]) => (
              <div key={cmd} className="tui-help-row">
                <span className="c-green">{cmd}</span>
                <span className="tui-muted">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
