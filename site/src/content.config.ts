import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
/** The pages are the repository's own Markdown, so there is nothing to keep in step. */
export const collections = {
  docs: defineCollection({
    loader: glob({ base: '..', pattern: ['README.md', 'CHANGELOG.md', 'ROADMAP.md', 'CONTRIBUTING.md', 'THIRD_PARTY.md', 'docs/*.md', 'docs/guide/*.md', 'docs/decisions/*.md'], generateId: ({ entry }) => entry }),
  }),
}
