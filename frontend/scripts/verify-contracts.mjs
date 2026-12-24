import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import ts from 'typescript';

// Use the locked TypeScript compiler to load the dependency-free parser
// without adding another test framework or requiring a browser.
const source = await readFile(new URL('../src/lib/schemas.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext }
}).outputText;
const { ActivitySchema, BlogSchema, DestinationSchema, PaginatedSchema } =
  await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));

test('pagination preserves empty and unknown bounds, casts populated numeric fields', () => {
  const parsed = PaginatedSchema(DestinationSchema).parse({
    data: [], links: { first: '/p/1', last: '/p/1', prev: null, next: null },
    meta: { current_page: '1', from: null, to: null, total: 0, per_page: '10', last_page: 1 }
  });
  assert.equal(parsed.meta.current_page, 1);
  assert.equal(parsed.meta.from, null);
  assert.equal(parsed.meta.to, null);
  assert.equal(parsed.meta.total, 0);
  assert.equal(parsed.meta.per_page, 10);
  assert.equal(parsed.links.next, null);
  const missing = PaginatedSchema(DestinationSchema).parse({data: []});
  assert.equal(missing.meta.total, undefined);
  assert.equal(missing.links.next, undefined);
});

test('activity capacity respects numeric, null and missing values', () => {
  assert.equal(ActivitySchema.parse({id:'a', capacity:'12'}).capacity, 12);
  assert.equal(ActivitySchema.parse({id:'a', capacity:null}).capacity, null);
  assert.equal(ActivitySchema.parse({id:'a'}).capacity, undefined);
});

test('blog author and optional related article display fields have a predictable contract', () => {
  const blog = BlogSchema.parse({
    id: 'p', title: 'Example', author: {name: 'Writer', avatar: null, bio: 'A bio'},
    relatedBlogs: [{id: 4, title: 'Related', author: {name: 'Another'}, image: null}]
  });
  assert.equal(blog.author.name, 'Writer');
  assert.equal(blog.author.avatar, null);
  assert.equal(blog.relatedBlogs[0].id, '4');
  assert.equal(blog.relatedBlogs[0].author, 'Another');
  assert.equal(BlogSchema.parse({id:'p'}).relatedBlogs, undefined);
});
