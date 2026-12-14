export const lessonTitles = ['Meet the market', 'Read the trend', 'Understand pullbacks', 'Define risk',
  'Practice entries', 'Manage exits', 'Review a session'];

const drillChapters = new Map([
  ['Trend Confirmation', 1], ['Continuation Recognition', 2], ['Entries', 4],
  ['Exits', 5], ['Avoiding Chase Trades', 4]
]);

export const practiceMarket = state => state.journey.market === 'bitcoin' ? 'bitcoin' : 'gold';
export const lessonChapter = drill => drillChapters.get(drill);

export function lessonRoute(market, chapter, drill) {
  const focus = lessonChapter(drill) === chapter ? '/' + encodeURIComponent(drill) : '';
  return 'academy/' + market + '/' + chapter + '/reinforce' + focus;
}

export function recommendLesson(state, rounds) {
  const evidence = [];
  for (const [drill, chapter] of drillChapters) {
    const decisions = rounds.filter(round => round.drill === drill && round.review?.conviction === 'high');
    const attempts = decisions.length;
    const misses = decisions.filter(round => !round.correct).length;
    if (attempts >= 3 && misses >= 2 && misses / attempts >= .4) {
      evidence.push({ drill, chapter, attempts, misses });
    }
  }
  evidence.sort((a, b) => b.misses / b.attempts - a.misses / a.attempts || b.attempts - a.attempts);
  const market = practiceMarket(state);
  if (evidence.length) return { market, ...evidence[0] };
  const next = !state.journey.completed[market] ? 0 : lessonTitles.findIndex((_, index) =>
    index > 0 && !state.journey.skills[market]?.includes(index));
  return { market, chapter: next < 0 ? 6 : next, revisit: next < 0 };
}

export function recommendationReason(recommendation) {
  const { drill, attempts, misses, revisit } = recommendation;
  if (drill) return `You missed ${misses} of ${attempts} clear ${drill} setups this session. Revisit the decision rules before your next reps.`;
  if (revisit) return 'Your market journey is complete. Use this lesson to reflect on the decisions and outcomes from this session.';
  return 'This session has limited evidence of a recurring weakness. Continue with the next lesson in your market journey.';
}

export function cleanRecommendation(value) {
  if (!value || !['gold', 'bitcoin'].includes(value.market) || !lessonTitles[value.chapter] ||
      !Number.isInteger(value.chapter)) return undefined;
  const { market, chapter, drill, attempts, misses } = value;
  if (lessonChapter(drill) === chapter && Number.isInteger(attempts) && attempts >= 3 && attempts <= 10 &&
      Number.isInteger(misses) && misses >= 2 && misses <= attempts && misses / attempts >= .4) {
    return { market, chapter, drill, attempts, misses };
  }
  return { market, chapter, revisit: value.revisit === true };
}
