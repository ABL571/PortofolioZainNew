import type { SkillGroup } from './types';

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'programming',
    filename: 'programming.txt',
    title: 'Programming Languages',
    items: [
      { name: 'C#', context: 'Preferred ecosystem (.NET) and teaching (Unity)' },
      { name: 'TypeScript', context: 'Professional exposure in web development' },
      { name: 'JavaScript', context: 'Web development and coding instruction' },
      { name: 'Go', context: 'Professional exposure in microservice environment' },
      { name: 'Python', context: 'Teaching programming and project work' },
      { name: 'SQL', context: 'Relational data and enterprise application workflows' },
      { name: 'HTML', context: 'Web frontend and coding instruction' },
      { name: 'CSS', context: 'Web frontend and coding instruction' },
    ],
  },
  {
    id: 'frameworks',
    filename: 'frameworks.txt',
    title: 'Frameworks & Ecosystems',
    items: [
      { name: '.NET', context: 'Preferred software development ecosystem' },
      { name: 'React', context: 'Professional exposure in web application development' },
      { name: 'Laravel', context: 'Professional exposure in business web applications' },
      { name: 'Unity', context: 'Teaching experience (project-based coding education)' },
    ],
  },
  {
    id: 'enterprise-systems',
    filename: 'enterprise-systems.txt',
    title: 'Enterprise Application Domains & Competencies',
    items: [
      { name: 'ERP (Enterprise Resource Planning)', context: 'Application development & operational workflows' },
      { name: 'CRM (Customer Relationship Management)', context: 'Sales pipeline & follow-up workflows' },
      { name: 'HRIS (Human Resource Information System)', context: 'Workforce, shifts, approvals & compliance workflows' },
      { name: 'WMS (Warehouse Management System)', context: 'Spare-part inventory & spatial warehouse interface' },
      { name: 'Manufacturing Information Systems', context: 'Production, efficiency, QC & maintenance support' },
      { name: 'Inventory Management & Business Workflows', context: 'Logistics domain knowledge & software modeling' },
      { name: 'Full-Stack, Frontend & Backend Development', context: 'Practical delivery across application layers' },
      { name: 'IT Operations & Application Troubleshooting', context: 'Production support & debugging' },
      { name: 'Software Testing & Microservice Exposure', context: 'Academic testing focus & operational environment' },
      { name: 'Programming Education', context: 'Guiding students through structured project work' },
    ],
  },
];
