export interface OwnerProfile {
  fullName: string;
  preferredName: string;
  username: string;
  hostname: string;
  nationality: string;
  location: string;
  education: string;
  university: string;
  positioning: string;
  preferredEcosystem: string;
  githubUrl: string;
  linkedinUrl: string;
  email: string;
  summary: string;
}

export interface ExperienceEntry {
  id: string;
  slug: string;
  company: string;
  position: string;
  period: string;
  location: string;
  responsibilities: string[];
  exposure?: string[];
  teachingTechnologies?: string[];
  relatedProjectIds?: string[];
  contextNote?: string;
}

export interface EducationEntry {
  id: string;
  slug: string;
  institution: string;
  degree: string;
  enrollmentYear: string;
  academicFocus: string[];
}

export interface SkillItem {
  name: string;
  context: string;
}

export interface SkillGroup {
  id: string;
  filename: string;
  title: string;
  items: SkillItem[];
}

export interface ProjectScreenshot {
  id: string;
  filename: string;
  path: string;
  vfsPath: string;
  caption: string;
  altText: string;
  moduleId?: string;
}

export interface ProjectModule {
  id: string;
  name: string;
  category: string;
  description: string;
  status: string;
  features: string[];
  workflowPipeline?: string[];
  notes?: string[];
  screenshots: ProjectScreenshot[];
}

export interface ProjectCaseStudy {
  id: string;
  name: string;
  category: string;
  organization?: string;
  shortOverview: string;
  businessContext: string;
  features: string[];
  technicalStack?: string[];
  ownerContribution?: string;
  status: string;
  screenshots: ProjectScreenshot[];
  documentation?: { filename: string; title: string; content: string }[];
  repositoryUrl?: string;
  demoUrl?: string;
  modules?: ProjectModule[];
}
