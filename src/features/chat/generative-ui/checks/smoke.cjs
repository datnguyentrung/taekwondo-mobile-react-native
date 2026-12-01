// Kiểm tra thuần TypeScript/Node; không cần giả lập thiết bị hay React Native.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(root).filter(f => /\.tsx?$/.test(f));
for (const f of files) {
  const result = ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'), {fileName:f, compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},reportDiagnostics:true});
  assert.equal(result.diagnostics?.length ?? 0,0,`Syntax: ${f}`);
}
const previous = require.extensions['.ts'];
require.extensions['.ts'] = (mod,filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText,filename);
try {
  const {COMPONENT_TYPES,COMPONENT_GROUPS}=require('../types.ts');
  const registry=ts.createSourceFile('registry.ts',fs.readFileSync(path.join(root,'registry.ts'),'utf8'),ts.ScriptTarget.Latest,true);
  let names=[];
  function visit(n){if(ts.isVariableDeclaration(n)&&n.name.getText(registry)==='registry'){let v=n.initializer;if(ts.isSatisfiesExpression(v))v=v.expression;if(ts.isObjectLiteralExpression(v))names=v.properties.map(p=>p.name.getText(registry));}ts.forEachChild(n,visit);}
  visit(registry);
  assert.equal(COMPONENT_TYPES.length,66);assert.equal(new Set(names).size,66);assert.deepEqual([...names].sort(),[...COMPONENT_TYPES].sort());
  assert.deepEqual(Object.values(COMPONENT_GROUPS).flat().sort(),[...COMPONENT_TYPES].sort());
  const {normalizeColumns,getCell}=require('../table-model.ts');
  const row={price:1200000,name:'Cơ bản',id:'123-456'};
  const columns=normalizeColumns([{key:'name',label:'Lớp'},{key:'price',label:'Học phí',format:'currency'},{key:'id',hidden:true}], [row]);
  assert.equal(columns.length,2);assert.equal(getCell(row,columns[0]),'Cơ bản');assert.equal(getCell(row,columns[1]),1200000);assert.equal(columns[1].align,'right');assert.ok(columns.every(c=>c.width>=64));
  const filtered=normalizeColumns([{key:'a',hidden:true},{key:'b'}],[[1,2]]);assert.equal(getCell([1,2],filtered[0]),2);
  const {validate,validDate,initialValue,format}=require('../utils.ts');
  assert.equal(validDate('2026-02-29'),false);assert.equal(validDate('2028-02-29'),true);assert.ok(validate({id:'a',type:'email_input',props:{required:true}},'bad'));assert.ok(validate({id:'b',type:'date_range_picker',props:{}},{start:'2026-12-02',end:'2026-12-01'}));assert.deepEqual(initialValue({id:'c',type:'checkbox_group',props:{}}),[]);assert.ok(format(1200000,'currency','VND').includes('1.200.000'));
  console.log(`PASS: ${files.length} source files transpile; registry/group coverage 66/66; table mapping, hidden columns, formatting, defaults and validation.`);
  try { require.resolve('zod'); } catch { console.log('SKIP: adapter integration (zod not installed in this runtime).'); process.exitCode=0; return; }
  const {adaptA2uiMessages,TBOT_CATALOG_ID}=require('../a2ui-adapter.ts');
  const message={version:'1.0',createSurface:{surfaceId:'surface-1',catalogId:TBOT_CATALOG_ID,components:[{id:'root',component:'section',children:['table'],items:[{label:'kept'}]},{id:'table',component:'data_table',columns:['name'],rows:{'@path':'/rows'}}],dataModel:{rows:[{name:'Cơ bản'}]}}};
  const result=adaptA2uiMessages([message],'m1');assert.equal(result[0].messageId,'m1:surface-1');assert.deepEqual(result[0].content[0].props.items,[{label:'kept'}]);assert.deepEqual(result[0].content[0].children[0].props.rows,[{name:'Cơ bản'}]);console.log('PASS: adapter integration.');
} finally {if(previous)require.extensions['.ts']=previous;else delete require.extensions['.ts'];}
