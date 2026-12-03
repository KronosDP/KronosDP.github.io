import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse } from 'parse5';

const origin = 'https://kronosdp.github.io';
const files = new Set();
const pages = new Map();

function collectReferences(node, page) {
  for (const { name, value } of node.attrs ?? []) {
    if (name === 'id' || (node.tagName === 'a' && name === 'name')) page.ids.add(value);
    if (value && ['href', 'src', 'poster'].includes(name)) page.links.push(value);
  }
  for (const child of node.childNodes ?? []) collectReferences(child, page);
}

async function readDirectory(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + '/' + entry.name;
    const localPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      await readDirectory(localPath, path);
    } else if (entry.isFile()) {
      files.add(path);
      if (entry.name.endsWith('.html')) {
        const page = { ids: new Set(), links: [] };
        collectReferences(parse(await readFile(localPath, 'utf8')), page);
        pages.set(path, page);
      }
    }
  }
}

await readDirectory('dist');
if (!pages.has('/index.html')) throw new Error('Build the site before checking links.');

// The homework viewer adds its PDF links, figures, and fragment targets at runtime.
const portal = pages.get('/kalkulus/index.html');
const data = JSON.parse(await readFile('dist/kalkulus/problems_data.json', 'utf8'));
for (const pr of data.prs) {
  portal.ids.add('pr' + pr.pr_number);
  portal.ids.add('pr' + pr.pr_number + '-problems');
  portal.ids.add('pr' + pr.pr_number + '-solutions');
  portal.links.push(pr.pdf_url, pr.sol_pdf_url);
  for (const [index, topic] of pr.topics.entries()) {
    for (const problem of topic.problems) {
      const suffix = `-pr${pr.pr_number}-t${index + 1}-p${problem.id}`;
      portal.ids.add('prob' + suffix);
      portal.ids.add('sol' + suffix);
      collectReferences(parse(problem.problem_html), portal);
      collectReferences(parse(problem.solution_html), portal);
    }
  }
}

const errors = new Set();
let checked = 0;
for (const [source, page] of pages) {
  const base = new URL(source.replace(/\/index\.html$/, '/'), origin);
  for (const ref of page.links) {
    const url = new URL(ref, base);
    if (url.origin !== origin) continue;
    checked++;
    const path = decodeURIComponent(url.pathname);
    const target = [path, path.replace(/\/$/, '') + '/index.html'].find(candidate => files.has(candidate));
    if (!target) {
      errors.add(`${source} links to missing file ${ref}`);
    } else if (url.hash && pages.has(target) && !pages.get(target).ids.has(decodeURIComponent(url.hash.slice(1)))) {
      errors.add(`${source} links to missing section ${ref}`);
    }
  }
}
if (errors.size) throw new Error([...errors].join('\n'));
console.log(`Checked ${checked} internal references across ${pages.size} HTML documents.`);
