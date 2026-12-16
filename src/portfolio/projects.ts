import type { ProjectCaseStudy } from './types';

export const PROJECTS: ProjectCaseStudy[] = [
  {
    id: 'showroom-os',
    name: 'ShowroomOS',
    category: 'Enterprise Automotive Management Ecosystem',
    shortOverview:
      'An automotive business management ecosystem designed to support showroom operations across enterprise resource planning, customer relationship management, human resources, and spare-part warehouse management.',
    businessContext:
      'Automotive dealership and workshop operations require coordinated handoffs across vehicle intake, inspection, reconditioning, sales reservations, workforce scheduling, and spare-part inventory. ShowroomOS organizes these workflows as five integrated modules rather than disconnected tools.',
    features: [
      'Centralized application hub and role-oriented access administration',
      'End-to-end VIN-based vehicle inventory and sales order lifecycle (Kemudi ERP)',
      'Lead tracking, test-drive scheduling, and follow-up pipeline (Showroom CRM)',
      'Workforce shift readiness, approval queues, and compliance tracking (Showroom HRIS)',
      'Spare-part rack/bin management and warehouse visualization interface (Showroom WMS)',
    ],
    ownerContribution:
      'Designed and built the multi-module automotive enterprise application suite covering operational workflows across Hub, ERP, CRM, HRIS, and WMS interfaces.',
    status: 'Multi-module enterprise application (WMS visualization interface pending verification)',
    screenshots: [
      {
        id: 'showroom-hub',
        filename: 'hub.webp',
        path: '/portfolio/sanitized/showroom-hub.webp',
        vfsPath: '/home/zain/projects/showroom-os/hub/screenshots/hub.webp',
        caption: 'Showroom Hub — Application catalog and access administration interface (sanitized)',
        altText:
          'Showroom Hub application catalog displaying tiles for Showroom ERP, CRM, HRIS, and WMS with SSO OIDC access links and sensitive tenant/staff metrics redacted.',
        moduleId: 'hub',
      },
      {
        id: 'kemudi-erp',
        filename: 'erp.webp',
        path: '/portfolio/sanitized/kemudi-erp.webp',
        vfsPath: '/home/zain/projects/showroom-os/erp/screenshots/erp.webp',
        caption: 'Kemudi ERP — Plant Control Tower and VIN storage location pipeline (sanitized)',
        altText:
          'Kemudi ERP Plant Control Tower showing transaction-code navigation and the six-stage VIN storage location pipeline from Goods Receipt to PGI Handover with tenant and operator identifiers redacted.',
        moduleId: 'erp',
      },
      {
        id: 'showroom-crm',
        filename: 'crm.webp',
        path: '/portfolio/sanitized/showroom-crm.webp',
        vfsPath: '/home/zain/projects/showroom-os/crm/screenshots/crm.webp',
        caption: 'Showroom CRM — Prospects and follow-up workspace (sanitized)',
        altText:
          'Showroom CRM prospects and follow-up screen with filter tabs, search, list/pipeline switcher, and customer/sales identifiers redacted.',
        moduleId: 'crm',
      },
      {
        id: 'showroom-hris',
        filename: 'hris.webp',
        path: '/portfolio/sanitized/showroom-hris.webp',
        vfsPath: '/home/zain/projects/showroom-os/hris/screenshots/hris.webp',
        caption: 'Showroom HRIS — HR operational overview and shift readiness matrix (sanitized)',
        altText:
          'Showroom HRIS operational overview displaying sidebar navigation, weekly shift readiness matrix, approval queue structure, and contract compliance section with employee names, payroll figures, and staffing numbers redacted.',
        moduleId: 'hris',
      },
    ],
    modules: [
      {
        id: 'hub',
        name: 'Showroom Hub',
        category: 'Application Hub & Identity Management',
        description:
          'Centralized application portal providing unified entry to ShowroomOS modules and staff access administration.',
        status: 'Observed interface',
        features: [
          'Centralized application catalog',
          'Access to ERP, CRM, HRIS, and WMS applications',
          'Application access administration',
          'Single Sign-On interface using OpenID Connect terminology',
          'Application-level operational summaries',
          'Staff access management',
        ],
        notes: [
          'Capabilities listed above reflect observed application behavior in the user interface; no independent security audit is claimed.',
        ],
        screenshots: [
          {
            id: 'showroom-hub',
            filename: 'hub.webp',
            path: '/portfolio/sanitized/showroom-hub.webp',
            vfsPath: '/home/zain/projects/showroom-os/hub/screenshots/hub.webp',
            caption: 'Showroom Hub — Application catalog and access administration interface (sanitized)',
            altText:
              'Showroom Hub application catalog displaying tiles for Showroom ERP, CRM, HRIS, and WMS with SSO OIDC access links and sensitive tenant/staff metrics redacted.',
            moduleId: 'hub',
          },
        ],
      },
      {
        id: 'erp',
        name: 'Kemudi ERP',
        category: 'Automotive Enterprise Resource Planning',
        description:
          'An enterprise application supporting automotive inventory, purchasing, sales, vehicle inspection, accounting workflows, and operational monitoring.',
        status: 'Observed interface',
        workflowPipeline: [
          'Vehicle receiving (In Transit / GR 101)',
          'Quality inspection (Quarantine QC Lot)',
          'Workshop readiness (Reconditioning)',
          'Showroom availability (Unrestricted Stock / ATP)',
          'Sales reservation (Reserved SO)',
          'Vehicle handover (PGI Handover)',
        ],
        features: [
          'Plant Control Tower and operational cockpit',
          'Vehicle master data and new vehicle intake',
          'Purchase orders and VIN-based inventory tracking',
          'Vehicle storage location pipeline (SL01 through SL06)',
          'Quality inspection, quarantine, and reconditioning workflows',
          'Showroom-ready inventory, sales quotations, sales orders, and delivery orders',
          'Financial accounting workflows, invoice management, and cash receipt/payment workflows',
          'Transaction-code navigation pattern (e.g., ZTOWER, VA01, MM01, ME21N, QA32, PFCG, SU01)',
          'Role and authorization management interface',
        ],
        notes: [
          'Transaction-code navigation is implemented as an architectural and interaction pattern; this application is not SAP-certified or an official SAP product.',
        ],
        screenshots: [
          {
            id: 'kemudi-erp',
            filename: 'erp.webp',
            path: '/portfolio/sanitized/kemudi-erp.webp',
            vfsPath: '/home/zain/projects/showroom-os/erp/screenshots/erp.webp',
            caption: 'Kemudi ERP — Plant Control Tower and VIN storage location pipeline (sanitized)',
            altText:
              'Kemudi ERP Plant Control Tower showing transaction-code navigation and the six-stage VIN storage location pipeline from Goods Receipt to PGI Handover with tenant and operator identifiers redacted.',
            moduleId: 'erp',
          },
        ],
      },
      {
        id: 'crm',
        name: 'Showroom CRM',
        category: 'Customer Relationship Management',
        description:
          'An automotive sales and customer relationship application designed to manage prospects, sales follow-up, customer interactions, and showroom sales workflows.',
        status: 'Observed interface',
        features: [
          'Lead management and prospect pipeline',
          'Sales follow-up and sales task management',
          'Customer data management',
          'Visit scheduling and test-drive workflows',
          'Sales quotations and customer service',
          'Reporting, search and filtering, and list/pipeline views',
        ],
        screenshots: [
          {
            id: 'showroom-crm',
            filename: 'crm.webp',
            path: '/portfolio/sanitized/showroom-crm.webp',
            vfsPath: '/home/zain/projects/showroom-os/crm/screenshots/crm.webp',
            caption: 'Showroom CRM — Prospects and follow-up workspace (sanitized)',
            altText:
              'Showroom CRM prospects and follow-up screen with filter tabs, search, list/pipeline switcher, and customer/sales identifiers redacted.',
            moduleId: 'crm',
          },
        ],
      },
      {
        id: 'hris',
        name: 'Showroom HRIS',
        category: 'Human Resource Information System',
        description:
          'A workforce management application supporting human resources and operational staffing requirements in an automotive business environment.',
        status: 'Observed interface',
        features: [
          'HR operational dashboard and employee self-service portal',
          'Employee, organizational, and position management',
          'Recruitment workflows and employee approval queues',
          'Working-hour, shift management, and workforce scheduling',
          'Staffing requirements and contract compliance monitoring',
          'Payroll and commission workflows',
          'General affairs and asset management',
          'Learning and development and KPI evaluation',
          'Role and segregation-of-duties interface',
        ],
        screenshots: [
          {
            id: 'showroom-hris',
            filename: 'hris.webp',
            path: '/portfolio/sanitized/showroom-hris.webp',
            vfsPath: '/home/zain/projects/showroom-os/hris/screenshots/hris.webp',
            caption: 'Showroom HRIS — HR operational overview and shift readiness matrix (sanitized)',
            altText:
              'Showroom HRIS operational overview displaying sidebar navigation, weekly shift readiness matrix, approval queue structure, and contract compliance section with employee names, payroll figures, and staffing numbers redacted.',
            moduleId: 'hris',
          },
        ],
      },
      {
        id: 'wms',
        name: 'Showroom WMS',
        category: 'Warehouse Management System',
        description:
          'A warehouse management application for automotive spare parts, including spatial warehouse visualization and picking workflow support.',
        status: 'Implemented interface / pending verification (no verified screenshot published)',
        features: [
          'Warehouse Theatre interface (3D orbit and 2D floor-plan mode in development)',
          'Warehouse location, SKU, OEM-code, and barcode-based search',
          'Rack, zone, and bin management',
          'Put-away, picking, and stock opname workflows',
          'Spare-part master data and inventory categories',
          'Occupancy visualization, stock aging, and batch expiry controls',
          'Pick-route simulation interface (pending backend verification)',
        ],
        notes: [
          'No screenshot is published for Showroom WMS because the available capture displayed an internal server error before the 3D warehouse scene finished loading.',
        ],
        screenshots: [],
      },
    ],
  },
  {
    id: 'hunirasa-erp',
    name: 'HuniRasa ERP',
    category: 'Enterprise Resource Planning System',
    shortOverview:
      'An enterprise resource planning application developed to support business operations and centralized process management.',
    businessContext:
      'Built as an enterprise resource planning application to centralize core business operational workflows.',
    features: [
      'Centralized operational process management (detailed module breakdown and verified screenshots pending publication)',
    ],
    ownerContribution: 'Created by Ahmad Zaini.',
    status: 'Featured project entry (detailed architecture, stack, and screenshots not yet published)',
    screenshots: [],
  },
  {
    id: 'cloom',
    name: 'Cloom Manufacturing Information System',
    category: 'Manufacturing Operations & Production Monitoring',
    organization: 'PT TRUST',
    shortOverview:
      'A manufacturing information system supporting production monitoring, machine performance analysis, and operational workflows in a weaving manufacturing environment.',
    businessContext:
      'Connects day-to-day weaving floor production data, machine efficiency monitoring, maintenance activities, quality control findings, and workforce training/incentive workflows inside PT TRUST.',
    features: [
      'Manufacturing management dashboard (Dashboard Kasie Cloom)',
      'Production and performance monitoring with date-based operational filtering',
      'Machine efficiency reporting and production output monitoring',
      'Active machine and shift monitoring',
      'Operator recapitulation and quality-control finding recapitulation',
      'Maintenance management and master data management',
      'Employee incentive workflows, training assessments, competency matrix, and HR training program management',
      'Operational reporting',
    ],
    ownerContribution:
      'Developed and supported frontend and backend web application features, translated operational requirements into software functionality, and handled debugging and troubleshooting during internship at PT TRUST.',
    status: 'Internal manufacturing system at PT TRUST',
    screenshots: [
      {
        id: 'cloom-dashboard',
        filename: 'dashboard.webp',
        path: '/portfolio/sanitized/cloom-dashboard.webp',
        vfsPath: '/home/zain/projects/cloom/screenshots/dashboard.webp',
        caption: 'Cloom Manufacturing Information System — Manager operational dashboard (sanitized)',
        altText:
          'Cloom manager dashboard for PT TRUST showing navigation for production, maintenance, master data, incentives, training, and competency matrix, with user names, shift details, machine counts, efficiency percentages, and production outputs permanently redacted.',
      },
    ],
  },
  {
    id: 'citizen-reporting-ai',
    name: 'AI Citizen Reporting System',
    category: 'Academic Final Project / AI-Assisted Application',
    shortOverview:
      'A citizen reporting application for web and mobile platforms, incorporating artificial intelligence to improve the process of submitting and processing public reports.',
    businessContext:
      'Academic final project exploring how speech-to-text input and automatic summarization can reduce friction when citizens submit public reports and help reviewers triage incoming submissions.',
    features: [
      'Citizen reporting workflows across web and mobile applications',
      'AI speech-to-text support for report submission',
      'AI automatic summarization for report processing',
      'Iterative delivery using Agile development methodology',
      'Evaluated through User Acceptance Testing (UAT) and User Experience Questionnaire (UEQ)',
    ],
    ownerContribution:
      'Designed and developed the web/mobile reporting workflows, integrated speech-to-text and summarization capabilities, and conducted UAT and UEQ evaluations.',
    status: 'Completed academic final project',
    screenshots: [],
    documentation: [
      {
        filename: 'overview.md',
        title: 'AI Citizen Reporting System — Project Overview',
        content: [
          '# AI Citizen Reporting System',
          '',
          'Category: Academic Final Project / AI-Assisted Application',
          '',
          '## Purpose',
          'A citizen reporting application targeting web and mobile platforms,',
          'using AI-assisted capabilities to streamline how public reports are',
          'submitted and reviewed.',
          '',
          '## Core Capabilities',
          '- Citizen reporting workflows for web and mobile platforms',
          '- AI speech-to-text for spoken report entry',
          '- AI automatic summarization for incoming report triage',
        ].join('\n'),
      },
      {
        filename: 'methodology-and-evaluation.md',
        title: 'Methodology & Evaluation',
        content: [
          '# Development Methodology & Evaluation',
          '',
          '- Development Process: Agile software development',
          '- Functional Verification: User Acceptance Testing (UAT)',
          '- UX Measurement: User Experience Questionnaire (UEQ)',
          '',
          'Note: Detailed model identifiers, benchmark numbers, and score',
          'breakdowns are omitted unless verified documentation is attached.',
        ].join('\n'),
      },
    ],
  },
];

export function findProjectById(id: string): ProjectCaseStudy | undefined {
  return PROJECTS.find((p) => p.id.toLowerCase() === id.toLowerCase());
}
