import type { ProductRow, ProductDTO } from '../types';

export const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug
  FROM products p
  LEFT JOIN categories c ON p.category_id = c.id
`;

function parseSizes(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? '[]');
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Shapes a DB row for the API: sizes as an array, is_featured as a boolean,
 * and images as a URL. Uploaded images (data URLs) are served from
 * /api/products/:id/image so list responses stay small.
 */
export function toProductDTO(row: ProductRow, origin: string): ProductDTO {
  const { image_data, sizes, is_featured, ...rest } = row;
  let image_url: string | null = null;
  if (image_data?.startsWith('data:')) image_url = `${origin}/api/products/${row.id}/image`;
  else if (image_data) image_url = image_data;
  return {
    ...rest,
    category_name: row.category_name ?? null,
    category_slug: row.category_slug ?? null,
    sizes: parseSizes(sizes),
    is_featured: is_featured === 1,
    image_url,
  };
}
