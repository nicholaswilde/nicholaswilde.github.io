import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { SITE } from '../lib/site';

export async function GET(context: APIContext) {
  const [notes, projects] = await Promise.all([
    getCollection('notes'),
    getCollection('projects'),
  ]);

  const noteItems = notes.map((note) => ({
    title: note.data.title,
    pubDate: note.data.date,
    description: note.data.summary,
    link: `/notes/${note.id}/`,
  }));

  const featuredItems = projects
    .filter((project) => project.data.featured)
    .map((project) => ({
      title: `Project: ${project.data.title}`,
      pubDate: new Date(`${project.data.year}-01-01T00:00:00Z`),
      description: project.data.summary,
      link: `/projects/${project.id}/`,
    }));

  const items = [...noteItems, ...featuredItems].sort(
    (a, b) => b.pubDate.valueOf() - a.pubDate.valueOf(),
  );

  return rss({
    title: `${SITE.author} — ${SITE.title}`,
    description: SITE.description,
    site: context.site ?? SITE.url,
    items,
  });
}
