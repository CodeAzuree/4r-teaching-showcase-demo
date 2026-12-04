(() => {
  'use strict';

  const { schools, roles, metricsFor, metricLabel, totalsFor, summaryFor, format } = window.TeachingStatisticsData;
  const dayMs = 86400000;
  const pageSize = 12;
  const units = ['所', '个', '支', '位'];
  const overallRatings = ['excellent', 'attention', 'fail'];
  const singleRatings = ['pass', 'fail'];
  const ratingOrder = { fail: 0, attention: 1, pass: 2, excellent: 2 };
  const statuses = {
    pass: { label: '合格', style: 'excellent' }, fail: { label: '不合格', style: 'fail' },
    excellent: { label: '优秀', style: 'excellent' }, attention: { label: '重点努力', style: 'warning' }
  };
  const monthLabel = month => `${month.getUTCFullYear()}年${month.getUTCMonth() + 1}月`;
  function shiftMonth(month, offset) {
    const shifted = new Date(month);
    shifted.setUTCMonth(shifted.getUTCMonth() + offset);
    return shifted;
  }
  const monthRange = month => ({ start: month.getTime() / dayMs, end: shiftMonth(month, 1).getTime() / dayMs - 1 });
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', timeZone: 'Asia/Shanghai'
  }).formatToParts(new Date());
  const calendar = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  const currentMonth = new Date(`${calendar.year}-${calendar.month}-01T00:00:00Z`);
  const state = { month: shiftMonth(currentMonth, -1), path: [], metric: 'overview', view: 'table', search: '', rating: '', page: 1, sort: null };

  if (window.self !== window.top && new URLSearchParams(window.location.search).get('embed') === '1') {
    document.documentElement.dataset.embedded = '';
  }

  const periodForm = document.getElementById('period-form');
  const monthInput = document.getElementById('statistics-month');
  const periodComparison = document.getElementById('period-comparison');
  const monthlyView = document.getElementById('monthly-view');
  const summary = document.getElementById('summary');
  const resultsTitle = document.getElementById('results-title');
  const resultsCount = document.getElementById('results-count');
  const levelPath = document.getElementById('level-path');
  const tabs = document.getElementById('metric-tabs');
  const viewSwitch = document.getElementById('monthly-view-switch');
  const tableView = document.getElementById('table-view');
  const chartsView = document.getElementById('charts-view');
  const table = document.getElementById('results-table');
  const searchInput = document.getElementById('object-search');
  const ratingFilter = document.getElementById('rating-filter');
  const pageControls = document.getElementById('table-pagination');
  const previousPage = document.getElementById('previous-page');
  const nextPage = document.getElementById('next-page');
  const evidence = document.getElementById('evidence');
  const evidenceFooter = document.getElementById('evidence-footer');
  const liveStatus = document.getElementById('update-status');
  let currentTotals;
  let previousTotals;
  let entries = [];
  let evidenceContext;
  let evidenceOrigin;
  let returnPosition;

  const rows = () => state.path.at(-1)?.children || schools;
  const currentSummary = node => summaryFor(node, currentTotals.get(node.id));
  const ratingFor = (evaluation, metric) => metric === 'overview' ? evaluation.overall : evaluation.details[metric].status;
  const ratingKeys = metric => metric === 'overview' ? overallRatings : singleRatings;
  const ratingLabel = status => statuses[status]?.label ?? '暂无评级';

  function ratingCounts(ratings) {
    const counts = { excellent: 0, attention: 0, pass: 0, fail: 0, unrated: 0 };
    for (const rating of ratings) counts[rating ?? 'unrated']++;
    return counts;
  }

  function tag(status, button = '') {
    const { style, label } = statuses[status] ?? { style: 'neutral', label: '—' };
    const className = `tag tag--${style}`;
    const title = status === null ? ' title="暂无评级"' : '';
    return button
      ? `<button type="button" class="${className}" ${button}${title}>${label}</button>`
      : `<span class="${className}"${title}>${label}</span>`;
  }

  function statusButton(node, metric, status, previous = false) {
    const metricName = metric === 'overview' ? '综合评估' : metricLabel(metric, node.level);
    const attributes = `data-evidence="${node.id}" data-metric="${metric}"${previous ? ' data-previous' : ''}`;
    const label = `${node.name} ${previous ? '上月' : '本月'}${metricName} ${ratingLabel(status)}，查看评级依据`;
    return tag(status, `${attributes} aria-label="${label}"`);
  }

  function renderSummary(level) {
    const counts = ratingCounts(entries.map(entry => entry.evaluation.overall));
    const cards = [
      { title: `纳入统计${roles[level]}`, count: entries.length, modifier: '' },
      ...overallRatings.map(rating => ({ title: ratingLabel(rating), count: counts[rating], modifier: ` summary-card--${rating}` }))
    ];
    summary.setAttribute('aria-label', `${roles[level]}本月综合评级分布`);
    summary.style.setProperty('--summary-columns', cards.length);
    summary.innerHTML = cards.map(({ title, count, modifier }, index) => {
      const note = index === 0 && counts.unrated ? `<small> · ${counts.unrated} ${units[level]}暂无评级</small>` : '';
      const ratio = share(count, entries.length);
      const distribution = index === 0 ? '' : `<span class="summary-share">${format(ratio, '%')}</span>
        <span class="summary-meter" aria-hidden="true"><i style="width:${ratio}%"></i></span>`;
      return `<article class="card summary-card${modifier}"><p>${title}</p>
        <div class="summary-value"><strong>${count}</strong><small>${units[level]}</small>${note}${distribution}</div></article>`;
    }).join('');
  }

  function nameCell(node) {
    if (!node.children.length) return node.name;
    return `<button type="button" class="text-button" data-drill="${node.id}" aria-label="${node.name}，查看${roles[node.level + 1]}总览">${node.name}</button>`;
  }

  function metricValue({ value, unit, status }) {
    const highlighted = status === 'fail' ? ' metric-value--fail' : '';
    return `<span class="metric-value${highlighted}">${format(value, unit)}</span>`;
  }

  function ratingColumn(key, label, metric, previous = false) {
    return {
      key, label,
      read: entry => previous ? entry.previousRating : ratingFor(entry.evaluation, metric),
      sortValue: status => ratingOrder[status],
      display: (status, { node }) => statusButton(node, metric, status, previous)
    };
  }

  function tableColumns(level) {
    const columns = [{ label: roles[level], read: ({ node }) => node.name, display: (_, { node }) => nameCell(node) }];
    if (level === 0 || level === 2) {
      columns.push({ label: level === 0 ? '校长' : '队长', read: ({ node }) => node.owner });
    }
    if (level === 1 || level === 2) {
      columns.push({ key: 'child-count', label: level === 1 ? '战队数' : '教师数', read: ({ node }) => node.children.length });
    }
    if (state.metric === 'overview') {
      columns.push(ratingColumn('overall', '本月评级', 'overview'));
      if (level === 0) columns.push(ratingColumn('previous', '上月评级', 'overview', true));
      for (const key of metricsFor(level)) columns.push(ratingColumn(key, metricLabel(key, level), key));
    } else {
      columns.push(ratingColumn('rating', '评级', state.metric));
      const detail = entries[0].evaluation.details[state.metric];
      for (const group of ['checks', 'facts']) {
        detail[group].forEach((field, index) => {
          columns.push({
            key: `${group}-${index}`, label: field.label, numeric: true,
            read: entry => entry.evaluation.details[state.metric][group][index],
            sortValue: item => item.value,
            display: metricValue
          });
        });
      }
    }
    return columns;
  }

  function renderTable(pageEntries, columns) {
    const header = columns.map(column => {
      if (!column.key) return `<th scope="col">${column.label}</th>`;
      const sorted = state.sort?.key === column.key ? state.sort.direction : '';
      const nextDirection = sorted === 'ascending' ? '降序' : '升序';
      const button = `<button class="sort-button" type="button" data-sort="${column.key}" title="按${column.label}${nextDirection}">${column.label}<span class="sort-arrows" aria-hidden="true"></span></button>`;
      return `<th scope="col"${column.numeric ? ' class="numeric"' : ''}${sorted ? ` aria-sort="${sorted}"` : ''}>${button}</th>`;
    }).join('');
    const body = pageEntries.map(entry => `<tr>${columns.map((column, index) => {
      const value = column.read(entry);
      const content = column.display ? column.display(value, entry) : value ?? '—';
      return index === 0 ? `<th scope="row">${content}</th>` : `<td${column.numeric ? ' class="numeric"' : ''}>${content}</td>`;
    }).join('')}<td class="history-action"><button type="button" class="text-button" data-history-node="${entry.node.id}" aria-label="查看${entry.node.name}历史表现">历史表现</button></td></tr>`).join('');
    table.className = 'evaluation-table';
    table.innerHTML = `<thead><tr>${header}<th scope="col" class="history-action">操作</th></tr></thead><tbody>${body}</tbody>`;
  }

  function sortedEntries(matches, column, direction) {
    return matches.map(entry => {
      const value = column.read(entry);
      return { entry, value: column.sortValue ? column.sortValue(value) : value };
    }).sort((left, right) => {
      if (left.value == null || right.value == null) return Number(left.value == null) - Number(right.value == null);
      const order = left.value - right.value;
      return direction === 'ascending' ? order : -order;
    }).map(item => item.entry);
  }

  function renderTablePage() {
    const level = state.path.length;
    const search = state.search.trim().toLowerCase();
    const columns = entries.length ? tableColumns(level) : [];
    const sortColumn = state.sort && columns.find(column => column.key === state.sort.key);
    const matches = entries.filter(({ node, evaluation }) => node.name.toLowerCase().includes(search) &&
      (!state.rating || state.rating === ratingFor(evaluation, state.metric)));
    const lastPage = Math.max(1, Math.ceil(matches.length / pageSize));
    state.page = Math.min(lastPage, state.page);
    const start = (state.page - 1) * pageSize;
    const ordered = sortColumn ? sortedEntries(matches, sortColumn, state.sort.direction) : matches;
    const pageEntries = ordered.slice(start, start + pageSize);
    table.hidden = pageEntries.length === 0;
    document.getElementById('table-empty').hidden = !table.hidden;
    if (table.hidden) table.replaceChildren();
    else renderTable(pageEntries, columns);
    pageControls.hidden = lastPage === 1;
    previousPage.disabled = state.page === 1;
    nextPage.disabled = state.page === lastPage;
    document.getElementById('page-count').textContent = `第 ${state.page} / ${lastPage} 页 · 共 ${matches.length} ${units[level]}`;
    const sortSummary = sortColumn ? `按${sortColumn.label}${state.sort.direction === 'ascending' ? '升序' : '降序'}，` : '';
    liveStatus.textContent = `${sortSummary}匹配 ${matches.length} ${units[level]}`;
  }

  function renderTableView(level) {
    const searchLabel = `搜索${roles[level]}名称`;
    searchInput.placeholder = searchLabel;
    searchInput.setAttribute('aria-label', searchLabel);
    searchInput.value = state.search;
    const options = ratingKeys(state.metric).map(key => `<option value="${key}">${ratingLabel(key)}</option>`);
    ratingFilter.innerHTML = `<option value="">全部评级</option>${options.join('')}`;
    ratingFilter.value = state.rating;
    renderTablePage();
  }

  const swatch = rating => `<i class="chart-swatch" aria-hidden="true" style="--chart-color:var(--chart-${rating})"></i>`;
  const share = (count, total) => total ? count / total * 100 : 0;

  function distributionChart(level) {
    const counts = ratingCounts(entries.map(({ evaluation }) => ratingFor(evaluation, state.metric)));
    const ratings = ratingKeys(state.metric);
    const rated = entries.length - counts.unrated;
    const title = state.metric === 'overview' ? '本月综合评级分布' : `${metricLabel(state.metric, level)}评级分布`;
    const visibleRatings = ratings.filter(rating => counts[rating] > 0);
    let accumulated = 0;
    const segments = visibleRatings.flatMap(rating => {
      const start = share(accumulated, rated);
      accumulated += counts[rating];
      const end = share(accumulated, rated);
      const gap = visibleRatings.length > 1 ? Math.min(.65, (end - start) / 5) : 0;
      return [`var(--ring-${rating}) ${start}% ${end - gap}%`, `transparent ${end - gap}% ${end}%`];
    });
    const fill = segments.length ? `conic-gradient(from -90deg, ${segments.join(', ')})` : 'var(--distribution-track)';
    const legend = ratings.map(rating => {
      const count = counts[rating];
      const percentage = rated ? format(share(count, rated), '%') : '—';
      const label = `${statuses[rating].label}，${count} ${units[level]}，${percentage}，查看明细`;
      return `<li><button type="button" data-chart-rating="${rating}" data-chart-metric="${state.metric}" aria-label="${label}" ${count === 0 ? 'disabled' : ''}>
        <span class="legend-label"><i class="chart-swatch" aria-hidden="true"></i>${statuses[rating].label}</span>
        <span class="legend-value"><strong>${count}</strong><small>${units[level]}</small></span><span class="chart-share">${percentage}</span>
      </button></li>`;
    }).join('');
    const note = counts.unrated ? `<p class="chart-description">${counts.unrated} ${units[level]}暂无评级，占比按已评级${roles[level]}计算</p>` : '';
    return `<section class="chart-panel chart-panel--distribution"><header class="chart-heading"><h3>${title}</h3>${note}</header>
      <div class="donut-layout"><div class="donut" style="--donut-fill:${fill}" aria-hidden="true">
        <div class="donut-total"><strong>${rated}</strong><span>已评级${roles[level]}</span></div>
      </div><ul class="chart-legend" style="--legend-columns:${ratings.length}">${legend}</ul></div></section>`;
  }

  function comparisonChart(level) {
    const overview = state.metric === 'overview';
    const ratings = singleRatings;
    const series = overview ? metricsFor(level).map(key => ({
      label: metricLabel(key, level), metric: key,
      counts: ratingCounts(entries.map(entry => entry.evaluation.details[key].status))
    })) : entries[0].evaluation.details[state.metric].checks.map(({ label }, index) => ({
      label, counts: ratingCounts(entries.map(entry => entry.evaluation.details[state.metric].checks[index].status))
    }));
    const bars = series.map(({ label, metric, counts }) => {
      const rated = entries.length - counts.unrated;
      const segments = ratings.filter(rating => counts[rating] > 0).map(rating => {
        const style = `style="--bar-share:${share(counts[rating], rated)}%;--chart-color:var(--chart-${rating})"`;
        const text = `${label} · ${statuses[rating].label} ${counts[rating]} ${units[level]}`;
        return metric
          ? `<button type="button" ${style} data-chart-rating="${rating}" data-chart-metric="${metric}" title="${text}" aria-label="查看${text}"></button>`
          : `<span ${style} title="${text}"></span>`;
      }).join('');
      const labels = ratings.map(rating => `${ratingLabel(rating)} ${counts[rating]} ${units[level]}`);
      if (counts.unrated) labels.push(`${counts.unrated} ${units[level]}暂无评级`);
      const description = labels.join('，');
      const rate = rated ? format(share(counts.pass, rated), '%') : '—';
      const unrated = counts.unrated ? `<small class="bar-unrated">${counts.unrated} ${units[level]}暂无评级</small>` : '';
      return `<li class="bar-row"><span class="bar-name">${label}</span>
        <div class="bar-track" role="${metric ? 'group' : 'img'}" aria-label="${label}，${description}">${segments}</div>
        <span class="bar-rate" aria-label="达标率 ${rate}">${rate}</span>
        <span class="bar-result"${counts.fail > 0 ? ' data-missed' : ''}><strong aria-label="${rated ? `未达标 ${counts.fail} ${units[level]}` : '暂无评级'}">${rated ? counts.fail : '—'}</strong>${unrated}</span></li>`;
    }).join('');
    const legend = ratings.map(rating => `<span>${swatch(rating)}${statuses[rating].label}</span>`).join('');
    const axis = [0, 25, 50, 75, 100].map(value => `<span style="--axis-position:${value}%">${value}%</span>`).join('');
    return `<section class="chart-panel chart-panel--comparison"><header class="chart-heading"><h3>${overview ? '各指标达标对比' : '分项达标对比'}</h3>
      <div class="chart-key" aria-hidden="true">${legend}</div></header><div class="bar-chart${overview ? '' : ' bar-chart--checks'}">
      <div class="bar-head" aria-hidden="true"><span>达标率</span><span>未达标</span></div>
      <ul class="bar-list">${bars}</ul><div class="bar-axis" aria-hidden="true"><div>${axis}</div></div></div></section>`;
  }

  function attentionChart() {
    const overview = state.metric === 'overview';
    const attention = entries.flatMap(({ node, evaluation }) => {
      if (overview) {
        const rated = Object.values(evaluation.details).filter(detail => detail.status !== null);
        const missed = rated.filter(detail => detail.status === 'fail');
        return missed.length ? [{ node, value: missed.length, items: missed.map(detail => detail.title), caption: `${missed.length} / ${rated.length} 项不合格` }] : [];
      }
      const missed = evaluation.details[state.metric].checks.filter(check => check.status === 'fail');
      if (!missed.length) return [];
      const largest = missed.reduce((max, check) => check.gap > max.gap ? check : max);
      const label = missed.length > 1 ? `${largest.label} ` : '';
      const gap = `${largest.maximum ? '高于' : '低于'}达标线 ${format(largest.gap)} 个百分点`;
      return [{ node, value: largest.gap, items: missed.map(check => check.label), caption: label + gap }];
    }).sort((left, right) => right.value - left.value).slice(0, 6);
    const content = attention.length ? `<ul class="attention-list">${attention.map(({ node, items, caption }) => `<li>
      <button type="button" class="attention-item" data-chart-evidence="${node.id}" aria-label="${node.name}，${caption}，${items.join('、')}，查看评级依据">
        <span class="attention-name">${node.name}</span><span class="attention-result">${caption}</span>
        <span class="attention-metrics">${items.map(label => `<span>${label}</span>`).join('')}</span>
      </button></li>`).join('')}</ul>` : '<p class="chart-empty">暂无不合格记录</p>';
    return `<section class="chart-panel chart-panel--full"><header class="chart-heading"><h3>需关注对象</h3></header>${content}</section>`;
  }

  function renderCharts(level) {
    chartsView.innerHTML = entries.length
      ? distributionChart(level) + comparisonChart(level) + attentionChart()
      : '<p class="chart-empty">当前范围没有统计数据。</p>';
  }

  function render() {
    const level = state.path.length;
    const includePrevious = level === 0 && state.metric === 'overview' && state.view === 'table';
    periodComparison.hidden = !includePrevious;
    periodComparison.textContent = includePrevious ? `对比月份 ${monthLabel(shiftMonth(state.month, -1))}` : '';
    entries = rows().map(node => ({
      node,
      evaluation: currentSummary(node),
      previousRating: includePrevious ? summaryFor(node, previousTotals.get(node.id)).overall : null
    }));
    renderSummary(level);
    resultsTitle.textContent = `${roles[level]}评估`;
    resultsCount.textContent = `共 ${entries.length} ${units[level]}`;
    levelPath.hidden = level === 0;
    if (level > 0) {
      const parts = ['分校总览', ...state.path.map(node => node.name)];
      const trail = parts.map((text, index) => index === level
        ? `<strong aria-current="location">${text}</strong>`
        : `<button type="button" data-level="${index}">${text}</button>`).join('<span aria-hidden="true">/</span>');
      levelPath.innerHTML = `${trail}<button type="button" class="scope-history" data-history-scope>查看本${roles[level - 1]}历史表现</button>`;
    }
    const keys = ['overview', ...metricsFor(level)];
    tabs.innerHTML = keys.map(key => `<button type="button" data-tab="${key}" aria-pressed="${state.metric === key}">${key === 'overview' ? '综合评估' : metricLabel(key, level)}</button>`).join('');
    for (const button of viewSwitch.querySelectorAll('[data-view]')) {
      button.setAttribute('aria-pressed', String(state.view === button.dataset.view));
    }
    tableView.hidden = state.view !== 'table';
    chartsView.hidden = !tableView.hidden;
    if (tableView.hidden) renderCharts(level);
    else renderTableView(level);
  }

  function updatePeriod() {
    const previous = shiftMonth(state.month, -1);
    currentTotals = totalsFor(monthRange(state.month));
    previousTotals = totalsFor(monthRange(previous));
    render();
    liveStatus.textContent = `${monthLabel(state.month)}，${resultsTitle.textContent}已更新`;
  }

  function drill(node, metric) {
    if (!node.children.length) return;
    state.path.push(node);
    state.metric = metricsFor(state.path.length).includes(metric) ? metric : 'overview';
    resetTableFilters();
    if (evidence.open) evidence.close();
    render();
    resultsTitle.focus();
  }

  function resetTableFilters() {
    state.search = '';
    state.rating = '';
    state.page = 1;
    state.sort = null;
  }

  function overallEvidence(result) {
    const missed = Object.values(result.details).filter(item => item.status === 'fail').map(item => item.title);
    const reason = missed.length ? `未达标项为${missed.join('、')}。` : result.overall === null ? '数据不足，暂无综合评级。' : '';
    const checks = Object.values(result.details).map(item => `<tr><th scope="row">${item.title}</th><td>${tag(item.status)}</td></tr>`).join('');
    return `<div class="evidence-message">${tag(result.overall)}${reason ? `<p>${reason}</p>` : ''}</div>
      <section><h3>单项评级</h3><table><thead><tr><th scope="col">指标</th><th scope="col">评级</th></tr></thead><tbody>${checks}</tbody></table></section>`;
  }

  function detailEvidence(detail) {
    const missed = detail.checks.filter(item => item.status === 'fail');
    const reason = missed.length ? `${missed.map(item => `${item.label}${item.maximum ? '高于' : '低于'}达标线 ${format(item.gap)} 个百分点`).join('，')}。`
      : detail.status === null && !detail.note ? '数据不足，暂无评级。' : '';
    const checks = detail.checks.map(item => `<tr><th scope="row">${item.label}</th><td>${format(item.value, item.unit)}</td><td>${item.threshold}</td><td>${tag(item.status)}</td></tr>`).join('');
    const facts = detail.facts.map(item => `<div><dt>${item.label}</dt><dd>${format(item.value, item.unit)}</dd></div>`).join('');
    return `<div class="evidence-message">${tag(detail.status)}${reason ? `<p>${reason}</p>` : ''}</div>
      <section><h3>达标情况</h3><div class="table-scroll"><table><thead><tr><th scope="col">指标</th><th scope="col">实际值</th><th scope="col">达标线</th><th scope="col">评级</th></tr></thead><tbody>${checks}</tbody></table></div></section>
      <section><h3>统计数据</h3><dl class="evidence-fields">${facts}</dl></section>
      ${detail.note ? `<p class="evidence-period">${detail.note}</p>` : ''}`;
  }

  function showDrawer(node, path, metric, month, result, options = {}) {
    const { previous = false, fromHistory = false } = options;
    const canViewHistory = !fromHistory && month.getUTCFullYear() >= 1;
    evidenceOrigin = document.activeElement;
    evidenceContext = canViewHistory ? { node, path, metric, month } : null;
    const title = metric === 'overview' ? '综合评级依据' : `${metricLabel(metric, node.level)}评级依据`;
    document.getElementById('evidence-title').textContent = title;
    document.getElementById('evidence-path').textContent = [...path.map(item => item.name), node.name].join(' / ');
    const body = metric === 'overview' ? overallEvidence(result) : detailEvidence(result.details[metric]);
    document.getElementById('evidence-content').innerHTML = `<p class="evidence-period">${previous ? '上月' : '统计月份'} ${monthLabel(month)}</p>${body}`;
    const canDrill = !fromHistory && !previous && node.children.length > 0 && (metric === 'overview' || metricsFor(node.level + 1).includes(metric));
    evidenceFooter.hidden = !canViewHistory && !canDrill;
    const historyButton = canViewHistory ? '<button class="button" type="button" data-evidence-history>查看历史表现</button>' : '';
    const drillButton = canDrill ? `<button class="button button--primary" type="button" data-evidence-drill="${node.id}" data-metric="${metric}">查看${roles[node.level + 1]}${metric === 'overview' ? '总览' : `的${metricLabel(metric, node.level + 1)}情况`}</button>` : '';
    evidenceFooter.innerHTML = historyButton + drillButton;
    evidence.showModal();
  }

  function showEvidence(node, metric, previous) {
    const month = previous ? shiftMonth(state.month, -1) : state.month;
    const result = summaryFor(node, (previous ? previousTotals : currentTotals).get(node.id));
    showDrawer(node, state.path, metric, month, result, { previous });
  }

  function openHistory(node, path, month, metric) {
    const origin = evidence.open ? evidenceOrigin : document.activeElement;
    returnPosition = { origin, y: window.scrollY, tableLeft: table.parentElement.scrollLeft };
    if (evidence.open) evidence.close();
    monthlyView.hidden = true;
    const targetMetric = metricsFor(node.level).includes(metric) ? metric : 'overview';
    historyPage.open(node, path, month, targetMetric);
    window.scrollTo(0, 0);
  }

  function returnToMonthly() {
    historyPage.close();
    monthlyView.hidden = false;
    table.parentElement.scrollLeft = returnPosition.tableLeft;
    returnPosition.origin?.focus({ preventScroll: true });
    window.scrollTo(0, returnPosition.y);
  }

  const historyPage = window.createTeachingHistory({
    tag, ratingLabel, overallRatings, monthLabel, monthRange,
    onEvidence: (node, path, metric, month, result) => showDrawer(node, path, metric, month, result, { fromHistory: true }),
    onBack: returnToMonthly
  });

  table.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { drill: drillId, evidence: evidenceId, historyNode, metric, sort } = button.dataset;
    if (sort) {
      const descending = state.sort?.key === sort && state.sort.direction === 'ascending';
      state.sort = { key: sort, direction: descending ? 'descending' : 'ascending' };
      state.page = 1;
      renderTablePage();
      table.querySelector('[aria-sort] .sort-button').focus({ preventScroll: true });
      return;
    }
    const node = rows().find(item => item.id === (drillId || evidenceId || historyNode));
    if (drillId) drill(node, 'overview');
    if (evidenceId) showEvidence(node, metric, button.hasAttribute('data-previous'));
    if (historyNode) openHistory(node, state.path, state.month, state.metric);
  });

  viewSwitch.addEventListener('click', event => {
    const button = event.target.closest('[data-view]');
    if (!button || state.view === button.dataset.view) return;
    state.view = button.dataset.view;
    render();
  });

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    state.page = 1;
    renderTablePage();
  });

  ratingFilter.addEventListener('change', () => {
    state.rating = ratingFilter.value;
    state.page = 1;
    renderTablePage();
  });

  previousPage.addEventListener('click', () => {
    state.page--;
    renderTablePage();
  });

  nextPage.addEventListener('click', () => {
    state.page++;
    renderTablePage();
  });

  chartsView.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { chartEvidence, chartMetric, chartRating } = button.dataset;
    if (chartEvidence) {
      showEvidence(rows().find(node => node.id === chartEvidence), state.metric, false);
      return;
    }
    if (chartMetric) {
      resetTableFilters();
      state.metric = chartMetric;
      state.rating = chartRating;
      state.view = 'table';
      render();
      ratingFilter.focus();
    }
  });

  tabs.addEventListener('click', event => {
    const button = event.target.closest('[data-tab]');
    if (!button || state.metric === button.dataset.tab) return;
    state.metric = button.dataset.tab;
    state.rating = '';
    state.page = 1;
    state.sort = null;
    render();
    tabs.querySelector('[aria-pressed="true"]').focus();
  });

  levelPath.addEventListener('click', event => {
    if (event.target.closest('[data-history-scope]')) {
      openHistory(state.path.at(-1), state.path.slice(0, -1), state.month, state.metric);
      return;
    }
    const button = event.target.closest('[data-level]');
    if (!button) return;
    state.path = state.path.slice(0, Number(button.dataset.level));
    resetTableFilters();
    render();
    resultsTitle.focus();
  });

  evidenceFooter.addEventListener('click', event => {
    if (event.target.closest('[data-evidence-history]') && evidenceContext) {
      const { node, path, month, metric } = evidenceContext;
      openHistory(node, path, month, metric);
      return;
    }
    const button = event.target.closest('[data-evidence-drill]');
    if (button) drill(rows().find(node => node.id === button.dataset.evidenceDrill), button.dataset.metric);
  });

  periodForm.addEventListener('input', () => monthInput.setCustomValidity(''));
  periodForm.addEventListener('submit', event => {
    event.preventDefault();
    const month = monthInput.value.trim();
    if (!/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      monthInput.setCustomValidity('请选择一个月份，格式为 YYYY-MM。');
      monthInput.reportValidity();
      return;
    }
    state.month = new Date(`${month}-01T00:00:00Z`);
    updatePeriod();
  });

  monthInput.value = state.month.toISOString().slice(0, 7);
  updatePeriod();
})();
