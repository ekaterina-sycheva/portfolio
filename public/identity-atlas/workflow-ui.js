import { escapeHTML as esc } from './domain.js';
import { researchProgress } from './progress.js';

export function workflowGuide(project, lang = 'ru') {
  const tr = (ru, en) => lang === 'ru' ? ru : en;
  const p = researchProgress(project);
  const items = [
    ['brief', tr('Цель и выборка', 'Brief and sample'),
      !project.objective.trim() ? tr('Запишите, что хотите выяснить, и выберите бренды для сравнения.', 'Define what you want to learn and choose the brands to compare.') : tr(`Брендов в выборке: ${p.brands}. Для сравнения нужны хотя бы два.`, `${p.brands} brands in the sample. Compare at least two brands.`), 'data-a="project"'],
    ['materials', tr('Материалы и источники', 'Materials and sources'),
      tr(`Материалы есть у ${p.brandsWithMaterials} из ${p.brands} брендов. Сохраняйте ссылку или название источника.`, `${p.brandsWithMaterials} of ${p.brands} brands have materials. Keep a source URL or title.`), p.brands ? 'data-a="upload"' : 'data-a="brand-new"'],
    ['colors', tr('Проверка палитр', 'Review palettes'),
      tr(`Проверено ${p.reviewedPalettes} из ${p.colorMaterials} палитр. Фон и фотографии могут влиять на цвета.`, `${p.reviewedPalettes} of ${p.colorMaterials} palettes reviewed. Backgrounds and photos can affect the colors.`), 'data-view="colors"'],
    ['analysis', tr('Визуальные критерии', 'Visual criteria'),
      tr(`Заполнено ${p.answered} из ${p.totalAnswers} значений. Прикладывайте примеры к оценкам.`, `${p.answered} of ${p.totalAnswers} entries completed. Link your assessments to examples.`), 'data-view="analysis"'],
    ['maps', tr('Карта сравнения', 'Comparison map'),
      tr(`На карте размещено до ${p.mappedBrands} из ${p.brands} брендов. Подпишите оси и обоснуйте позиции.`, `Up to ${p.mappedBrands} of ${p.brands} brands placed on a map. Label the axes and explain positions.`), 'data-view="maps"'],
    ['findings', tr('Выводы и отчёт', 'Findings and report'),
      p.findings ? tr(`Заполнено разделов с выводами: ${p.findings}. Проверьте текст перед экспортом.`, `${p.findings} findings sections completed. Review the text before exporting.`) : tr('Запишите наблюдения, гипотезы отличия и рекомендации.', 'Write your observations, differentiation hypotheses and recommendations.'), 'data-a="write-findings"']
  ];
  return `<details class="workflow-guide" ${project.materials.length ? '' : 'open'}>
    <summary><span>${tr('План исследования', 'Research plan')}</span><span class="workflow-count">${tr(`Завершено этапов: ${p.completed} из ${p.stages.length}`, `${p.completed} of ${p.stages.length} stages complete`)}</span></summary>
    <p class="workflow-intro">${tr('Двигайтесь в своём порядке. План показывает заполненность данных. Отчёт можно выгрузить на любом этапе.', 'Work in any order. The plan tracks data coverage. You can export a report at any stage.')}</p>
    <ul class="workflow-steps">${items.map(([id, title, description, action]) => {
      const done = p.stages.find(item => item.id === id).done;
      return `<li><button type="button" class="workflow-step ${done ? 'complete' : ''}" ${action}><span class="workflow-step-head"><span class="workflow-title">${title}</span><span class="workflow-state">${done ? tr('Готово', 'Done') : tr('Продолжить', 'Continue')}</span></span><span class="workflow-description">${esc(description)}</span></button></li>`;
    }).join('')}</ul>
  </details>`;
}

export function reportChecks(project, lang = 'ru') {
  const tr = (ru, en) => lang === 'ru' ? ru : en;
  const p = researchProgress(project);
  const enabled = id => project.report.some(section => section.id === id && section.included);
  const issues = [];
  if (enabled('brief') && !project.objective.trim()) issues.push([tr('Не указана цель исследования.', 'The research objective is empty.'), 'data-a="project"', tr('Задать цель', 'Set objective')]);
  if (enabled('materials') && p.brandsWithMaterials < p.brands) issues.push([tr(`Бренды без материалов: ${p.brands - p.brandsWithMaterials}.`, `${p.brands - p.brandsWithMaterials} brands have no materials.`), 'data-view="board"', tr('К материалам', 'Review materials')]);
  if ((enabled('sources') || enabled('materials')) && p.missingSources) issues.push([tr(`Материалы без источника: ${p.missingSources}.`, `${p.missingSources} materials have no source.`), 'data-a="review-sources"', tr('Добавить источники', 'Add sources')]);
  if (enabled('colors') && p.pendingPalettes) issues.push([tr(`Непроверенные палитры: ${p.pendingPalettes}.`, `${p.pendingPalettes} palettes need review.`), 'data-view="colors"', tr('Проверить цвета', 'Review colors')]);
  if (enabled('analysis') && p.missingAnswers) issues.push([tr(`Нет актуального значения в ${p.missingAnswers} из ${p.totalAnswers} ячеек${p.stale ? `, из них ${p.stale} нужно проверить после изменения критерия` : ''}.`, `${p.missingAnswers} of ${p.totalAnswers} entries need a current value${p.stale ? `, including ${p.stale} affected by criterion changes` : ''}.`), 'data-view="analysis"', tr('К критериям', 'Review criteria')]);
  if (enabled('maps') && p.mappedBrands < p.brands) issues.push([tr('Не все бренды размещены хотя бы на одной карте.', 'No map includes positions for every brand yet.'), 'data-view="maps"', tr('К картам', 'Review maps')]);
  if (enabled('findings') && !p.findings) issues.push([tr('Выводы пока не заполнены.', 'The findings are still empty.'), 'data-a="write-findings"', tr('Написать выводы', 'Write findings')]);
  if (!p.brands) issues.unshift([tr('В исследовании пока нет брендов.', 'There are no brands in this research yet.'), 'data-a="brand-new"', tr('Добавить бренд', 'Add brand')]);
  if (!issues.length) return `<div class="report-review complete"><p>${tr('В выбранных разделах нет пропусков по основным проверкам. Перед отправкой перечитайте выводы и обоснования.', 'The selected sections pass the basic coverage checks. Review your findings and reasoning before sharing.')}</p></div>`;
  return `<details class="report-review"><summary>${tr('Перед экспортом', 'Before exporting')}<span class="workflow-count">${tr(`Что проверить: ${issues.length}`, `${issues.length} items to review`)}</span></summary><p class="workflow-intro">${tr('Это подсказки для проверки. Они не мешают выгрузить промежуточный отчёт.', 'These checks are reminders. You can still export a report in progress.')}</p><ul>${issues.map(([message, action, label]) => `<li><span>${esc(message)}</span><button type="button" class="btn small" ${action}>${label}</button></li>`).join('')}</ul></details>`;
}
