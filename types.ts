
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
  deletePassword?: string;
  settings?: ProjectSettings;
}

export interface ProjectSettings {
  isLocked: boolean;
  isAdminOnly?: boolean;
  readPassword?: string;
  writePassword?: string;
  adminPassword?: string;
  pageOrder?: string[];
}

export type UserAccessLevel = 'admin' | 'write' | 'read' | 'none';

export type SectionType = string;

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
  listGap?: 'none' | 'small' | 'medium' | 'large';
  mediaItems?: { id: string; url: string; caption?: string }[];
  layout?: 'list' | 'grid' | 'carousel';
  gridCols?: number;
  // Video specific settings
  videoAutoplay?: boolean;
  videoControls?: boolean;
  videoMuted?: boolean;
  videoHoverToPlay?: boolean;
  editorMode?: 'edit' | 'preview';
}

export interface ContentPage {
  id: SectionType;
  title: string;
  subtitle: string;
  description: string;
  code?: string;
  blocks?: DocBlock[];
}
