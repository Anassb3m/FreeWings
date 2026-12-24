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

// Exercise the installed React Router runtime against the application's actual static JSX routes.
// This is not a browser-rendered authentication or end-to-end payment test.
const appSource = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8');
const appAst = ts.createSourceFile('App.tsx', appSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const routeDefinitions = [];
const elementsByPath = new Map();
function collectRoutes(node) {
  if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(appAst) === 'Route') {
    const props = node.attributes.properties.filter(ts.isJsxAttribute);
    const path = props.find(prop => prop.name.getText(appAst) === 'path')?.initializer;
    const element = props.find(prop => prop.name.getText(appAst) === 'element')?.initializer;
    if (path && ts.isStringLiteral(path)) {
      routeDefinitions.push({ id: path.text, path: path.text });
      elementsByPath.set(path.text, element?.getText(appAst));
    }
  }
  ts.forEachChild(node, collectRoutes);
}
collectRoutes(appAst);

const { createMemoryRouter, matchRoutes } = await import('react-router-dom');
const matchedPath = url => matchRoutes(routeDefinitions, url)?.at(-1);

test('router runtime resolves detail, role-specific splat and fallback routes from App.tsx', () => {
  const destination = matchedPath('/destinations/atlas-123');
  assert.equal(destination.route.path, '/destinations/:id');
  assert.equal(destination.params.id, 'atlas-123');
  assert.equal(matchedPath('/dashboard/admin/payments').route.path, '/dashboard/admin/*');
  assert.equal(elementsByPath.get('/dashboard/admin/*'), '{adminDashboard}');
  assert.equal(matchedPath('/professional/tours').route.path, '/professional/*');
  assert.equal(elementsByPath.get('/professional/*'), '{professionalDashboard}');
  assert.equal(matchedPath('/user/bookings').route.path, '/user/*');
  assert.equal(elementsByPath.get('/user/*'), '{travelerDashboard}');
  assert.equal(matchedPath('/unknown-page').route.path, '*');
});

test('router runtime preserves payment return query and protected-route login state', async () => {
  const router = createMemoryRouter(routeDefinitions, { initialEntries: ['/dashboard/traveler/bookings'] });
  try {
    const from = router.state.location;
    await router.navigate('/auth/login', { replace: true, state: { from } });
    assert.equal(router.state.location.pathname, '/auth/login');
    assert.equal(router.state.location.state.from.pathname, '/dashboard/traveler/bookings');
    await router.navigate('/payment/cmi/success?booking_id=synthetic-test');
    assert.equal(router.state.matches.at(-1).route.path, '/payment/cmi/success');
    assert.equal(new URLSearchParams(router.state.location.search).get('booking_id'), 'synthetic-test');
    await router.navigate('/payment/cmi/failure?booking_id=synthetic-test');
    assert.equal(router.state.matches.at(-1).route.path, '/payment/cmi/failure');
  } finally {
    router.dispose();
  }
});
