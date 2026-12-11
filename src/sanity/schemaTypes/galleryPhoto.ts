import { defineField, defineType } from 'sanity'

/** One photo on the /gallery page. Add, hide or reorder photos here. */
export const galleryPhoto = defineType({
  name: 'galleryPhoto',
  title: 'Gallery photo',
  type: 'document',
  fields: [
    defineField({
      name: 'image',
      title: 'Photo',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'year',
      title: 'Camp year',
      description: 'The year the camp took place, e.g. 2026 for YC26.',
      type: 'number',
      validation: (rule) => rule.required().integer().min(1994).max(2100),
    }),
    defineField({
      name: 'kind',
      title: 'Kind',
      type: 'string',
      options: {
        list: [
          { title: 'Camp moment', value: 'moment' },
          { title: 'Group photo (people can download it)', value: 'group' },
        ],
        layout: 'radio',
      },
      initialValue: 'moment',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'caption',
      title: 'Caption',
      description: 'Optional. Never write names of young people here.',
      type: 'string',
      validation: (rule) => rule.max(120),
    }),
    defineField({
      name: 'featured',
      title: 'Featured',
      description: 'Shown larger and earlier in the gallery.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'placements',
      title: 'Also show on',
      description: 'Pick pages where this photo should also appear.',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Homepage photo row', value: 'home' },
          { title: 'About page', value: 'about' },
        ],
        layout: 'grid',
      },
    }),
    defineField({
      name: 'hidden',
      title: 'Hide from the website',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'order',
      title: 'Order',
      description: 'Lower numbers come first within a year.',
      type: 'number',
      initialValue: 100,
    }),
  ],
  orderings: [
    {
      title: 'Year, newest first',
      name: 'yearDesc',
      by: [
        { field: 'year', direction: 'desc' },
        { field: 'order', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: { media: 'image', year: 'year', kind: 'kind', caption: 'caption', hidden: 'hidden' },
    prepare: ({ media, year, kind, caption, hidden }) => ({
      media,
      title: caption || (kind === 'group' ? 'Group photo' : 'Camp moment'),
      subtitle: `${year ?? '—'}${hidden ? ' · hidden' : ''}`,
    }),
  },
})
