import { type SchemaTypeDefinition } from 'sanity'
import { carousel3d } from './carousel3d'
import { galleryPhoto } from './galleryPhoto'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [carousel3d, galleryPhoto],
}
