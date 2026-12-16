import { useState } from 'react';
import { EDUCATION } from '../portfolio/education';
import { EXPERIENCES } from '../portfolio/experience';
import { OWNER_PROFILE } from '../portfolio/profile';
import { PROJECTS } from '../portfolio/projects';
import { SKILL_GROUPS } from '../portfolio/skills';
import type { DirListItem, SearchHit, ShellType } from '../shell/types';
import { formatHumanSize } from '../shell/bash/bashHelpers';
import { posixToWindowsPath } from '../filesystem/PathResolver';

interface CommonTuiProps {
  onRunCommand: (cmd: string) => void;
  onCopyText?: (label: string, text: string) => void;
}

/* ---------- #1 Guided Recruiter Tour ---------- */
export function TourTui({
  initialStep,
  onRunCommand,
  onCopyText,
}: CommonTuiProps & { initialStep: number }) {
  const [step, setStep] = useState(Math.min(4, Math.max(0, initialStep)));
  const total = 5;

  const showroom = PROJECTS.find((p) => p.id === 'showroom-os')!;
  const cloom = PROJECTS.find((p) => p.id === 'cloom')!;

  return (
    <div className="tui-frame" data-testid="tour-tui">
      <div className="tui-frame-label">
        <span>GUIDED TOUR :: STEP {step + 1} / {total}</span>
        <span className="tui-frame-hint">Recruiter walkthrough · click Next or run any command</span>
      </div>

      <div className="tui-tour-progress">
        {['Profile', 'Experience', 'ShowroomOS', 'Cloom & AI', 'Contact & CV'].map((lbl, idx) => (
          <button
            key={lbl}
            type="button"
            className={`tui-tour-tab ${idx === step ? 'is-active' : ''}`}
            onClick={() => setStep(idx)}
          >
            {idx + 1}. {lbl}
          </button>
        ))}
      </div>

      <div className="tui-body tui-stack">
        {step === 0 && (
          <>
            <div className="tui-section-title">▸ 1. {OWNER_PROFILE.fullName} ({OWNER_PROFILE.preferredName})</div>
            <p className="tui-para">{OWNER_PROFILE.positioning}</p>
            <p className="tui-para tui-muted">{OWNER_PROFILE.summary}</p>
            <div className="tui-kv-grid">
              <span className="tui-k">Location</span>
              <span className="tui-v">{OWNER_PROFILE.location}</span>
              <span className="tui-k">Education</span>
              <span className="tui-v">{OWNER_PROFILE.education}, {OWNER_PROFILE.university}</span>
              <span className="tui-k">Preferred Stack</span>
              <span className="tui-v c-green">{OWNER_PROFILE.preferredEcosystem}</span>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="tui-section-title">▸ 2. Employment History</div>
            <div className="tui-stack">
              {EXPERIENCES.map((e) => (
                <div key={e.id} className="tui-tl-item">
                  <div className="tui-tl-head">
                    <span>
                      <span className="c-green c-bold">{e.company}</span>
                      <span className="tui-sep">—</span>
                      <span>{e.position}</span>
                    </span>
                    <span className="tui-muted">{e.period}</span>
                  </div>
                  <div className="tui-para-sm tui-muted">{e.responsibilities[0]}</div>
                </div>
              ))}
            </div>
            <div className="tui-footer-actions">
              <button type="button" className="tui-chip" onClick={() => onRunCommand('experience')}>
                open full experience
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="tui-section-title">▸ 3. Featured Ecosystem: {showroom.name}</div>
            <p className="tui-para">{showroom.shortOverview}</p>
            <p className="tui-para-sm tui-muted">
              5 integrated modules: Showroom Hub (OIDC), Kemudi ERP (VIN Pipeline SL01–SL06), Showroom CRM, Showroom HRIS, and Showroom WMS (interface pending verification).
            </p>
            <div className="tui-footer-actions">
              <button type="button" className="tui-chip" onClick={() => onRunCommand('gallery showroom-os')}>
                view sanitized screenshots ({showroom.screenshots.length})
              </button>
              <button type="button" className="tui-chip" onClick={() => onRunCommand('architecture showroom-os')}>
                architecture diagram
              </button>
              <button type="button" className="tui-chip" onClick={() => onRunCommand('pipeline')}>
                try ERP pipeline simulator
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="tui-section-title">▸ 4. Manufacturing &amp; Academic Systems</div>
            <div className="tui-module-box">
              <div className="c-green c-bold">{cloom.name} (PT TRUST)</div>
              <p className="tui-para-sm">{cloom.shortOverview}</p>
              <div className="tui-footer-actions">
                <button type="button" className="tui-chip" onClick={() => onRunCommand('gallery cloom')}>
                  open cloom screenshot
                </button>
                <button type="button" className="tui-chip" onClick={() => onRunCommand('projects show cloom')}>
                  full case study
                </button>
              </div>
            </div>
            <div className="tui-module-box">
              <div className="c-blue c-bold">HuniRasa ERP &amp; AI Citizen Reporting System</div>
              <p className="tui-para-sm tui-muted">
                Centralized ERP application plus web/mobile citizen reporting project with AI speech-to-text, automatic summarization, UAT, and UEQ evaluation.
              </p>
              <div className="tui-footer-actions">
                <button type="button" className="tui-chip" onClick={() => onRunCommand('projects show hunirasa-erp')}>
                  hunirasa-erp
                </button>
                <button type="button" className="tui-chip" onClick={() => onRunCommand('projects show citizen-reporting-ai')}>
                  citizen-reporting-ai
                </button>
              </div>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="tui-section-title">▸ 5. Skills, Education &amp; Direct Contact</div>
            <div className="tui-kv-grid">
              <span className="tui-k">Core Domains</span>
              <span className="tui-v">ERP · CRM · HRIS · WMS · Manufacturing Systems</span>
              <span className="tui-k">Stack</span>
              <span className="tui-v">{SKILL_GROUPS[0].items.map((i) => i.name).join(' · ')}</span>
              <span className="tui-k">University</span>
              <span className="tui-v">{EDUCATION[0].institution} — {EDUCATION[0].degree}</span>
              <span className="tui-k">Email</span>
              <span className="tui-v c-blue">{OWNER_PROFILE.email}</span>
            </div>
            <div className="tui-footer-actions">
              <button
                type="button"
                className="tui-chip"
                onClick={() =>
                  onCopyText
                    ? onCopyText('email', OWNER_PROFILE.email)
                    : onRunCommand('copy email')
                }
              >
                copy email
              </button>
              <button type="button" className="tui-chip" onClick={() => onRunCommand('resume --print')}>
                print / save PDF CV
              </button>
              <button type="button" className="tui-chip" onClick={() => onRunCommand('mail')}>
                compose email
              </button>
              <button type="button" className="tui-chip" onClick={() => onRunCommand('github')}>
                open GitHub
              </button>
              <button type="button" className="tui-chip" onClick={() => onRunCommand('linkedin')}>
                open LinkedIn
              </button>
            </div>
          </>
        )}

        <div className="tui-tour-nav">
          <button
            type="button"
            className="tui-chip"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            ← Prev
          </button>
          <span className="tui-muted">Step {step + 1} of {total}</span>
          <button
            type="button"
            className="tui-chip"
            disabled={step === total - 1}
            onClick={() => setStep((s) => Math.min(total - 1, s + 1))}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- #2 Interactive Clickable ls / dir ---------- */
export function DirListTui({
  targetPath,
  shell,
  items,
  onRunCommand,
}: CommonTuiProps & {
  targetPath: string;
  shell: ShellType;
  items: DirListItem[];
}) {
  const displayPath = shell === 'powershell' ? posixToWindowsPath(targetPath) : targetPath;
  const segments = targetPath === '/' ? [] : targetPath.slice(1).split('/');

  const openItem = (item: DirListItem) => {
    if (item.type === 'dir') {
      const target = shell === 'powershell' ? posixToWindowsPath(item.fullPath) : item.fullPath;
      onRunCommand(`cd ${target}`);
    } else if (item.type === 'image') {
      const target = shell === 'powershell' ? posixToWindowsPath(item.fullPath) : item.fullPath;
      onRunCommand(`open ${target}`);
    } else {
      const target = shell === 'powershell' ? posixToWindowsPath(item.fullPath) : item.fullPath;
      onRunCommand(`cat ${target}`);
    }
  };

  return (
    <div className="tui-frame" data-testid="dir-list-tui">
      <div className="tui-frame-label">
        <span className="tui-breadcrumbs">
          <button
            type="button"
            className="inline-cmd-link c-blue"
            onClick={() => onRunCommand(shell === 'powershell' ? 'cd C:\\' : 'cd /')}
          >
            {shell === 'powershell' ? 'C:\\' : '/'}
          </button>
          {segments.map((seg, idx) => {
            const subPosix = '/' + segments.slice(0, idx + 1).join('/');
            const navTarget = shell === 'powershell' ? posixToWindowsPath(subPosix) : subPosix;
            return (
              <span key={subPosix}>
                <span className="tui-sep">/</span>
                <button
                  type="button"
                  className="inline-cmd-link c-blue"
                  onClick={() => onRunCommand(`cd ${navTarget}`)}
                >
                  {seg}
                </button>
              </span>
            );
          })}
        </span>
        <span className="tui-frame-hint">
          {items.length} item(s) · click to cd / cat / open ({displayPath})
        </span>
      </div>

      {items.length === 0 ? (
        <div className="tui-body tui-muted">(empty directory)</div>
      ) : (
        <div className="tui-dir-grid">
          {items.map((item) => (
            <button
              key={item.fullPath}
              type="button"
              className="tui-dir-entry"
              onClick={() => openItem(item)}
              title={
                item.type === 'dir'
                  ? `cd ${item.name}`
                  : item.type === 'image'
                    ? `open ${item.name} in viewer`
                    : `cat ${item.name}`
              }
            >
              <span
                className={
                  item.type === 'dir'
                    ? 'c-blue c-bold'
                    : item.type === 'image'
                      ? 'c-purple'
                      : 'c-fg'
                }
              >
                {item.type === 'dir' ? `${item.name}/` : item.name}
              </span>
              <span className="tui-dir-meta">
                {item.type === 'dir'
                  ? 'dir'
                  : item.type === 'image'
                    ? 'webp'
                    : formatHumanSize(item.size)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- #6 Interactive TUI System Architecture ---------- */
export function ArchitectureTui({
  target,
  onRunCommand,
}: CommonTuiProps & { target: 'showroom-os' | 'cloom' }) {
  return (
    <div className="tui-frame" data-testid="architecture-tui">
      <div className="tui-frame-label">
        <span>ARCHITECTURE :: {target === 'showroom-os' ? 'SHOWROOMOS ECOSYSTEM' : 'CLOOM MANUFACTURING (PT TRUST)'}</span>
        <span className="tui-frame-hint">click any module to inspect case study or screenshot</span>
      </div>

      <div className="tui-body tui-stack">
        <div className="tui-footer-actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className={`tui-chip ${target === 'showroom-os' ? 'is-selected-chip' : ''}`}
            onClick={() => onRunCommand('architecture showroom-os')}
          >
            ShowroomOS
          </button>
          <button
            type="button"
            className={`tui-chip ${target === 'cloom' ? 'is-selected-chip' : ''}`}
            onClick={() => onRunCommand('architecture cloom')}
          >
            Cloom (PT TRUST)
          </button>
        </div>

        {target === 'showroom-os' ? (
          <div className="tui-arch">
            <button
              type="button"
              className="tui-arch-root"
              onClick={() => onRunCommand('open /home/zain/projects/showroom-os/hub/screenshots/hub.webp')}
            >
              <div className="c-green c-bold">SHOWROOM HUB (Gateway &amp; Access Catalog)</div>
              <div className="tui-muted">Central application catalog · OIDC SSO interface · Staff access administration</div>
            </button>

            <div className="tui-arch-connector" aria-hidden="true">│</div>

            <div className="tui-arch-grid">
              <button
                type="button"
                className="tui-arch-node"
                onClick={() => onRunCommand('open /home/zain/projects/showroom-os/erp/screenshots/erp.webp')}
              >
                <div className="c-blue c-bold">Kemudi ERP</div>
                <div className="tui-para-sm tui-muted">Plant Control Tower, T-Codes, VIN SL01→SL06, Purchasing, Sales, Accounting</div>
                <span className="tui-node-tag">open erp.webp</span>
              </button>

              <button
                type="button"
                className="tui-arch-node"
                onClick={() => onRunCommand('open /home/zain/projects/showroom-os/crm/screenshots/crm.webp')}
              >
                <div className="c-blue c-bold">Showroom CRM</div>
                <div className="tui-para-sm tui-muted">Leads, Prospect Pipeline, Follow-up Tasks, Test-Drive Scheduling, Quotations</div>
                <span className="tui-node-tag">open crm.webp</span>
              </button>

              <button
                type="button"
                className="tui-arch-node"
                onClick={() => onRunCommand('open /home/zain/projects/showroom-os/hris/screenshots/hris.webp')}
              >
                <div className="c-blue c-bold">Showroom HRIS</div>
                <div className="tui-para-sm tui-muted">ESS Portal, Shift Readiness Matrix, Approval Queues, Payroll, SoD Compliance</div>
                <span className="tui-node-tag">open hris.webp</span>
              </button>

              <button
                type="button"
                className="tui-arch-node"
                onClick={() => onRunCommand('cat /home/zain/projects/showroom-os/wms/README.md')}
              >
                <div className="c-yellow c-bold">Showroom WMS</div>
                <div className="tui-para-sm tui-muted">Spare-part Racks/Bins, SKU/Barcode Search, Warehouse Theatre (pending verification)</div>
                <span className="tui-node-tag">cat wms/README.md</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="tui-arch">
            <button
              type="button"
              className="tui-arch-root"
              onClick={() => onRunCommand('open /home/zain/projects/cloom/screenshots/dashboard.webp')}
            >
              <div className="c-green c-bold">DASHBOARD KASIE CLOOM — PT TRUST</div>
              <div className="tui-muted">Unified weaving floor operational dashboard connecting production, QC, maintenance &amp; workforce</div>
            </button>

            <div className="tui-arch-connector" aria-hidden="true">│</div>

            <div className="tui-arch-grid">
              <div className="tui-arch-node is-static">
                <div className="c-blue c-bold">Production &amp; Efficiency</div>
                <div className="tui-para-sm tui-muted">Machine efficiency monitoring, loom output tracking, active shifts &amp; date filtering</div>
              </div>
              <div className="tui-arch-node is-static">
                <div className="c-blue c-bold">Quality &amp; Maintenance</div>
                <div className="tui-para-sm tui-muted">Operator recapitulation, QC finding recapitulation, preventive &amp; corrective maintenance</div>
              </div>
              <div className="tui-arch-node is-static">
                <div className="c-blue c-bold">Master Data</div>
                <div className="tui-para-sm tui-muted">Machine registry, weaving parameters, shift calendars &amp; operational references</div>
              </div>
              <div className="tui-arch-node is-static">
                <div className="c-blue c-bold">Workforce &amp; HRD</div>
                <div className="tui-para-sm tui-muted">Employee incentive workflows, training assessments, competency matrix &amp; HRD programs</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- #7 Interactive Kemudi ERP Vehicle Pipeline Simulator ---------- */
const PIPELINE_STAGES = [
  {
    sloc: 'SL01',
    tcode: 'MIGO',
    title: 'In Transit / Goods Receipt 101',
    department: 'Receiving Dock',
    gateCheck: 'Verify shipment manifest, assign 1 VIN = 1 Material Batch, record incoming PO reference.',
    handoff: 'Moves unit from vendor transit into Quarantine QC inspection queue.',
  },
  {
    sloc: 'SL02',
    tcode: 'QA32',
    title: 'Quarantine QC Lot',
    department: 'Quality Management (QM)',
    gateCheck: 'Execute multi-point vehicle inspection checklist, log defects or missing accessories.',
    handoff: 'Releases inspected VIN to Workshop for reconditioning and photography.',
  },
  {
    sloc: 'SL03',
    tcode: 'MM03',
    title: 'Workshop Readiness',
    department: 'Reconditioning & PDI',
    gateCheck: 'Complete mechanical/body prep, detailing, and catalog photography before release.',
    handoff: 'Clears readiness gates and transitions VIN into unrestricted showroom inventory.',
  },
  {
    sloc: 'SL04',
    tcode: 'MM03',
    title: 'Showroom Floor (ATP)',
    department: 'Unrestricted Stock',
    gateCheck: 'Unit is Available-to-Promise (ATP) for sales quotations (VA21) and customer test drives.',
    handoff: 'Awaits confirmed Sales Order (VA01) to lock VIN allocation.',
  },
  {
    sloc: 'SL05',
    tcode: 'VA03',
    title: 'Reserved Sales Order (Hard)',
    department: 'Sales & Financial AR',
    gateCheck: 'VIN locked to specific customer SPK/SO; awaits invoice billing (VF01) and payment verification (F-28).',
    handoff: 'Payment cleared -> authorizes Post Goods Issue and Delivery Order generation.',
  },
  {
    sloc: 'SL06',
    tcode: 'VL02N',
    title: 'PGI 601 Handover',
    department: 'Delivery & Handover',
    gateCheck: 'Post Goods Issue (PGI 601), print Delivery Order (Surat Jalan), complete customer handover.',
    handoff: 'Cycle complete — stock decremented and revenue posted to accounting journal.',
  },
];

export function ErpPipelineTui({ onRunCommand }: CommonTuiProps) {
  const [stageIdx, setStageIdx] = useState(0);
  const current = PIPELINE_STAGES[stageIdx];

  return (
    <div className="tui-frame" data-testid="pipeline-tui">
      <div className="tui-frame-label">
        <span>KEMUDI ERP :: VIN STORAGE LOCATION PIPELINE SIMULATOR</span>
        <span className="tui-frame-hint">Sample Unit: VIN-DEMO-001 (interactive walkthrough)</span>
      </div>

      <div className="tui-body tui-stack">
        <div className="tui-stage-track">
          {PIPELINE_STAGES.map((st, idx) => (
            <button
              key={st.sloc}
              type="button"
              className={`tui-stage-pill ${idx === stageIdx ? 'is-current' : idx < stageIdx ? 'is-done' : ''}`}
              onClick={() => setStageIdx(idx)}
            >
              <span className="tui-stage-code">{st.sloc}</span>
              <span className="tui-stage-tcode">[{st.tcode}]</span>
            </button>
          ))}
        </div>

        <div className="tui-module-box">
          <div className="tui-tl-head">
            <span className="c-green c-bold">
              {current.sloc} · {current.title}
            </span>
            <span className="c-blue">T-Code: [{current.tcode}]</span>
          </div>
          <div className="tui-kv-grid" style={{ marginTop: 8 }}>
            <span className="tui-k">Unit</span>
            <span className="tui-v">VIN-DEMO-001 (simulated batch)</span>
            <span className="tui-k">Station</span>
            <span className="tui-v">{current.department}</span>
            <span className="tui-k">Gate Check</span>
            <span className="tui-v">{current.gateCheck}</span>
            <span className="tui-k">Handoff</span>
            <span className="tui-v tui-muted">{current.handoff}</span>
          </div>
        </div>

        <div className="tui-tour-nav">
          <div className="tui-footer-actions" style={{ marginTop: 0 }}>
            <button
              type="button"
              className="tui-chip"
              disabled={stageIdx === 0}
              onClick={() => setStageIdx((s) => Math.max(0, s - 1))}
            >
              ← Prev Gate
            </button>
            <button
              type="button"
              className="tui-chip"
              disabled={stageIdx === PIPELINE_STAGES.length - 1}
              onClick={() => setStageIdx((s) => Math.min(PIPELINE_STAGES.length - 1, s + 1))}
            >
              Advance Stage →
            </button>
            <button
              type="button"
              className="tui-chip"
              onClick={() => setStageIdx(0)}
            >
              Reset
            </button>
          </div>
          <button
            type="button"
            className="tui-chip"
            onClick={() => onRunCommand('open /home/zain/projects/showroom-os/erp/screenshots/erp.webp')}
          >
            view real Kemudi ERP screenshot
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- #12 Global Search Results TUI ---------- */
export function SearchResultsTui({
  query,
  hits,
  onRunCommand,
}: CommonTuiProps & { query: string; hits: SearchHit[] }) {
  return (
    <div className="tui-frame" data-testid="search-tui">
      <div className="tui-frame-label">
        <span>SEARCH :: &quot;{query}&quot;</span>
        <span className="tui-frame-hint">{hits.length} match(es) across portfolio</span>
      </div>
      {hits.length === 0 ? (
        <div className="tui-body tui-muted">
          No matches found for &quot;{query}&quot;. Try searching for: erp, laravel, .net, manufacturing, binus, crm, hris.
        </div>
      ) : (
        <div className="tui-cmd-list">
          {hits.map((h, idx) => (
            <button
              key={`${h.source}-${idx}`}
              type="button"
              className="tui-search-row"
              onClick={() => onRunCommand(h.runCommand)}
            >
              <span className="tui-search-badge">{h.category}</span>
              <span className="c-blue">{h.source}</span>
              <span className="tui-muted tui-search-snippet">{h.snippet}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- #4 Terminal Mail Composer ---------- */
export function MailComposerTui({
  initialSubject,
  onCopyText,
}: {
  initialSubject?: string;
  onCopyText?: (label: string, text: string) => void;
}) {
  const [subject, setSubject] = useState(initialSubject ?? 'Software Engineering Opportunity');
  const [body, setBody] = useState('');

  const mailtoHref = `mailto:${OWNER_PROFILE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="tui-frame" data-testid="mail-tui">
      <div className="tui-frame-label">
        <span>MAIL COMPOSER :: {OWNER_PROFILE.email}</span>
        <span className="tui-frame-hint">opens your local email client (no backend form)</span>
      </div>
      <div className="tui-body tui-stack">
        <label className="tui-mail-field">
          <span className="tui-k">To</span>
          <span className="c-blue">{OWNER_PROFILE.email}</span>
        </label>
        <label className="tui-mail-field">
          <span className="tui-k">Subject</span>
          <input
            type="text"
            className="tui-input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
        </label>
        <label className="tui-mail-field tui-mail-area">
          <span className="tui-k">Message</span>
          <textarea
            className="tui-textarea"
            rows={4}
            placeholder="Write a short message..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onClick={(e) => e.stopPropagation()}
          />
        </label>
        <div className="tui-footer-actions">
          <a href={mailtoHref} className="tui-chip tui-chip-link">
            Open in Email Client →
          </a>
          <button
            type="button"
            className="tui-chip"
            onClick={() => onCopyText?.('email', OWNER_PROFILE.email)}
          >
            Copy Email
          </button>
        </div>
      </div>
    </div>
  );
}
