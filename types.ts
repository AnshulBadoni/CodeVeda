export interface Project {
  id: string;
  name: string;
  version: string;
  description: string;
  icon: string;
  accentColor: string;
  category: string;
  location: string;
  date: string;
  settings?: ProjectSettings;
}

export interface ProjectSettings {
  isLocked: boolean;
  readPassword?: string;
  writePassword?: string;
  adminPassword?: string;
}

export type UserAccessLevel = 'admin' | 'write' | 'read' | 'none';

export type SectionType = 'dashboard' | 'quickstarts' | 'docs' | 'api' | 'security' | 'components' | 'setup';

export interface DocBlock {
  id: string;
  type: 'text' | 'code' | 'image' | 'video';
  heading?: string;
  content: string;
  url?: string;
  caption?: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  isLocked?: boolean;
}

export interface ContentPage {
  id: SectionType;
  title: string;
  subtitle: string;
  description: string;
  code?: string;
  blocks?: DocBlock[];
}