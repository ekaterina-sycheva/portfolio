import { validAssessment, colorsOf, mapPositions, sourceGaps } from './domain.js';

// Describes coverage of a research project, not the quality of its design.
export function researchProgress(project) {
  const brands = project.brands;
  const criteria = project.criteria.filter(item => !item.archived);
  const materialsByBrand = new Set(project.materials.map(item => item.brandId));
  const brandsWithMaterials = brands.filter(item => materialsByBrand.has(item.id)).length;
  const colorMaterials = project.materials.filter(item => item.includeColor !== false);
  const reviewedPalettes = colorMaterials.filter(item => item.palette?.confirmed && colorsOf(item).length > 0).length;
  const answers = new Map(project.assessments.map(item => [item.brandId + '/' + item.criterionId, item]));
  let answered = 0, stale = 0;
  for (const brand of brands) for (const criterion of criteria) {
    const answer = answers.get(brand.id + '/' + criterion.id);
    if (!answer) continue;
    if (answer.revision !== criterion.revision) { stale++; continue; }
    if (answer.status === 'na' || validAssessment(answer, criterion)) answered++;
  }
  const totalAnswers = brands.length * criteria.length;
  const placedPerMap = project.maps.map(map => mapPositions(project, map).filter(item => item.point).length);
  const mappedBrands = Math.max(0, ...placedPerMap);
  const findings = ['observations', 'hypotheses', 'recommendations'].filter(key => String(project.findings?.[key] || '').trim()).length;
  const stages = [
    { id: 'brief', done: !!project.objective.trim() && brands.length >= 2 },
    { id: 'materials', done: brands.length >= 2 && brandsWithMaterials === brands.length && sourceGaps(project) === 0 },
    { id: 'colors', done: colorMaterials.length > 0 && reviewedPalettes === colorMaterials.length },
    { id: 'analysis', done: totalAnswers > 0 && answered === totalAnswers },
    { id: 'maps', done: brands.length >= 2 && mappedBrands === brands.length },
    { id: 'findings', done: findings > 0 }
  ];
  return {
    stages, completed: stages.filter(item => item.done).length,
    brands: brands.length, brandsWithMaterials, materials: project.materials.length,
    colorMaterials: colorMaterials.length, reviewedPalettes,
    pendingPalettes: colorMaterials.length - reviewedPalettes,
    answered, totalAnswers, missingAnswers: totalAnswers - answered, stale,
    mappedBrands, findings, missingSources: sourceGaps(project)
  };
}
