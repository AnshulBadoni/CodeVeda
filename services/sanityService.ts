
import { createClient } from '@sanity/client';
import { Project, SectionType, ContentPage, DocBlock } from '../types.ts';

const client = createClient({
  projectId: 'ett1ztjs',
  dataset: 'production',
  useCdn: false,
  apiVersion: '2024-03-01',
  token: 'skjEki2JaD5bb2qOr7hJLtpiADaJgOkZuFpNRmdX9op9D1t70DWDVpEyUXV4Falj46aGzXO8RZz32RGGRqCH8NKtpup9L7cNbUJFYSFC17GF8jopBNzdoAVvWZsj86AxJv9nnfiUOXYZHlouxY6lVwh1WG6D5IKcs5KHS6Q2ZytsTD4Y5YbX',
  ignoreBrowserTokenWarning: true,
});

const LOCAL_PROJECTS_KEY = 'coveda_local_projects';
const LOCAL_PAGES_PREFIX = 'coveda_local_pages_';

export const sanityService = {
  fetchProjects: async (): Promise<Project[]> => {
    const localProjectsJson = localStorage.getItem(LOCAL_PROJECTS_KEY);
    const localProjects: Project[] = localProjectsJson ? JSON.parse(localProjectsJson) : [];

    try {
      const query = `*[_type == "project"] | order(_updatedAt desc) {
        "id": _id,
        name,
        version,
        description,
        icon,
        accentColor,
        category,
        location,
        date,
        deletePassword,
        settings
      }`;
      const results = await client.fetch(query).catch(() => []);
      const sanityProjects = results || [];

      const combined = [...sanityProjects, ...localProjects];
      const unique = combined.filter((p, index, self) =>
        index === self.findIndex((t) => t.id === p.id)
      );

      return unique;
    } catch (error: any) {
      return localProjects;
    }
  },

  createProject: async (projectData: Omit<Project, 'id'>): Promise<Project> => {
    const tempId = `local-${Date.now()}`;
    const newProject = { id: tempId, ...projectData };

    try {
      const created = await client.create({
        _type: 'project',
        ...projectData,
      });
      return { id: created._id, ...projectData };
    } catch (error: any) {
      const existing = localStorage.getItem(LOCAL_PROJECTS_KEY);
      const list = existing ? JSON.parse(existing) : [];
      list.unshift(newProject);
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(list));
      return newProject;
    }
  },

  updateProject: async (projectId: string, updates: Partial<Project>): Promise<boolean> => {
    const existing = localStorage.getItem(LOCAL_PROJECTS_KEY);
    if (existing) {
      const list = JSON.parse(existing) as Project[];
      const updated = list.map(p => p.id === projectId ? { ...p, ...updates } : p);
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(updated));
    }

    if (!projectId || projectId.startsWith('local-')) return true;

    try {
      await client.patch(projectId).set(updates).commit().catch(() => { });
      return true;
    } catch (error: any) {
      return false;
    }
  },

  deleteProject: async (projectId: string): Promise<boolean> => {
    const existing = localStorage.getItem(LOCAL_PROJECTS_KEY);
    if (existing) {
      const list = JSON.parse(existing) as Project[];
      const updated = list.filter(p => p.id !== projectId);
      localStorage.setItem(LOCAL_PROJECTS_KEY, JSON.stringify(updated));
    }
    localStorage.removeItem(`${LOCAL_PAGES_PREFIX}${projectId}`);

    if (projectId && !projectId.startsWith('local-')) {
      try {
        await client.delete(projectId).catch(() => { });
      } catch (error) { }
    }
    return true;
  },

  fetchProjectDocs: async (projectId: string): Promise<Record<string, ContentPage>> => {
    if (!projectId || projectId === 'setup-guide') return {};

    const localDocsJson = localStorage.getItem(`${LOCAL_PAGES_PREFIX}${projectId}`);
    const localDocs = localDocsJson ? JSON.parse(localDocsJson) : {};

    try {
      const query = `*[_type == "docPage" && project._ref == $projectId] | order(_updatedAt asc) {
        "id": sectionId,
        title,
        subtitle,
        description,
        code
      }`;
      const results = await client.fetch(query, { projectId }).catch(() => []);
      const map: Record<string, ContentPage> = { ...localDocs };

      (results || []).forEach((page: any) => {
        let blocks: DocBlock[] = [];
        try {
          if (page.description && (page.description.startsWith('[{"id":') || page.description.startsWith('[{'))) {
            blocks = JSON.parse(page.description) as DocBlock[];
          } else {
            blocks = [
              { id: 'legacy-text', type: 'text' as const, heading: 'Details', content: String(page.description || '') },
              ...(page.code ? [{ id: 'legacy-code', type: 'code' as const, content: String(page.code) }] : [])
            ];
          }
        } catch (e) {
          blocks = [{ id: 'error-fallback', type: 'text' as const, content: String(page.description || '') }];
        }

        map[page.id] = { ...page, blocks };
      });
      return map;
    } catch (error: any) {
      return localDocs;
    }
  },

  updatePage: async (projectId: string, pageData: ContentPage): Promise<boolean> => {
    const localKey = `${LOCAL_PAGES_PREFIX}${projectId}`;
    const existingLocalJson = localStorage.getItem(localKey);
    const existingLocal = existingLocalJson ? JSON.parse(existingLocalJson) : {};
    existingLocal[pageData.id] = pageData;
    localStorage.setItem(localKey, JSON.stringify(existingLocal));

    if (!projectId || projectId === 'setup-guide' || projectId.startsWith('local-')) return true;

    try {
      const serializedBlocks = JSON.stringify(pageData.blocks || []);
      const query = `*[_type == "docPage" && project._ref == $projectId && sectionId == $sectionId] | order(_updatedAt desc)[0]._id`;
      const existingId = await client.fetch(query, { projectId, sectionId: pageData.id }).catch(() => null);

      if (existingId) {
        await client.patch(existingId).set({
          title: pageData.title,
          subtitle: pageData.subtitle,
          description: serializedBlocks,
          code: pageData.code || ''
        }).commit().catch(() => { });
      } else {
        await client.create({
          _type: 'docPage',
          project: { _type: 'reference', _ref: projectId },
          sectionId: pageData.id,
          title: pageData.title,
          subtitle: pageData.subtitle,
          description: serializedBlocks,
          code: pageData.code || ''
        }).catch(() => { });
      }
      return true;
    } catch (error: any) {
      return true;
    }
  },

  deletePage: async (projectId: string, sectionId: string): Promise<boolean> => {
    const localKey = `${LOCAL_PAGES_PREFIX}${projectId}`;
    const existingLocalJson = localStorage.getItem(localKey);
    if (existingLocalJson) {
      const existingLocal = JSON.parse(existingLocalJson);
      delete existingLocal[sectionId];
      localStorage.setItem(localKey, JSON.stringify(existingLocal));
    }

    if (!projectId || projectId === 'setup-guide' || projectId.startsWith('local-')) return true;

    try {
      const query = `*[_type == "docPage" && project._ref == $projectId && sectionId == $sectionId]._id`;
      const docIds = await client.fetch(query, { projectId, sectionId }).catch(() => []);
      if (docIds && docIds.length > 0) {
        await Promise.all(docIds.map((id: string) => client.delete(id).catch(() => { })));
      }
      return true;
    } catch (error) {
      return false;
    }
  },

  createPage: async (projectId: string, title: string): Promise<ContentPage> => {
    const sectionId = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const initialBlocks: DocBlock[] = [
      { id: 'b1', type: 'text' as const, heading: 'Summary', content: 'Describe this documentation page...' }
    ];

    const newPage: ContentPage = {
      id: sectionId as SectionType,
      title,
      subtitle: 'New documentation draft',
      description: JSON.stringify(initialBlocks),
      blocks: initialBlocks
    };

    const localKey = `${LOCAL_PAGES_PREFIX}${projectId}`;
    const existingLocalJson = localStorage.getItem(localKey);
    const existingLocal = existingLocalJson ? JSON.parse(existingLocalJson) : {};
    existingLocal[sectionId] = newPage;
    localStorage.setItem(localKey, JSON.stringify(existingLocal));

    if (!projectId || projectId === 'setup-guide' || projectId.startsWith('local-')) {
      return newPage;
    }

    try {
      await client.create({
        _type: 'docPage',
        project: { _type: 'reference', _ref: projectId },
        sectionId,
        title,
        subtitle: 'New documentation draft',
        description: JSON.stringify(initialBlocks),
        code: ''
      }).catch(() => { });
      return newPage;
    } catch (error: any) {
      return newPage;
    }
  },

  uploadImage: async (file: File): Promise<string> => {
    try {
      const asset = await client.assets.upload('image', file);
      return asset.url;
    } catch (error) {
      console.error('Image upload failed:', error);
      throw error;
    }
  },

  adminUpdateProject: async (projectId: string, updates: Partial<Project>): Promise<boolean> => {
    try {
      if (projectId.startsWith('local-')) return false; // Can't admin-manage local projects effectively
      await client.patch(projectId).set(updates).commit();
      return true;
    } catch (error) {
      console.error('Admin update failed:', error);
      return false;
    }
  },

  adminDeleteProject: async (projectId: string): Promise<boolean> => {
    try {
      // Delete all associated docs first
      const docQuery = `*[_type == "docPage" && project._ref == $projectId]._id`;
      const docIds = await client.fetch(docQuery, { projectId });
      if (docIds.length > 0) {
        const tx = client.transaction();
        docIds.forEach((id: string) => tx.delete(id));
        await tx.commit();
      }
      // Delete project
      await client.delete(projectId);
      return true;
    } catch (error) {
      console.error('Admin delete failed:', error);
      return false;
    }
  },

  globalSearch: async (term: string): Promise<any[]> => {
    try {
      if (!term || term.length < 2) return [];
      const query = `*[_type == "docPage" && (title match $term + "*" || subtitle match $term + "*" || description match $term + "*")] | order(_updatedAt desc)[0...10] {
        "id": _id,
        "title": title,
        "subtitle": subtitle,
        "project": project->name,
        "projectId": project->_id
      }`;
      return await client.fetch(query, { term });
    } catch (error) {
      return [];
    }
  },

  exportSystemData: async (): Promise<Blob> => {
    try {
      const query = `{
          "projects": *[_type == "project"],
          "documents": *[_type == "docPage"] { ..., "project": project->name }
        }`;
      const data = await client.fetch(query);
      const json = JSON.stringify(data, null, 2);
      return new Blob([json], { type: 'application/json' });
    } catch (error) {
      console.error('Export failed:', error);
      throw error;
    }
  },

  getProjectAnalytics: async (projectId: string): Promise<{
    history: any[];
    contentStats: {
      wordCount: number;
      codeBlockCount: number;
      mediaCount: number;
      readingTime: number;
      contentScore: number;
    };
    healthBreakdown: {
      seo: number;
      structure: number;
      completeness: number;
    }
  }> => {
    try {
      const query = `*[_type == "docPage" && project._ref == $projectId] | order(_updatedAt desc) {
         title,
         subtitle,
         description,
         _updatedAt,
         _createdAt
       }`;
      const docs = await client.fetch(query, { projectId }) || [];

      let wordCount = 0;
      let codeBlockCount = 0;
      let mediaCount = 0;

      docs.forEach((doc: any) => {
        try {
          // Heuristic parsing of blocks
          if (doc.description && doc.description.startsWith('[')) {
            const blocks = JSON.parse(doc.description);
            blocks.forEach((b: any) => {
              if (b.type === 'text') {
                wordCount += (b.content?.split(/\s+/)?.length || 0);
              } else if (b.type === 'code') {
                codeBlockCount++;
              } else if (b.type === 'image' || b.type === 'video') {
                mediaCount++;
              }
            });
          } else {
            wordCount += (doc.description?.split(/\s+/)?.length || 0);
          }
        } catch (e) { }
      });

      const readingTime = Math.ceil(wordCount / 200); // 200 wpm

      // Heuristic Health Calculation
      const structureScore = Math.min(100, (codeBlockCount * 10) + (mediaCount * 5));
      const completenessScore = Math.min(100, Math.max(0, (wordCount / 500) * 20)); // Aim for 2500 words total across project
      const seoScore = Math.min(100, docs.filter((d: any) => d.subtitle && d.subtitle.length > 5).length / Math.max(1, docs.length) * 100);

      const contentScore = Math.round((structureScore + completenessScore + seoScore) / 3);

      return {
        history: docs.map((d: any) => ({
          date: d._updatedAt,
          title: d.title,
          type: d._updatedAt === d._createdAt ? 'create' : 'update'
        })),
        contentStats: {
          wordCount,
          codeBlockCount,
          mediaCount,
          readingTime,
          contentScore
        },
        healthBreakdown: {
          seo: Math.round(seoScore),
          structure: Math.round(structureScore),
          completeness: Math.round(completenessScore)
        }
      };

    } catch (err) {
      console.error("Analytics fetch failed", err);
      return {
        history: [],
        contentStats: { wordCount: 0, codeBlockCount: 0, mediaCount: 0, readingTime: 0, contentScore: 0 },
        healthBreakdown: { seo: 0, structure: 0, completeness: 0 }
      };
    }
  },

  getAdminStats: async (): Promise<{
    projects: (Project & { docCount?: number })[];
    docCount: number;
    imageCount: number;
    totalSize: number;
    recentActivity: { title: string; project: string; time: string; type: string }[];
  }> => {
    try {
      const query = `{
        "projects": *[_type == "project"] {
          ...,
          "docCount": count(*[_type == "docPage" && references(^._id)])
        },
        "docCount": count(*[_type == "docPage"]),
        "imageCount": count(*[_type == "sanity.imageAsset"]),
        "assets": *[_type == "sanity.imageAsset"] { size },
        "recentDocs": *[_type == "docPage"] | order(_updatedAt desc)[0...10] {
          title,
          "project": project->name,
          "time": _updatedAt
        }
      }`;
      const result = await client.fetch(query);

      const totalSize = result.assets?.reduce((acc: number, curr: any) => acc + (curr.size || 0), 0) || 0;

      const recentActivity = result.recentDocs?.map((doc: any) => ({
        title: doc.title,
        project: doc.project || 'Unknown',
        time: doc.time,
        type: 'update'
      })) || [];

      return {
        projects: result.projects || [],
        docCount: result.docCount || 0,
        imageCount: result.imageCount || 0,
        totalSize,
        recentActivity
      };
    } catch (error) {
      console.error('Failed to fetch admin stats:', error);
      return { projects: [], docCount: 0, imageCount: 0, totalSize: 0, recentActivity: [] };
    }
  }
};
