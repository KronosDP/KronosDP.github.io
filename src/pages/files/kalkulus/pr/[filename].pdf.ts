import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Publish the original archive URLs from the same PDFs used by the practice portal.
export async function getStaticPaths() {
  const data = JSON.parse(await readFile('public/kalkulus/problems_data.json', 'utf8')) as {
    prs: { pr_number: number; pdf_url: string; sol_pdf_url: string }[];
  };
  return data.prs.flatMap(pr => {
    const filename = 'Kalkulus1_SP2026_PR_' + pr.pr_number;
    return [
      { params: { filename }, props: { source: pr.pdf_url } },
      { params: { filename: filename + '_Solusi' }, props: { source: pr.sol_pdf_url } },
    ];
  });
}

export const GET: APIRoute = async ({ props }) => {
  const pdf = await readFile(join('public/kalkulus', props.source));
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf' } });
};
