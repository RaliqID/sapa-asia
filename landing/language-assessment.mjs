export const PASS_ACCURACY_PCT = 70;

export function createAssessmentSession() {
  return {
    listen: null,
    build: null,
    dialogue: {},
    remediIds: null,
    awarded: false,
  };
}

export function getDialogueTurnIds(topic) {
  const turns = Array.isArray(topic?.dialogue?.turns) ? topic.dialogue.turns : [];
  return turns.map((_, idx) => `dlg:${idx}`);
}

export function getRequiredItemIds(topic, session) {
  if (Array.isArray(session?.remediIds) && session.remediIds.length > 0) {
    return session.remediIds;
  }
  return ['listen', 'build', ...getDialogueTurnIds(topic)];
}

export function isItemAnswered(itemId, session) {
  if (!session) return false;
  if (itemId === 'listen') return Boolean(session.listen);
  if (itemId === 'build') return Boolean(session.build);
  if (itemId.startsWith('dlg:')) {
    const idx = Number(itemId.slice(4));
    return Boolean(session.dialogue?.[idx]);
  }
  return false;
}

export function isStepUnlocked(stepId, topic, session, entry) {
  if (stepId === 'materi' || stepId === 'practice') return true;
  if (entry?.completed && !session?.remediIds) return true;
  const needListen = !session?.remediIds || session.remediIds.includes('listen');
  const needBuild = !session?.remediIds || session.remediIds.includes('build');
  const listenDone = !needListen || isItemAnswered('listen', session);
  const buildDone = !needBuild || isItemAnswered('build', session);
  if (stepId === 'dialogue') return listenDone && buildDone;
  if (stepId === 'summary') {
    const allIds = getRequiredItemIds(topic, session);
    return allIds.every(id => isItemAnswered(id, session));
  }
  return false;
}

export function computeLessonScore(topic, session) {
  const allIds = ['listen', 'build', ...getDialogueTurnIds(topic)];
  let correct = 0;
  let answered = 0;
  const mistakes = [];

  for (const id of allIds) {
    let rec = null;
    if (id === 'listen') rec = session?.listen || null;
    else if (id === 'build') rec = session?.build || null;
    else if (id.startsWith('dlg:')) rec = session?.dialogue?.[Number(id.slice(4))] || null;
    if (!rec) continue;
    answered += 1;
    if (rec.correct) {
      correct += 1;
    } else {
      mistakes.push({
        id,
        label: rec.label || id,
        chosen: rec.chosen || '',
        expected: rec.expected || '',
        explanation: rec.explanation || '',
        speakText: rec.speakText || '',
        speakLang: rec.speakLang || 'id-ID',
      });
    }
  }

  const total = allIds.length;
  const requiredIds = getRequiredItemIds(topic, session);
  const isAllAnswered = requiredIds.every(id => isItemAnswered(id, session));
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const passed = isAllAnswered && pct >= PASS_ACCURACY_PCT;
  const stars = !passed ? 0 : (pct === 100 ? 3 : 2);
  return { total, answered, correct, wrong: mistakes.length, pct, stars, passed, isAllAnswered, mistakes };
}

export function buildRemediSession(topic, prevSession) {
  const score = computeLessonScore(topic, prevSession);
  const next = createAssessmentSession();
  next.remediIds = score.mistakes.map(m => m.id);
  if (!next.remediIds.includes('listen') && prevSession?.listen) next.listen = prevSession.listen;
  if (!next.remediIds.includes('build') && prevSession?.build) next.build = prevSession.build;
  for (const turnId of getDialogueTurnIds(topic)) {
    const idx = Number(turnId.slice(4));
    if (!next.remediIds.includes(turnId) && prevSession?.dialogue?.[idx]) {
      next.dialogue[idx] = prevSession.dialogue[idx];
    }
  }
  return next;
}

export function firstUnansweredDestination(topic, session) {
  const req = getRequiredItemIds(topic, session);
  const nextId = req.find(id => !isItemAnswered(id, session));
  if (!nextId) return { step: 'summary', practiceSub: 'listen' };
  if (nextId === 'listen') return { step: 'practice', practiceSub: 'listen' };
  if (nextId === 'build') return { step: 'practice', practiceSub: 'build' };
  return { step: 'dialogue', practiceSub: 'listen' };
}
