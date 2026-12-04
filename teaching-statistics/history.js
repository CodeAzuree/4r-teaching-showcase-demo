(() => {
  'use strict';

  const { metricsFor, metricLabel, totalsFor, summaryFor, format } = window.TeachingStatisticsData;
  const tablePageSize = 12;
  const chartWindowSize = 36;
  const firstSupportedMonth = 12;
  const monthNumber = date => date.getUTCFullYear() * 12 + date.getUTCMonth();

  function monthDate(value) {
    const date = new Date(0);
    date.setUTCFullYear(Math.floor(value / 12), value % 12, 1);
    return date;
  }

  const monthInputValue = value => monthDate(value).toISOString().slice(0, 7);
  function readMonth(value) {
    return /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(value) ? monthNumber(new Date(`${value}-01T00:00:00Z`)) : null;
  }

  window.createTeachingHistory = ({ tag, ratingLabel, overallRatings, monthLabel, monthRange, onEvidence, onBack }) => {
    const view = document.getElementById('history-view');
    const title = document.getElementById('history-title');
    const periodForm = document.getElementById('history-period');
    const startInput = document.getElementById('history-start');
    const endInput = document.getElementById('history-end');
    const summary = document.getElementById('history-summary');
    const tabs = document.getElementById('history-tabs');
    const switcher = document.getElementById('history-view-switch');
    const tableView = document.getElementById('history-table-view');
    const table = document.getElementById('history-table');
    const charts = document.getElementById('history-charts-view');
    const tablePages = document.getElementById('history-table-pages');
    const chartPages = document.getElementById('history-chart-pages');
    let session;
    let revision = 0;
    let observer;

    const labelOf = value => monthLabel(monthDate(value));
    const metricName = key => key === 'overview' ? '综合评级' : metricLabel(key, session.node.level);
    const monthCount = () => session.end - session.start + 1;
    const rangeText = (start, end) => start === end ? labelOf(start) : `${labelOf(start)} 至 ${labelOf(end)}`;

    function snapshot(value) {
      const { node, cache } = session;
      if (cache.has(value)) return cache.get(value);
      const totals = totalsFor(monthRange(monthDate(value)), node).get(node.id);
      const result = summaryFor(node, totals);
      if (cache.size >= 96) cache.delete(cache.keys().next().value);
      cache.set(value, result);
      return result;
    }

    function rating(month, metric) {
      const evaluation = snapshot(month);
      return metric === 'overview' ? evaluation.overall : evaluation.details[metric].status;
    }

    function historyTag(month, metric) {
      const status = rating(month, metric);
      const label = `${labelOf(month)}${metricName(metric)}${ratingLabel(status)}，查看评级依据`;
      return tag(status, `data-history-evidence="${month}" data-history-metric="${metric}" aria-label="${label}"`);
    }

    function renderSummary() {
      const id = ++revision;
      const keys = metricsFor(session.node.level);
      const counts = { excellent: 0, attention: 0, fail: 0 };
      let unrated = 0;
      const streaks = Object.fromEntries(keys.map(key => [key, 0]));
      const ongoing = new Set(keys);
      const latest = `<section class="card history-stat"><h3>结束月评级</h3><p>${historyTag(session.end, 'overview')} <small>${labelOf(session.end)}</small></p></section>`;
      const distribution = html => `<section class="card history-stat"><h3>区间内评级分布</h3>${html}</section>`;
      const consecutive = html => `<section class="card history-stat"><h3>连续未达标</h3>${html}</section>`;
      let month = session.end;

      function batch() {
        if (id !== revision) return;
        const stop = Math.max(session.start, month - 47);
        for (; month >= stop; month--) {
          const result = snapshot(month);
          if (result.overall === null) unrated++;
          else counts[result.overall]++;
          for (const key of ongoing) {
            if (result.details[key].status === 'fail') streaks[key]++;
            else ongoing.delete(key);
          }
        }
        if (month >= session.start) {
          setTimeout(batch, 0);
          return;
        }
        const breakdown = overallRatings.map(status => `<span>${tag(status)}${counts[status]} 个月</span>`).join('');
        const rated = monthCount() - unrated;
        const band = rated ? `<div class="history-rating-band" aria-hidden="true">${overallRatings.map(status =>
          `<i style="--rating-share:${counts[status] / rated * 100}%;--chart-color:var(--chart-${status})"></i>`).join('')}</div>` : '';
        const note = unrated ? `<small>另有 ${unrated} 个月暂无评级</small>` : '';
        const flagged = keys.filter(key => streaks[key] > 0).sort((left, right) => streaks[right] - streaks[left]);
        const runs = flagged.slice(0, 2).map(key => `${metricName(key)} ${streaks[key]} 个月`).join(' · ');
        const unanswered = keys.some(key => snapshot(session.end).details[key].status === null);
        const streakText = runs ? `${runs}${flagged.length > 2 ? '等' : ''}` : unanswered ? '结束月有指标暂无评级' : '结束月各项均达标';
        summary.innerHTML = latest + distribution(`${band}<div class="history-distribution">${breakdown}</div>${note}`) + consecutive(`<p>${streakText}</p>`);
      }

      summary.innerHTML = latest + distribution('<small>正在汇总…</small>') + consecutive('<small>正在汇总…</small>');
      batch();
    }

    function pageControls(container, index, count, text) {
      container.hidden = count <= 1;
      const buttons = container.querySelectorAll('button');
      buttons[0].disabled = index === 0;
      buttons[1].disabled = index >= count - 1;
      container.querySelector('span').textContent = text;
    }

    function renderTable() {
      const level = session.node.level;
      const overview = session.metric === 'overview';
      const sort = session.oldestFirst ? 'ascending' : 'descending';
      const sample = snapshot(session.end).details[session.metric];
      const header = overview ? metricsFor(level).map(key => `<th scope="col">${metricName(key)}</th>`).join('') :
        sample.checks.map(check => `<th scope="col" class="numeric">${check.label}<small class="history-threshold">实际值 / 达标线</small></th>`).join('') +
        sample.facts.map(fact => `<th scope="col" class="numeric">${fact.label}</th>`).join('');
      const offset = session.tablePage * tablePageSize;
      const count = Math.min(tablePageSize, monthCount() - offset);
      const body = Array.from({ length: count }, (_, index) => {
        const month = session.oldestFirst ? session.start + offset + index : session.end - offset - index;
        let cells;
        if (overview) {
          cells = metricsFor(level).map(key => `<td>${historyTag(month, key)}</td>`).join('');
        } else {
          const detail = snapshot(month).details[session.metric];
          const prior = month > session.start ? snapshot(month - 1).details[session.metric] : null;
          cells = detail.checks.map((check, index) => {
            const priorValue = prior?.checks[index].value;
            const delta = check.value == null || priorValue == null ? null : check.value - priorValue;
            const change = delta === null ? '' : `<small class="history-delta">较上月 ${delta > 0 ? '+' : ''}${format(delta)} 个百分点</small>`;
            return `<td class="numeric"><strong class="metric-value${check.status === 'fail' ? ' metric-value--fail' : ''}">${format(check.value, check.unit)}</strong>
              <small class="history-threshold">${check.threshold}</small>${change}</td>`;
          }).join('') + detail.facts.map(fact => `<td class="numeric">${format(fact.value, fact.unit)}</td>`).join('');
        }
        return `<tr><th scope="row">${labelOf(month)}</th><td>${historyTag(month, session.metric)}</td>${cells}</tr>`;
      }).join('');
      table.innerHTML = `<thead><tr><th scope="col" aria-sort="${sort}"><button type="button" class="sort-button" id="history-date-sort" title="按月份切换顺序">月份<span class="sort-arrows" aria-hidden="true"></span></button></th>
        <th scope="col">${overview ? '综合评级' : '评级'}</th>${header}</tr></thead><tbody>${body}</tbody>`;
      const pages = Math.ceil(monthCount() / tablePageSize);
      pageControls(tablePages, session.tablePage, pages, `第 ${session.tablePage + 1} / ${pages} 页 · 共 ${monthCount()} 个月`);
    }

    function renderMatrix(months) {
      const columns = months.map(month => `<th scope="col">${labelOf(month)}</th>`).join('');
      const rows = ['overview', ...metricsFor(session.node.level)].map(key => `<tr><th scope="row">${metricName(key)}</th>${months.map(month => `<td>${historyTag(month, key)}</td>`).join('')}</tr>`).join('');
      return `<div class="history-visual"><div class="history-chart-header"><h4>逐月评级矩阵</h4></div>
        <div class="table-scroll" role="region" aria-label="横向滚动查看评级矩阵" tabindex="0"><table class="history-matrix" style="--history-chart-width:${106 + months.length * 88}px">
        <thead><tr><th scope="col">指标</th>${columns}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
    }

    const chartX = (index, length) => (index + .5) / length;

    function trendPanels(months) {
      return snapshot(months.at(-1)).details[session.metric].checks.map(({ label }, index) => {
        const points = months.map(month => snapshot(month).details[session.metric].checks[index]);
        const values = points.flatMap(point => point.value == null ? [point.limit] : [point.value, point.limit]);
        const low = Math.min(...values);
        const high = Math.max(...values);
        const padding = Math.max(5, (high - low) * .12);
        const minimum = Math.floor((low - padding) / 5) * 5;
        const maximum = Math.ceil((high + padding) / 5) * 5;
        return { label, points, minimum, maximum, y: value => (maximum - value) / (maximum - minimum) };
      });
    }

    function renderTrends(months, panels) {
      const percent = value => format(value, '%');
      const singleYear = Math.floor(months[0] / 12) === Math.floor(months.at(-1) / 12);
      const compact = months.length <= 6 && singleYear;
      const monthsAxis = months.map((month, index) => {
        const showYear = index === 0 || month % 12 === 0;
        const year = showYear ? `<span class="trend-axis-year">${Math.floor(month / 12)}年</span>` : '';
        const text = `${year}${month % 12 + 1}月`;
        const visible = months.length < 13 || index % 2 === 0 || showYear || index === months.length - 1;
        return `<span>${visible ? text : ''}</span>`;
      }).join('');
      const axis = `<div class="trend-months" aria-hidden="true"><span></span><div>${monthsAxis}</div></div>`;
      const series = panels.map(({ label, points, minimum, maximum, y }, index) => {
        const buttons = points.map((point, position) => {
          const month = months[position];
          if (point.value == null) return '';
          const description = `${labelOf(month)}${label} ${percent(point.value)}，达标线 ${point.threshold}`;
          const height = 100 * y(point.value);
          const showLabel = months.length <= 8 && (point.status === 'fail' || position === points.length - 1);
          return `<button class="trend-point${showLabel ? ' trend-point--labeled' : ''}" type="button" style="left:${100 * chartX(position, months.length)}%;top:${height}%"
            data-status="${point.status}" data-label-side="${height < 22 ? 'below' : 'above'}" data-history-evidence="${month}" data-history-metric="${session.metric}" aria-label="${description}，查看依据">
            <span aria-hidden="true">${percent(point.value)}</span></button>`;
        }).join('');
        const last = points.at(-1);
        return `<section class="trend-panel" aria-label="${label}趋势"><header class="trend-heading"><div><h4>${label}</h4><small>达标线 ${last.threshold}</small></div>
          <div class="trend-latest"><small>${labelOf(months.at(-1))}</small><strong>${percent(last.value)}</strong>${tag(last.status)}</div></header><div class="trend-row">
          <div class="trend-labels" aria-hidden="true"><span>${percent(maximum)}</span><span>${percent((maximum + minimum) / 2)}</span><span>${percent(minimum)}</span></div>
          <div class="trend-graph"><canvas data-trend="${index}" aria-hidden="true"></canvas>${buttons}</div></div>${axis}</section>`;
      }).join('');
      return `<div class="history-visual"><div class="history-chart-header"><h4>${metricName(session.metric)}趋势</h4>
        <div class="history-legend"><span><i></i>实际值</span><span><i class="trend-dashed"></i>达标线</span><span><i class="trend-zone"></i>未达标区间</span></div></div>
        <div class="table-scroll trend-scroll" role="region" aria-label="逐月趋势" tabindex="0"><div class="history-trends${compact ? ' history-trends--compact' : ''}" style="--history-chart-width:${56 + months.length * 72}px;--trend-month-count:${months.length}">${series}</div></div></div>`;
    }

    function drawTrend(canvas, { points, y }) {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const context = canvas.getContext('2d');
      if (!context) return;
      context.scale(ratio, ratio);
      const colors = getComputedStyle(canvas);
      const { limit, maximum } = points.at(-1);
      const limitY = height * y(limit);
      context.fillStyle = colors.getPropertyValue('--trend-zone');
      context.fillRect(0, maximum ? 0 : limitY, width, maximum ? limitY : height - limitY);
      context.strokeStyle = colors.getPropertyValue('--line');
      context.beginPath();
      for (const position of [0.5, height / 2, height - .5]) {
        context.moveTo(0, position);
        context.lineTo(width, position);
      }
      for (const [index] of points.entries()) {
        const x = width * chartX(index, points.length);
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
      context.stroke();

      const line = new Path2D();
      const area = new Path2D();
      let previousX = null;
      points.forEach(({ value }, index) => {
        if (value == null) {
          previousX = null;
          return;
        }
        const x = width * chartX(index, points.length);
        const position = height * y(value);
        if (previousX === null) {
          line.moveTo(x, position);
          area.moveTo(x, height);
        } else {
          line.lineTo(x, position);
        }
        area.lineTo(x, position);
        if (points[index + 1]?.value == null) {
          area.lineTo(x, height);
          area.closePath();
        }
        previousX = x;
      });
      const fade = context.createLinearGradient(0, 0, 0, height);
      fade.addColorStop(0, colors.getPropertyValue('--trend-fill'));
      fade.addColorStop(1, '#fff0');
      context.fillStyle = fade;
      context.fill(area);

      context.beginPath();
      context.strokeStyle = colors.getPropertyValue('--trend-limit');
      context.setLineDash([5, 4]);
      context.moveTo(0, limitY);
      context.lineTo(width, limitY);
      context.stroke();
      context.setLineDash([]);
      context.strokeStyle = colors.getPropertyValue('--trend-line');
      context.lineWidth = 2.5;
      context.lineJoin = 'round';
      context.stroke(line);
    }

    function renderCharts() {
      const end = session.end - session.chartPage * chartWindowSize;
      const start = Math.max(session.start, end - chartWindowSize + 1);
      const months = Array.from({ length: end - start + 1 }, (_, index) => start + index);
      if (session.metric === 'overview') charts.innerHTML = renderMatrix(months);
      else {
        const panels = trendPanels(months);
        charts.innerHTML = renderTrends(months, panels);
        const canvases = [...charts.querySelectorAll('canvas')];
        const draw = () => canvases.forEach((canvas, index) => drawTrend(canvas, panels[index]));
        draw();
        observer = new ResizeObserver(draw);
        observer.observe(charts);
      }
      const pages = Math.ceil(monthCount() / chartWindowSize);
      chartPages.hidden = pages <= 1;
      chartPages.querySelector('[data-history-window="-1"]').disabled = session.chartPage >= pages - 1;
      chartPages.querySelector('[data-history-window="1"]').disabled = session.chartPage === 0;
      chartPages.querySelector('span').textContent = `当前显示 ${rangeText(start, end)}`;
    }

    function renderView() {
      observer?.disconnect();
      observer = undefined;
      const tableActive = session.view === 'table';
      tableView.hidden = !tableActive;
      charts.hidden = tableActive;
      chartPages.hidden = true;
      for (const button of switcher.querySelectorAll('[data-history-view]')) {
        button.setAttribute('aria-pressed', String(session.view === button.dataset.historyView));
      }
      if (tableActive) renderTable();
      else renderCharts();
    }

    function selectRange(start, end) {
      session.start = start;
      session.end = end;
      session.tablePage = 0;
      session.chartPage = 0;
      startInput.value = monthInputValue(start);
      endInput.value = monthInputValue(end);
      document.getElementById('history-window').textContent = `共 ${monthCount()} 个月`;
      renderSummary();
      renderView();
    }

    function open(node, path, month, metric) {
      session = { node, path, metric, view: 'charts', oldestFirst: false, cache: new Map() };
      title.textContent = `${node.name} · 历史表现`;
      document.getElementById('history-path').textContent = ['分校总览', ...path.map(parent => parent.name), node.name].join(' / ');
      tabs.innerHTML = ['overview', ...metricsFor(node.level)].map(key => `<button type="button" data-history-tab="${key}" aria-pressed="${key === metric}">${key === 'overview' ? '综合评估' : metricName(key)}</button>`).join('');
      startInput.setCustomValidity('');
      endInput.setCustomValidity('');
      view.hidden = false;
      const end = monthNumber(month);
      selectRange(Math.max(firstSupportedMonth, end - 5), end);
      title.focus({ preventScroll: true });
    }

    function close() {
      revision++;
      observer?.disconnect();
      observer = undefined;
      view.hidden = true;
      session = undefined;
    }

    periodForm.addEventListener('input', () => {
      startInput.setCustomValidity('');
      endInput.setCustomValidity('');
    });
    periodForm.addEventListener('submit', event => {
      event.preventDefault();
      const start = readMonth(startInput.value);
      const end = readMonth(endInput.value);
      if (start === null || end === null) {
        const invalid = start === null ? startInput : endInput;
        invalid.setCustomValidity('请选择一个月份，格式为 YYYY-MM。');
        invalid.reportValidity();
        return;
      }
      if (start > end) {
        endInput.setCustomValidity('结束月份不能早于起始月份。');
        endInput.reportValidity();
        return;
      }
      selectRange(start, end);
    });

    view.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const data = button.dataset;
      if (button.id === 'history-back') onBack();
      else if (data.historyLength) {
        const end = readMonth(endInput.value) ?? session.end;
        startInput.setCustomValidity('');
        endInput.setCustomValidity('');
        selectRange(Math.max(firstSupportedMonth, end - Number(data.historyLength) + 1), end);
      } else if (data.historyView) {
        session.view = data.historyView;
        renderView();
      } else if (data.historyTab) {
        session.metric = data.historyTab;
        for (const tab of tabs.querySelectorAll('button')) tab.setAttribute('aria-pressed', String(tab === button));
        renderView();
      } else if (data.historyEvidence) {
        const number = Number(data.historyEvidence);
        onEvidence(session.node, session.path, data.historyMetric, monthDate(number), snapshot(number));
      } else if (data.historyPage) {
        session.tablePage += Number(data.historyPage);
        renderTable();
      } else if (data.historyWindow) {
        session.chartPage -= Number(data.historyWindow);
        renderView();
      } else if (button.id === 'history-date-sort') {
        session.oldestFirst = !session.oldestFirst;
        session.tablePage = 0;
        renderTable();
        document.getElementById('history-date-sort').focus({ preventScroll: true });
      }
    });

    return { open, close };
  };
})();
