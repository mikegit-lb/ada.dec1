// Pure course-state rules shared by browser code and dependency-free Node tests.
const CourseState = (() => {
  const normalizeCompleted = (savedIds, topics) => {
    if (!Array.isArray(savedIds)) return [];
    const valid = new Set(topics.map(t => t.id));
    return [...new Set(savedIds.filter(id => typeof id === 'string' && valid.has(id)))];
  };

  const getProgress = (doneIds, topics) => {
    const done = normalizeCompleted(doneIds, topics).length;
    const total = topics.length;
    return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
  };

  const shuffled = (items, random) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const buildDaily = ({ date, doneIds, topics, random = Math.random }) => {
    const completed = normalizeCompleted(doneIds, topics);
    const completedSet = new Set(completed);
    const fresh = topics.filter(t => !completedSet.has(t.id)).map(t => t.id);
    const review = shuffled(completed, random);
    const tasks = [];
    const add = ids => ids.forEach(id => {
      if (tasks.length < 5 && !tasks.includes(id)) tasks.push(id);
    });
    add(fresh.slice(0, 3));
    add(review.slice(0, 2));
    add(shuffled([...fresh.slice(3), ...review.slice(2)], random));
    return { date, tasks, status: tasks.map(() => false), celebrated: false };
  };

  const applyDailyActivity = (daily, topicId) => {
    if (!daily || !Array.isArray(daily.tasks) || !daily.tasks.includes(topicId)) {
      return { daily, justCompleted: false };
    }
    const status = daily.tasks.map((_, i) => Boolean(daily.status && daily.status[i]));
    const wasComplete = status.length > 0 && status.every(Boolean);
    status[daily.tasks.indexOf(topicId)] = true;
    const isComplete = status.every(Boolean);
    const justCompleted = !wasComplete && !daily.celebrated && isComplete;
    return {
      daily: { ...daily, status, celebrated: Boolean(daily.celebrated || wasComplete || isComplete) },
      justCompleted
    };
  };

  const getNextStreak = (streak, today, yesterday) => {
    const current = streak && Number.isInteger(streak.count) && streak.count >= 0
      ? streak : { count: 0, lastDate: '' };
    if (current.lastDate === today) return current;
    return {
      count: current.lastDate === yesterday ? current.count + 1 : 1,
      lastDate: today
    };
  };

  const createAdvanceGuard = () => {
    let pending = false;
    return {
      tryStart() {
        if (pending) return false;
        pending = true;
        return true;
      },
      reset() { pending = false; }
    };
  };

  const RESET_KEYS = Object.freeze([
    'lunaStars', 'lunaDone', 'lunaStreak', 'lunaDaily',
    'lunaMistakes', 'lunaWriting', 'lunaSyncQueue'
  ]);

  return Object.freeze({
    normalizeCompleted, getProgress, buildDaily, applyDailyActivity,
    getNextStreak, createAdvanceGuard, RESET_KEYS
  });
})();
