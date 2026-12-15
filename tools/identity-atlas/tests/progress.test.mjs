import test from 'node:test';
import assert from 'node:assert/strict';
import { newProject, uid, frequencies } from '../../../public/identity-atlas/domain.js';
import { researchProgress } from '../../../public/identity-atlas/progress.js';

function completeResearch() {
  const p = newProject('Research coverage');
  p.objective = 'Compare the visual identities of two studios.';
  p.brands = ['A', 'B'].map(name => ({id:uid(), name, role:'competitor'}));
  p.materials = p.brands.map(brand => ({
    id:uid(), brandId:brand.id, sourceTitle:'Official brand page', sourceUrl:'',
    includeColor:true, palette:{confirmed:true, automaticColors:[{hex:'#254dd4',share:100}]}
  }));
  p.assessments = p.brands.flatMap(brand => p.criteria.map(c => ({
    brandId:brand.id, criterionId:c.id, revision:c.revision, status:'value',
    value:c.type==='scale'?3:c.type==='multi'?[0]:c.type==='text'?'Observed in the examples':0
  })));
  p.maps[0].points = Object.fromEntries(p.brands.map((brand,i) => [brand.id,{x:25+i*50,y:50}]));
  p.findings.observations = 'Both use geometric shapes.';
  return p;
}

test('an empty project has no completed stages even though a default map exists', () => {
  const p = researchProgress(newProject());
  assert.equal(p.completed,0);
  assert.equal(p.totalAnswers,0);
  assert.equal(p.mappedBrands,0);
  assert.equal(p.stages.find(s=>s.id==='maps').done,false);
});

test('coverage requires every selected brand and does not mistake one populated map for a full sample', () => {
  const project = completeResearch();
  assert.equal(researchProgress(project).completed,6);
  project.materials.pop();
  delete project.maps[0].points[project.brands[1].id];
  const p = researchProgress(project);
  assert.equal(p.brandsWithMaterials,1);
  assert.equal(p.mappedBrands,1);
  assert.equal(p.stages.find(s=>s.id==='materials').done,false);
  assert.equal(p.stages.find(s=>s.id==='maps').done,false);
});

test('not-applicable answers complete an entry without joining the statistical denominator', () => {
  const project = completeResearch();
  project.assessments[0].status = 'na';
  project.assessments[0].value = null;
  const p = researchProgress(project);
  assert.equal(p.answered,p.totalAnswers);
  assert.equal(frequencies(project,project.criteria[0]).n,1);
});

test('old revisions require review and archived criteria are excluded from the checklist', () => {
  const project = completeResearch(), c = project.criteria[0];
  c.revision++;
  let p = researchProgress(project);
  assert.equal(p.stale,2);
  assert.equal(p.missingAnswers,2);
  c.archived = true;
  p = researchProgress(project);
  assert.equal(p.stale,0);
  assert.equal(p.answered,p.totalAnswers);
  assert.equal(p.totalAnswers,18);
});

test('excluded images do not block palette review and whitespace does not count as a source', () => {
  const project = completeResearch();
  project.materials[0].palette.confirmed = false;
  project.materials[0].sourceTitle = '  ';
  const before = researchProgress(project);
  assert.equal(before.pendingPalettes,1);
  assert.equal(before.missingSources,1);
  project.materials[0].includeColor = false;
  const after = researchProgress(project);
  assert.equal(after.pendingPalettes,0);
  assert.equal(after.stages.find(s=>s.id==='colors').done,true);
});
