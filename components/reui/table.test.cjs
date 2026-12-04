const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

require.extensions['.tsx'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, file);
require.extensions['.css'] = module => { module.exports = { __esModule: true, default: new Proxy({}, { get: (_, name) => String(name) }) }; };
const { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption, TableEmptyRow } = require('./table.tsx');
const element = React.createElement;

test('shared ReUI table retains caption, sorting state, row semantics and numeric alignment', () => {
  const html = renderToStaticMarkup(element(Table, { 'aria-label': 'Visitors', className: 'report', containerClassName: 'drawer' },
    element(TableCaption, null, 'Observed visitors'),
    element(TableHeader, null, element(TableRow, null, element(TableHead, { 'aria-sort': 'descending' }, 'Count'))),
    element(TableBody, null, element(TableRow, { 'aria-selected': true, tabIndex: 0, 'data-id': 'visitor-1' }, element(TableCell, { className: 'numeric', title: 'Exact count' }, 37)))));
  assert.match(html, /data-pattern="c-table-10"/);
  assert.match(html, /class="container drawer"/);
  assert.match(html, /role="region"/);
  assert.match(html, /scope="col"[^>]*aria-sort="descending"/);
  assert.match(html, /aria-selected="true"/);
  assert.match(html, /data-id="visitor-1"/);
  assert.match(html, /class="cell numeric"[^>]*title="Exact count">37/);
  assert.match(html, /<caption[^>]*>Observed visitors<\/caption>/);
});

test('empty results occupy the original columns and retain a useful status', () => {
  const html = renderToStaticMarkup(element(Table, null, element(TableBody, null, element(TableEmptyRow, { colSpan: 8 }, 'No requests match these filters.'))));
  assert.match(html, /colSpan="8"/i);
  assert.match(html, /data-slot="table-empty"[^>]*role="status"/);
  assert.match(html, /No requests match these filters\./);
});

test('every visible application table uses the shared ReUI entry point', () => {
  const root = path.resolve(__dirname, '../..');
  let shared = 0;
  const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(directory, entry.name)) : entry.name.endsWith('.tsx') ? [path.join(directory, entry.name)] : []);
  for (const file of [...walk(path.join(root, 'app')), ...walk(path.join(root, 'components'))]) {
    const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const importsShared = source.statements.some(node => ts.isImportDeclaration(node) && node.moduleSpecifier.text === '@/components/ui/table');
    const visit = node => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(source);
        if (tag === 'Table') { shared++; assert.ok(importsShared, `${file} must import the shared table`); }
        if (tag === 'table' && file !== path.join(__dirname, 'table.tsx')) {
          let hidden = false;
          for (let parent = node; parent; parent = parent.parent) {
            const opening = ts.isJsxElement(parent) ? parent.openingElement : ts.isJsxOpeningElement(parent) ? parent : null;
            if (opening?.attributes.properties.some(prop => ts.isJsxAttribute(prop) && prop.name.getText(source) === 'className' && /srOnly|sr-only/.test(prop.initializer?.getText(source) || ''))) hidden = true;
          }
          assert.ok(hidden, `${file} contains an unstandardized visible table`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  assert.ok(shared >= 17, 'Audit must cover reports, logs, keys, docs, pricing and previews');
});
