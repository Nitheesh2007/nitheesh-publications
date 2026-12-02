import slugify from 'slugify';
import { Category } from '../models/index.js';

const DEFAULT_CATEGORIES = [
  {
    name: 'Personal Development',
    description: 'Books on mindset, habits, leadership, and personal growth.',
  },
  {
    name: 'Education',
    description: 'Academic resources, study guides, and learning materials.',
  },
  {
    name: 'Agriculture',
    description: 'Sustainable farming, crop science, and rural innovation.',
  },
  {
    name: 'Technology',
    description: 'Computing, engineering, digital literacy, and emerging tech.',
  },
  {
    name: 'Social Awareness',
    description: 'Civic responsibility, community welfare, and social thought.',
  },
  {
    name: 'Women Empowerment',
    description: 'Stories, leadership, rights, and voices of resilience.',
  },
  {
    name: 'General Knowledge',
    description: 'Reference works, current affairs, and broad knowledge.',
  },
  {
    name: 'Tamil Literature',
    description: 'Classical and modern Tamil poetry, essays, and prose.',
  },
  {
    name: 'Others',
    description: 'Additional curated works published by NITHEESH PUBLICATIONS.',
  },
];

export async function ensureDefaultCategories() {
  const total = await Category.countDocuments();
  if (total > 0) return;

  for (const cat of DEFAULT_CATEGORIES) {
    const slug = slugify(cat.name, { lower: true, strict: true });
    await Category.findOneAndUpdate(
      { slug },
      {
        $setOnInsert: {
          name: cat.name,
          slug,
          description: cat.description,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
  }
}
