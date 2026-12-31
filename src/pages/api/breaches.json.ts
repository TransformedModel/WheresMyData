import type { APIRoute } from 'astro';
import { dataset } from '../../lib/data';

export const GET: APIRoute = () => {
  return new Response(JSON.stringify(dataset, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
