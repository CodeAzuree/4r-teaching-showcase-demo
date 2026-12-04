(() => {
  'use strict';

  const profiles = [
    { id: 'A', growth: 18, study: 104, tutoring: 70, trial: 43, test: 63, progress: 16, refund: 3,
      scale: 1.2, spread: 7, projects: [[0, [3, 2, 2]], [1, [2, 2]], [3, [2]]] },
    { id: 'B', growth: 23, study: 109, tutoring: 78, trial: 48, test: 75, progress: 21, refund: 2,
      scale: 1.35, spread: 8, projects: [[0, [3, 2]], [1, [3, 2, 2]], [2, [2]]] },
    { id: 'C', growth: 15, study: 96, tutoring: 69, trial: 44, test: 67, progress: 16, refund: 3,
      scale: .9, spread: 8, projects: [[0, [2, 2]], [1, [3, 2]], [3, [1]]] },
    { id: 'D', growth: 16, study: 111, tutoring: 78, trial: 47, test: 73, progress: 18, refund: 3,
      scale: 1.15, spread: 9, projects: [[0, [4, 3]], [1, [2, 2]], [2, [2]]] },
    { id: 'E', growth: 15, study: 98, tutoring: 68, trial: 43, test: 66, progress: 18, refund: 3,
      scale: .75, spread: 9, projects: [[0, [3, 2]], [1, [2]]] },
    { id: 'F', growth: 17, study: 93, tutoring: 71, trial: 44, test: 70, progress: 15, refund: 3,
      scale: 1.05, spread: 8, projects: [[0, [2, 2]], [1, [3, 2]], [3, [2]]] },
    { id: 'G', growth: 14, study: 94, tutoring: 67, trial: 43, test: 66, progress: 15, refund: 3,
      scale: 1.5, spread: 9, projects: [[0, [3, 2, 4]], [1, [3, 2]], [3, [2, 1]]] },
    { id: 'H', growth: 18, study: 94, tutoring: 70, trial: 43, test: 65, progress: 16, refund: 3,
      scale: 1.25, spread: 8, projects: [[0, [3, 3, 2]], [1, [3, 2]], [2, [2]]] },
    { id: 'I', growth: 14, study: 93, tutoring: 64, trial: 41, test: 53, progress: 13, refund: 3,
      scale: 0.8, spread: 11, projects: [[0, [4, 2]], [1, [2]], [2, [2, 2]], [3, [3]]] },
    { id: 'J', growth: 21, study: 107, tutoring: 79, trial: 45, test: 68, progress: 15, refund: 2,
      scale: 0.28, spread: 12, projects: [[0, [1]], [2, [2]], [3, [1]]] },
    { id: 'K', growth: 19, study: 103, tutoring: 72, trial: 44, test: 69, progress: 19, refund: 3,
      scale: 1.1, spread: 13, projectStarts: { 2: '2026-09' }, projects: [[0, [3, 1]], [1, [2, 3, 2]], [2, [2, 3]], [3, [1, 2]]] },
    { id: 'L', growth: 16, study: 99, tutoring: 74, trial: 45, test: 73, progress: 17, refund: 3,
      scale: 1.35, completion: 18, spread: 5, projects: [[0, [3, 4, 2]], [1, [3, 2]]] },
    { id: 'N', growth: 22, study: 104, tutoring: 77, trial: 48, test: 73, progress: 19, refund: 3,
      scale: 1.05, grading: 30, spread: 5, projects: [[0, [3, 2]], [1, [3, 2, 2]], [2, [2]]] },
    { id: 'O', growth: 15, study: 94, tutoring: 71, trial: 54, test: 65, progress: 16, refund: 4,
      scale: 1.05, trialVolume: 0.24, spread: 7, projects: [[0, [2, 3]], [1, [3, 1]]] },
    { id: 'P', growth: 26, study: 122, tutoring: 88, trial: 51, test: 80, progress: 24, refund: 2,
      scale: 2.45, spread: 8, projects: [[0, [4, 4, 3, 3]], [1, [4, 3, 4]], [2, [3, 3]], [3, [3, 2]]] },
    { id: 'R', growth: 17, study: 100, tutoring: 69, trial: 43, test: 64, progress: 17, refund: 3,
      scale: 0.85, spread: 15, projects: [[1, [3, 2, 4]]] }
  ];
  const projectTypes = [
    { name: '雅思', enrollmentRate: 465, graduationRate: 275, tuition: 4900 },
    { name: '托福', enrollmentRate: 529, graduationRate: 320, tuition: 5250 },
    { name: 'SAT', enrollmentRate: 303, graduationRate: 0, tuition: 5600 },
    { name: '留学预备', enrollmentRate: 365, graduationRate: 0, tuition: 3800 }
  ];
  const teamNumbers = ['一', '二', '三', '四'];
  const monthlyOverrides = [
    {
      scope: 'A-1-1-1', overrides: [
        { month: '2026-08', teacher: { testVolume: 5.7, assignment: 15 } },
        { month: '2026-09', teacher: { testVolume: 5.1, assignment: 21 } },
        { month: '2026-10', teacher: { testVolume: 3.1, assignment: 59 } }
      ]
    },
    {
      scope: 'A-1-2-1', overrides: [
        { month: '2026-11', teacher: { testVolume: 5.8, assignment: 13 } }
      ]
    },
    {
      scope: 'B-2-1', overrides: [
        { month: '2026-07', teacher: { testVolume: 2.4, completion: 11 } },
        { month: '2026-08', teacher: { testVolume: 2, completion: 19 } },
        { month: '2026-09', teacher: { testVolume: 1.25, completion: 42 } }
      ]
    },
    {
      scope: 'C-2', overrides: [
        { month: '2026-07', project: { enrollmentVolume: .68, rosterVolume: 1 } },
        { month: '2026-08', project: { enrollmentVolume: .8, rosterVolume: .98 } },
        { month: '2026-10', project: { enrollmentVolume: 1.17, rosterVolume: 1.09 } }
      ]
    },
    {
      scope: 'D-1', overrides: [
        { month: '2026-08', project: { graduationVolume: 2.1, progress: 2 } },
        { month: '2026-09', project: { graduationVolume: 1.85, progress: 6 } },
        { month: '2026-10', project: { graduationVolume: 1.1, progress: 19 } }
      ]
    },
    {
      scope: 'E-1-1', overrides: [
        { month: '2026-08', teacher: { lessonVolume: 2.3, tutoring: 35 } },
        { month: '2026-09', teacher: { lessonVolume: 1.9, tutoring: 49 } },
        { month: '2026-10', teacher: { lessonVolume: 1.35, tutoring: 65 } }
      ]
    },
    {
      scope: 'F-2', overrides: [
        { month: '2026-09', project: { rosterVolume: .52, refund: 16 } },
        { month: '2026-10', project: { rosterVolume: .76, refund: 10 } },
        { month: '2026-11', project: { rosterVolume: .98, refund: 4 } }
      ]
    },
    {
      scope: 'G-1-1-1', overrides: [
        { month: '2026-07', teacher: { testVolume: 5.6, assignment: 12 } },
        { month: '2026-08', teacher: { testVolume: 5.2, assignment: 17 } },
        { month: '2026-09', teacher: { testVolume: 4.8, assignment: 23 } },
        { month: '2026-10', teacher: { testVolume: 3.5, assignment: 56 } },
        { month: '2026-11', teacher: { testVolume: 2.4, assignment: 70 } }
      ]
    },
    {
      scope: 'H-2-1-1', overrides: [
        { month: '2026-09', teacher: { testVolume: 4.8, grading: 14 } },
        { month: '2026-10', teacher: { testVolume: 4.2, grading: 23 } },
        { month: '2026-11', teacher: { testVolume: 1.3, grading: 79 } }
      ]
    },
    {
      scope: 'O-2', overrides: [
        { month: '2026-08', teacher: { trialVolume: 3.6, trialConversion: 21 }, project: { enrollmentVolume: 1.17 } },
        { month: '2026-09', teacher: { trialVolume: 2.5, trialConversion: 28 }, project: { enrollmentVolume: 1.12 } }
      ]
    },
    {
      scope: 'O-2', overrides: [
        { month: '2026-10', project: { refund: 18 } },
        { month: '2026-11', project: { refund: 8 } }
      ]
    }
  ];
  const overridesByMonth = new Map();
  for (const { scope, overrides } of monthlyOverrides) {
    for (const { month, ...values } of overrides) {
      const dated = overridesByMonth.get(month) || [];
      dated.push({ scope, ...values });
      overridesByMonth.set(month, dated);
    }
  }
  const roles = ['分校', '项目', '战队', '教师'];
  const metrics = {
    performance: '业绩', study: '在读', tutoring: '辅导', trial: '试听', testing: '测试', progress: '进步', refund: '退费'
  };
  const processMetrics = ['tutoring', 'trial', 'testing'];
  const baseMetrics = ['performance', 'study', 'progress'];
  const metricsFor = level => level < 2 ? Object.keys(metrics) : processMetrics;
  const metricLabel = (key, level) => key === 'performance' && level === 1 ? '招生' : metrics[key];
  const inScope = (id, root) => id === root || id.startsWith(`${root}-`);
  function changesFor(id, month, kind) {
    const overrides = overridesByMonth.get(month) || [];
    return Object.assign({}, ...overrides.filter(override => inScope(id, override.scope)).map(override => override[kind]));
  }

  const schools = profiles.map(profile => {
    const { id } = profile;
    const schoolIndex = id.charCodeAt(0) - 65;
    return {
      id, level: 0, name: `示例分校 ${id}`, owner: `${id} 校长`, schoolIndex, profile,
      children: profile.projects.map(([projectIndex, teacherCounts]) => {
        const { name } = projectTypes[projectIndex];
        const projectId = `${id}-${projectIndex + 1}`;
        const openedMonth = profile.projectStarts?.[projectIndex];
        return {
          id: projectId, level: 1, name, schoolIndex, projectIndex, profile, openedMonth,
          children: teacherCounts.map((teacherCount, teamIndex) => {
            const teamId = `${projectId}-${teamIndex + 1}`;
            return {
              id: teamId, level: 2, name: `${name}${teamNumbers[teamIndex]}队`, owner: `${id}${projectIndex + 1}${teamIndex + 1} 队长`, profile, openedMonth,
              children: Array.from({ length: teacherCount }, (_, teacherIndex) => ({
                id: `${teamId}-${teacherIndex + 1}`, level: 3, name: `${id}${projectIndex + 1}${teamIndex + 1}${teacherIndex + 1} 老师`,
                children: [], profile, openedMonth, schoolIndex, projectIndex, teamIndex, teacherIndex
              }))
            };
          })
        };
      })
    };
  });

  const numbers = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  const format = (value, unit = '') => Number.isFinite(value) ? `${numbers.format(value)}${unit}` : '—';
  const percent = (count, total) => total && Number.isFinite(count) ? Math.round(count / total * 1000) / 10 : null;
  const between = (dailyRate, phase, range) => ({
    before: Math.floor((range.start * dailyRate + phase) / 100),
    after: Math.floor(((range.end + 1) * dailyRate + phase) / 100)
  });
  const difference = ({ before, after }) => after - before;
  const volume = (dailyRate, multiplier) => Math.round(dailyRate * multiplier);
  const boundedRate = (rate, maximum = 100) => Math.max(0, Math.min(maximum, rate));

  // Vary the sample rate between equal-sized blocks of events. Counts for adjacent periods add up.
  function share(series, rate, phase) {
    const fluctuation = Math.min(9, Math.abs(rate - 100), rate);
    const prefix = (value) => {
      const events = value + phase;
      const blocks = Math.floor(events / 100);
      const remainder = events - blocks * 100;
      return Math.floor(blocks * rate + Math.min(50, remainder) * (rate - fluctuation) / 100 +
        Math.max(0, remainder - 50) * (rate + fluctuation) / 100);
    };
    return { before: prefix(series.before), after: prefix(series.after) };
  }

  function teacherCounts(teacher, range, monthKey) {
    const { schoolIndex, projectIndex, teamIndex, teacherIndex, profile } = teacher;
    const phase = schoolIndex * 13 + projectIndex * 9 + teamIndex * 8 + teacherIndex * 17;
    const scale = (profile.scale ?? 1) * (projectIndex < 2 ? 1 : .7);
    const changes = changesFor(teacher.id, monthKey, 'teacher');
    const spread = profile.spread ?? 0;
    const variation = (phase + teacherIndex * 11) % (2 * spread + 1) - spread;
    const due = between(volume(projectIndex === 0 ? 245 + teacherIndex * 20 : 105 + teamIndex * 15, scale * (changes.testVolume ?? 1)), phase, range);
    const testRate = profile.test + teamIndex * 4 - teacherIndex * 2 + variation;
    const assigned = share(due, boundedRate(changes.assignment ?? testRate), phase);
    const completionRate = (profile.completion ?? 53) + teamIndex * 8 + Math.round(variation / 2);
    const completed = share(assigned, boundedRate(changes.completion ?? completionRate), phase);
    const gradingRate = (profile.grading ?? 77) + teacherIndex * 6 - Math.round(variation / 2);
    const graded = share(completed, boundedRate(changes.grading ?? gradingRate), phase);
    const lessonHours = between(volume(370 + projectIndex * 65 + teacherIndex * 50, scale * (changes.lessonVolume ?? 1)), phase, range);
    const expectedTutoring = { before: lessonHours.before * 15, after: lessonHours.after * 15 };
    const tutoringRate = profile.tutoring + teamIndex * 5 - teacherIndex * 3 + Math.round(variation / 2);
    const tutoringMinutes = share(expectedTutoring, boundedRate(changes.tutoring ?? tutoringRate, 130), phase);
    const trialScale = scale * (profile.trialVolume ?? 1) * (changes.trialVolume ?? 1);
    const trialStudents = between(volume(77 + teamIndex * 20 + projectIndex * 12, trialScale), phase, range);
    const trialRate = profile.trial + teamIndex * 6 + teacherIndex * 3 - Math.round(variation / 2);
    const trialRegistrations = share(trialStudents, boundedRate(changes.trialConversion ?? trialRate), phase);
    const registrations = between(volume(107 + projectIndex * 16 + teacherIndex * 7, scale), phase, range);
    return {
      due: difference(due), assigned: difference(assigned), completed: difference(completed), graded: difference(graded),
      lessonHours: difference(lessonHours), tutoringMinutes: difference(tutoringMinutes),
      trialStudents: difference(trialStudents), trialRegistrations: difference(trialRegistrations), registrations: difference(registrations)
    };
  }

  function projectCounts(project, counts, range, monthKey) {
    const { profile, projectIndex, schoolIndex } = project;
    const { enrollmentRate, graduationRate, tuition } = projectTypes[projectIndex];
    const phase = projectIndex * 17 + schoolIndex * 23;
    const scale = profile.scale ?? 1;
    const changes = changesFor(project.id, monthKey, 'project');
    const enrollment = volume(enrollmentRate, scale * (changes.enrollmentVolume ?? 1));
    const registrations = between(enrollment, phase, range);
    const roster = changes.rosterVolume == null ? registrations : between(volume(enrollmentRate, scale * changes.rosterVolume), phase, range);
    const studying = share(roster, boundedRate(profile.study + projectIndex * 2, 150), phase);
    const refunds = share(registrations, boundedRate(changes.refund ?? profile.refund), phase);
    const refundAmount = difference(refunds) * 2200;
    const expectedRefunds = difference(share(registrations, boundedRate(profile.refund), phase));
    const previousReceipts = difference(between(volume(335000 + schoolIndex * 35000 + projectIndex * 50000, scale), phase, range));
    const receiptsAtNormalRefunds = Math.round(previousReceipts * (changes.enrollmentVolume ?? 1) * (100 + profile.growth - projectIndex * 2) / 100);
    const netReceipts = receiptsAtNormalRefunds + expectedRefunds * 2200 - refundAmount;
    const signups = difference(registrations);
    const goal = projectIndex < 2 ? 410 + projectIndex * 60 : Math.round(enrollmentRate * .9);
    const totals = {
      ...counts, registrations: signups, studying: difference(studying), refunds: difference(refunds),
      refundAmount, enrollmentAmount: signups * tuition,
      enrollmentGoal: difference(between(volume(goal, scale), phase, range)), netReceipts, previousReceipts
    };
    if (graduationRate > 0) {
      const graduation = between(volume(graduationRate, scale * (changes.graduationVolume ?? 1)), phase, range);
      const scores = share(graduation, boundedRate(changes.progress ?? (profile.progress + projectIndex * 2)), phase);
      totals.graduation = difference(graduation);
      totals.officialScores = difference(scores);
    }
    return totals;
  }

  function totalsFor(range, target) {
    const index = new Map();
    const period = new Date(range.start * 86400000);
    const monthKey = period.toISOString().slice(0, 7);
    function visit(node) {
      const start = node.openedMonth;
      const missingReason = start && monthKey < start ? `自 ${start} 起纳入统计。` : '';

      let totals = {};
      if (node.level === 3 && !missingReason) totals = teacherCounts(node, range, monthKey);
      for (const child of node.children) {
        for (const [key, value] of Object.entries(visit(child))) {
          if (typeof value === 'number') totals[key] = (totals[key] || 0) + value;
        }
      }
      if (missingReason) totals = { missingReason };
      else if (node.level === 1) totals = projectCounts(node, totals, range, monthKey);
      index.set(node.id, totals);
      return totals;
    }
    if (target) visit(target);
    else schools.forEach(visit);
    return index;
  }

  function check(label, value, threshold, unit = '%', maximum = false) {
    const status = value === null ? null : (maximum ? value <= threshold : value >= threshold) ? 'pass' : 'fail';
    return { label, value, unit, limit: threshold, threshold: `${maximum ? '≤' : '≥'} ${format(threshold, unit)}`, status, maximum, gap: value === null ? null : Math.abs(value - threshold) };
  }

  const fact = (label, value, unit = '') => ({ label, value: Number.isFinite(value) ? value : null, unit });
  const definitions = {
    performance: (t, level) => level === 0 ? {
      checks: [check('净收款同比增幅', percent(t.netReceipts - t.previousReceipts, t.previousReceipts), 10)],
      facts: [fact('本期净收款', t.netReceipts, ' 元'), fact('去年同期净收款', t.previousReceipts, ' 元')]
    } : {
      checks: [check('招生达成率', percent(t.registrations, t.enrollmentGoal), 100)],
      facts: [fact('4R 招生人数', t.registrations, ' 人'), fact('4R 招生金额', t.enrollmentAmount, ' 元'), fact('招生目标人数', t.enrollmentGoal, ' 人')]
    },
    study: t => ({
      checks: [check('在读比例', percent(t.studying, t.registrations), 80)],
      facts: [fact('4R 在读人数', t.studying, ' 人'), fact('4R 招生人数', t.registrations, ' 人')],
      note: '在读人数可包含期初在读学员。'
    }),
    tutoring: t => ({
      checks: [check('辅导率', percent(t.tutoringMinutes, t.lessonHours * 15), 60)],
      facts: [fact('教学课时', t.lessonHours, ' 小时'), fact('辅导时长', t.tutoringMinutes, ' 分钟'), fact('应辅导时长', t.lessonHours * 15, ' 分钟')],
      note: '每小时教学对应 15 分钟应辅导时长。'
    }),
    trial: t => {
      const proportion = percent(t.trialStudents, t.registrations);
      const insufficient = proportion !== null && proportion < 10;
      return {
        checks: [check('试听转化率', insufficient ? null : percent(t.trialRegistrations, t.trialStudents), 35)],
        facts: [fact('试听学员数', t.trialStudents, ' 人'), fact('试听后报名人数', t.trialRegistrations, ' 人'), fact('试听占比', proportion, '%')],
        note: insufficient ? '试听占比低于 10%，暂无试听转化率评级。' : ''
      };
    },
    testing: t => ({
      checks: [check('布置率', percent(t.assigned, t.due), 50), check('完成率', percent(t.completed, t.assigned), 30), check('批改率', percent(t.graded, t.completed), 50)],
      facts: [fact('应测量', t.due, ' 份'), fact('已布置量', t.assigned, ' 份'), fact('已完成量', t.completed, ' 份'), fact('已批改量', t.graded, ' 份')],
      note: '布置率、完成率和批改率均以上一步的数量为分母。'
    }),
    progress: t => ({
      checks: [check('官考成绩收集比例', percent(t.officialScores, t.graduation), 10)],
      facts: [fact('结课学员数', t.graduation, ' 人'), fact('已上传官考成绩人数', t.officialScores, ' 人')],
      note: t.graduation == null ? '当前范围无雅思或托福结课数据。' : '统计范围为雅思、托福结课学员。'
    }),
    refund: t => ({
      checks: [check('退费率', percent(t.refunds, t.registrations), 5, '%', true)],
      facts: [fact('退费人数', t.refunds, ' 人'), fact('退费金额', t.refundAmount, ' 元'), fact('4R 招生人数', t.registrations, ' 人')]
    })
  };

  function summaryFor(node, totals) {
    const details = Object.fromEntries(metricsFor(node.level).map(key => {
      const detail = definitions[key](totals, node.level);
      if (totals.missingReason) detail.note = totals.missingReason;
      const status = detail.checks.some(item => item.status === 'fail')
        ? 'fail' : detail.checks.every(item => item.status === 'pass') ? 'pass' : null;
      return [key, { ...detail, key, title: metricLabel(key, node.level), status }];
    }));
    const assessed = Object.values(details);
    let overall;
    if (node.level >= 2) {
      const failed = assessed.filter(item => item.status === 'fail').length;
      if (failed >= 2) overall = 'fail';
      else if (assessed.some(item => item.status === null)) overall = null;
      else overall = failed === 1 ? 'attention' : 'excellent';
    } else if (baseMetrics.some(key => details[key].status === 'fail')) {
      overall = 'fail';
    } else if (assessed.every(item => item.status === 'pass')) {
      overall = 'excellent';
    } else if (baseMetrics.every(key => details[key].status === 'pass') && assessed.some(item => item.status === 'fail')) {
      overall = 'attention';
    } else {
      overall = null;
    }
    return { details, overall };
  }

  window.TeachingStatisticsData = { schools, roles, metricsFor, metricLabel, totalsFor, summaryFor, format };
})();
