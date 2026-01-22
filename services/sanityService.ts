import { createClient } from 'https://esm.sh/@sanity/client@6.27.1';
import { Project, SectionType, ContentPage, DocBlock } from '../types';

const client = createClient({
  projectId: 'ett1ztjs', 
  dataset: 'production',
  useCdn: false,
  apiVersion: '2024-03-01',
  token: 'skjEki2JaD5bb2qOr7hJLtpiADaJgOkZuFpNRmdX9op9D1t70DWDVpEyUXV4Falj46aGzXO8RZz32RGGRqCH8NKtpup9L7cNbUJFYSFC17GF8jopBNzdoAVvWZsj86AxJv9nnfiUOXYZHlouxY6lVwh1WG6D5IKcs5KHS6Q2ZytsTD4Y5YbX',
  ignoreBrowserTokenWarning: true,
});

export const sanityService = {
  fetchProjects: async (): Promise<Project[]> => {
    try {
      const query = `*[_type == "project"] | order(_createdAt desc) {
        "id": _id,
        name,
        version,
        description,
        icon,
        accentColor,
        category,
        location,
        date
      }`;
      const results = await client.fetch(query);
      return results || [];
    } catch (error: any) {
      console.warn('[Sanity] Fetch Projects Error', error);
      return [];
    }
  },

  createProject: async (projectData: Omit<Project, 'id'>): Promise<Project> => {
    try {
      const created = await client.create({
        _type: 'project',
        ...projectData,
      });
      return { id: created._id, ...projectData };
    } catch (error: any) {
      console.error('[Sanity Error]', error.message);
      throw error;
    }
  },

  fetchProjectDocs: async (projectId: string): Promise<Record<string, ContentPage>> => {
    if (!projectId || projectId === 'setup-guide') return {};
    try {
      const query = `*[_type == "docPage" && project._ref == $projectId] {
        "id": sectionId,
        title,
        subtitle,
        description,
        code
      }`;
      const results = await client.fetch(query, { projectId });
      const map: Record<string, ContentPage> = {};
      (results || []).forEach((page: any) => {
        let blocks: DocBlock[] = [];
        try {
          if (page.description && page.description.startsWith('[{"id":')) {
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
        
        map[page.id] = { 
          ...page, 
          blocks 
        };
      });
      return map;
    } catch (error: any) {
      return {};
    }
  },

  updatePage: async (projectId: string, pageData: ContentPage): Promise<boolean> => {
    // Guard: Mock projects should not attempt to sync with Sanity
    if (projectId === 'setup-guide') return true;
    
    try {
      const serializedBlocks = JSON.stringify(pageData.blocks || []);
      
      const query = `*[_type == "docPage" && project._ref == $projectId && sectionId == $sectionId][0]._id`;
      const existingId = await client.fetch(query, { projectId, sectionId: pageData.id });

      if (existingId) {
        await client.patch(existingId).set({
          title: pageData.title,
          subtitle: pageData.subtitle,
          description: serializedBlocks,
          code: pageData.code || ''
        }).commit();
        return true;
      } else {
        await client.create({
          _type: 'docPage',
          project: { _type: 'reference', _ref: projectId },
          sectionId: pageData.id,
          title: pageData.title,
          subtitle: pageData.subtitle,
          description: serializedBlocks,
          code: pageData.code || ''
        });
        return true;
      }
    } catch (error: any) {
      console.error('[Sanity Update Error]', error);
      return false;
    }
  },

  createPage: async (projectId: string, title: string): Promise<ContentPage> => {
    const sectionId = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const initialBlocks: DocBlock[] = [
      { id: 'b1', type: 'text' as const, heading: 'Summary', content: 'Describe this documentation page...' }
    ];
    
    if (projectId === 'setup-guide') {
      return {
        id: sectionId as SectionType,
        title,
        subtitle: 'Mock documentation draft',
        description: JSON.stringify(initialBlocks),
        blocks: initialBlocks
      };
    }

    try {
      const newDoc = {
        _type: 'docPage',
        project: { _type: 'reference', _ref: projectId },
        sectionId,
        title,
        subtitle: 'New documentation draft',
        description: JSON.stringify(initialBlocks),
        code: ''
      };
      await client.create(newDoc);
      return {
        id: sectionId as SectionType,
        title: newDoc.title,
        subtitle: newDoc.subtitle,
        description: newDoc.description,
        blocks: initialBlocks
      };
    } catch (error: any) {
      throw error;
    }
  }
};