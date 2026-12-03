(() => {
  'use strict';

  const { createApp, computed, nextTick, onMounted, onUnmounted, reactive, ref, shallowRef, watch } = Vue;
  const { ElMessage } = ElementPlus;
  const { stageFile, keepFile, getFile, openAttachmentViewer, isPresentationFile } = window.TeachingFiles;
  const {
    ArticleEditor, cleanHtml, hasArticleContent, legacyArticle, webLink: safeLink,
    coverFor, coverTarget, captureCover, shareCover, snapshotFormat, coverSource
  } = window.TeachingResourceContent;
  const { organizations, categories, products, stages, skills, staff, records, profiles, honorScores, honorScoreProducts } = window.TeachingDemoData;
  const outlines = window.TeachingCourseOutlines;
  const storageKey = '4r-teaching-showcase-demo-v1';
  const organizationNames = Object.fromEntries(organizations.map(({ id, name }) => [id, name]));
  const labels = {
    resource: '平台资料', team: '战队信息', honor: '榜样力量', outcome: '教学成果'
  };
  const pageTitles = {
    showcase: '资讯与成果', planner: '课程规划', platform: '平台资料维护', branch: '分校内容维护'
  };
  const branchTabs = ['team', 'honor', 'outcome'];
  const honorScorePageSize = 10;
  const starterBannerIds = ['declaration', 'system-guide', 'teaching-review-slides'];
  const identities = [
    { id: 'super', label: '超管', role: 'super' },
    { id: 'group', label: '集团资料维护人员', role: 'group', orgId: 181 },
    ...[116, 117, 182].flatMap(orgId => [
      { id: 'advisor-' + orgId, label: organizationNames[orgId] + ' · 销售顾问', role: 'advisor', orgId },
      { id: 'branch-' + orgId, label: organizationNames[orgId] + ' · 分校维护人员', role: 'branch', orgId },
      { id: 'staff-' + orgId, label: organizationNames[orgId] + ' · 分校员工', role: 'staff', orgId }
    ])
  ];
  const clone = value => JSON.parse(JSON.stringify(value));
  const clean = value => String(value ?? '').trim();
  const uniqueSpecialtyTags = values => [...new Set(values.map(clean).filter(Boolean))];
  const profileSpecialtyTags = (items = {}) => Object.values(items).flatMap(profile => profile?.specialties || []);
  const teamMemberIds = item => [...new Set([item.captain, ...(item.members || [])].filter(Boolean))];
  const uniqueId = () => globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
  const resourceTypes = { link: '网页链接', article: '图文稿件', attachment: '附件' };
  const honorScoreParts = {
    雅思: skills, 托福: skills, SAT: ['阅读与文法', '数学'],
    留学预备: ['科目1', '科目2', '科目3', '科目4', '科目5', '科目6']
  };
  const productOrder = [...products, '未分类'];
  const recordProduct = item => products.includes(item.product) ? item.product : '未分类';
  const resourceType = item => item.type || (item.attachment ? 'attachment' : item.body ? 'article' : item.url ? 'link' : 'article');
  function sortNumber(item) {
    const value = Number(clean(item?.sortOrder) || NaN);
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
  }
  function compareSort(left, right, direction = 1, groupOrder = 0) {
    const a = sortNumber(left);
    const b = sortNumber(right);
    if (a === null || b === null) return Number(a === null) - Number(b === null) || groupOrder;
    return groupOrder || (a - b) * direction;
  }
  function compareProducts(left, right) {
    return productOrder.indexOf(recordProduct(left)) - productOrder.indexOf(recordProduct(right));
  }
  function comparePublished(a, b, groupOrder = 0) {
    return compareSort(a.published, b.published, 1, groupOrder) ||
      (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0) || a.id.localeCompare(b.id);
  }
  function comparePublishedTeams(a, b) {
    return comparePublished(a, b, compareProducts(a.published, b.published));
  }
  function caseScoreValue(value) {
    return clean(value).normalize('NFKC').replace(/\s*分$/, '');
  }
  function caseScorePair(item) {
    const before = caseScoreValue(item.before);
    const after = caseScoreValue(item.after);
    return before && after ? { before, after, metric: clean(item.metric) } : null;
  }
  function caseScoreSummary(item) {
    const score = caseScorePair(item);
    return score ? [score.metric, `${score.before} → ${score.after}`].filter(Boolean).join(' ') : clean(item.result);
  }
  function legacyCaseResult(item) {
    const summary = clean(item.result);
    const score = caseScorePair(item);
    if (!summary || !score) return summary;
    let wording = summary.normalize('NFKC');
    for (const label of [item.product, score.metric, item.source].map(clean).filter(Boolean)) {
      wording = wording.replaceAll(label.normalize('NFKC'), '');
    }
    const pair = wording.trim().match(/^[从由]?\s*(\d+(?:\.\d+)?)\s*分?\s*(?:→|->|(?:提升|提高|上升|升|提)?(?:至|到))\s*(\d+(?:\.\d+)?)\s*分?\s*[。.!！]?$/u);
    return pair && Number(pair[1]) === Number(score.before) && Number(pair[2]) === Number(score.after) ? '' : summary;
  }
  function caseStoryFromLegacy(item) {
    const background = [item.context, item.problem, clean(item.duration) && '教学周期：' + clean(item.duration)]
      .map(clean).filter(Boolean).join('\n\n');
    const story = [
      { id: 'case-background', type: 'text', heading: '学情诊断', text: background },
      { id: 'case-method', type: 'text', heading: '教学做法', text: clean(item.method) }
    ].filter(block => block.text);
    if (item.blocks?.length) story.push(...item.blocks);
    else if (clean(item.body)) story.push({ id: 'case-body', type: 'text', text: item.body });
    if (clean(item.takeaway)) story.push({ id: 'case-takeaway', type: 'text', heading: '可复用做法', text: item.takeaway });
    return story;
  }
  function honorScoreBreakdown(item) {
    return (honorScoreParts[item?.product] || [])
      .map(label => ({ label, value: clean(item?.itemScores?.[label]) })).filter(part => part.value);
  }
  function eligibleHonorScore(row, targetOrg) {
    const score = Number(row.score);
    return row.orgId === targetOrg && row.examType === '官考' && row.status === 'normal' &&
      honorScoreProducts.includes(row.product) && Number.isFinite(score) && score > 0;
  }
  function findHonorScore(id, targetOrg) {
    return honorScores.find(row => row.id === id && eligibleHonorScore(row, targetOrg));
  }
  function categoryLabel(item) {
    const type = resourceType(item);
    return type === 'attachment' ? (item.attachment?.name?.split('.').pop() || '附件').toUpperCase() : resourceTypes[type];
  }
  const dateFormat = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  function formatDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : dateFormat.format(date).replaceAll('/', '-');
  }

  function openAttachment(attachment, title) {
    if (!openAttachmentViewer(attachment, title)) ElMessage.warning('请允许此页面打开新标签页后重试。');
  }

  function migrateTeamProfiles(state) {
    for (const { orgId, draft, published } of state.records.team) {
      for (const item of [draft, published].filter(Boolean)) {
        if (item.memberProfiles) continue;
        item.memberProfiles = Object.fromEntries(teamMemberIds(item).map(id => {
          const key = orgId + ':' + id;
          const oldProfile = item.profileDraft?.[id] || state.profiles?.[key] || profiles[key] || {};
          const profile = { specialties: [], ...clone(oldProfile) };
          const bio = item.profileDraft?.[id]?.bio ?? item.bioDraft?.[id] ?? state.bios?.[key];
          if (bio !== undefined) profile.bio = bio;
          return [id, profile];
        }));
        delete item.profileDraft;
        delete item.bioDraft;
      }
    }
    delete state.profiles;
    delete state.bios;
    return state;
  }

  function restoreState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved?.records) {
        if (!Array.isArray(saved.bannerIds)) saved.bannerIds = starterBannerIds.slice();
        saved.specialtyTags ||= {};
        saved.bannerCovers ||= Object.fromEntries(saved.records.resource
          .filter(row => saved.bannerIds.includes(row.id) && row.published?.bannerCover)
          .map(row => [row.id, row.published.bannerCover]));
        for (const [kind, list] of Object.entries(records)) {
          for (const record of list) {
            const existing = saved.records[kind].find(item => item.id === record.id);
            if (!existing) saved.records[kind].push(clone(record));
            if (kind === 'team' && existing?.published && existing.updatedAt === record.updatedAt) {
              const { sortOrder: publishedSortOrder, memberProfiles } = existing.published;
              existing.published = clone(record.published);
              if (publishedSortOrder !== undefined) existing.published.sortOrder = publishedSortOrder;
              if (memberProfiles) existing.published.memberProfiles = memberProfiles;
            }
            if (kind === 'honor' && existing?.published && existing.updatedAt === record.updatedAt) {
              existing.published = { ...clone(record.published), ...existing.published };
            }
          }
        }
        return migrateTeamProfiles(saved);
      }
    } catch {
      // Local pages can still run with ephemeral state when storage is unavailable.
    }
    return migrateTeamProfiles({ records: clone(records), specialtyTags: {}, bannerIds: starterBannerIds.slice(), bannerCovers: {} });
  }

  const AttachmentPreview = {
    template: '#attachment-template',
    props: { attachment: Object, upload: Object, inline: Boolean },
    setup(props) {
      const objectUrl = ref('');
      const text = ref('');
      const loading = ref(false);
      const fileAvailable = ref(false);
      const imagePortrait = ref(false);
      const slides = shallowRef([]);
      const slideIndex = ref(0);
      const slideError = ref('');
      let slideUrls = [];
      let isBlob = false;
      const activeSlide = computed(() => slides.value[slideIndex.value]);
      let generation = 0;
      const type = computed(() => props.upload?.type || props.attachment?.type || '');
      const name = computed(() => props.upload?.name || props.attachment?.name || '附件');
      const mode = computed(() => {
        if (type.value.startsWith('image/')) return 'image';
        if (type.value.startsWith('video/')) return 'video';
        if (type.value === 'application/pdf' || /\.pdf$/i.test(name.value)) return 'pdf';
        if (/\.pptx$/i.test(name.value)) return 'slides';
        if (type.value === 'text/plain' || /\.txt$/i.test(name.value)) return 'text';
        return 'download';
      });

      function onImageLoad({ currentTarget: image }) {
        image.hidden = false;
        imagePortrait.value = image.naturalHeight > image.naturalWidth;
      }

      function clear() {
        if (objectUrl.value && isBlob) URL.revokeObjectURL(objectUrl.value);
        slideUrls.forEach(url => URL.revokeObjectURL(url));
        slideUrls = [];
        slides.value = [];
        slideError.value = '';
        slideIndex.value = 0;
        isBlob = false;
        objectUrl.value = '';
        text.value = '';
        fileAvailable.value = false;
        imagePortrait.value = false;
      }

      watch(() => [props.attachment, props.upload], async () => {
        const current = ++generation;
        clear();
        loading.value = true;
        if (props.attachment?.url && !props.upload) {
          objectUrl.value = props.attachment.url;
          fileAvailable.value = true;
          loading.value = false;
          return;
        }
        const file = props.upload || (props.attachment?.id && await getFile(props.attachment.id));
        if (current !== generation) return;
        if (!file) { loading.value = false; return; }
        fileAvailable.value = true;
        isBlob = true;
        objectUrl.value = URL.createObjectURL(file);
        if (mode.value === 'text') {
          try {
            const contents = await file.text();
            if (current === generation) text.value = contents;
          } catch {
            if (current === generation) text.value = '无法读取文本预览。可以下载附件后打开。';
          }
        } else if (mode.value === 'slides') {
          try {
            const deck = await window.readTeachingSlides(file);
            if (current !== generation) { deck.urls.forEach(url => URL.revokeObjectURL(url)); return; }
            slideUrls = deck.urls;
            slides.value = deck.slides;
          } catch {
            if (current === generation) slideError.value = '此演示文稿暂时无法在线预览。';
          }
        }
        if (current === generation) loading.value = false;
      }, { immediate: true });
      onUnmounted(() => { generation++; clear(); });
      return { objectUrl, text, loading, fileAvailable, mode, name, slides, activeSlide, slideIndex, slideError, imagePortrait, onImageLoad };
    }
  };

  const Portrait = {
    template: '#portrait-template',
    components: { AttachmentPreview },
    props: { profile: Object, name: String },
    setup(props) {
      const imagePosition = computed(() => {
        const index = props.profile?.portrait ?? 0;
        return (index % 4) / 3 * 100 + '% ' + Math.floor(index / 4) / 2 * 100 + '%';
      });
      return { imagePosition };
    }
  };

  const StoryBlocks = {
    template: '#story-template',
    components: { AttachmentPreview },
    props: { blocks: Array }
  };

  const ShowcaseRow = {
    template: '#showcase-row-template',
    components: { Portrait },
    props: { title: String, summary: String, personName: String, profile: Object },
    emits: ['open']
  };

  const HonorCard = {
    template: '#honor-card-template',
    components: { AttachmentPreview },
    props: { item: Object, featured: Boolean, showProduct: Boolean },
    emits: ['open']
  };

  const DetailContent = {
    template: '#detail-template',
    components: { AttachmentPreview, Portrait, StoryBlocks },
    props: { kind: String, item: Object, orgId: Number, data: Object, publishedAt: String, preview: Boolean },
    setup(props) {
      const people = computed(() => {
        const item = props.item || {};
        return teamMemberIds(item).map(id => ({
          id, name: staff[props.orgId]?.find(person => person.id === id)?.name || '',
          role: id === item.captain ? '队长' : '队员',
          profile: item.memberProfiles?.[id] || {}
        }));
      });
      const teamName = computed(() => props.data.records.team
        .find(record => record.id === props.item?.teamId && record.orgId === props.orgId)?.published?.title || '');
      const learningStory = computed(() => hasArticleContent(props.item?.learningStoryHtml) ? cleanHtml(props.item.learningStoryHtml) : '');
      const legacyJourney = computed(() => props.item?.learningStoryHtml === undefined ? clean(props.item?.journey) : '');
      const scoreParts = computed(() => honorScoreBreakdown(props.item));
      const caseHtml = computed(() => hasArticleContent(props.item.caseHtml) ? cleanHtml(props.item.caseHtml) : '');
      const caseScore = computed(() => caseScorePair(props.item));
      const caseBlocks = computed(() => {
        const story = props.item.caseHtml === undefined ? caseStoryFromLegacy(props.item) : props.item.blocks || [];
        const result = caseScore.value && legacyCaseResult(props.item);
        return result ? [...story, { id: 'case-result', type: 'text', heading: '成果说明', text: result }] : story;
      });
      const articleHtml = computed(() => props.item?.articleHtml === undefined ? null : cleanHtml(props.item.articleHtml));
      return { people, teamName, scoreParts, caseHtml, caseBlocks, caseScore, articleHtml, learningStory, legacyJourney,
        resourceType, categoryLabel, safeLink, formatDate, openAttachment };
    }
  };

  const Planner = {
    template: '#planner-template',
    setup() {
      const exam = ref('雅思');
      const selected = ref([]);
      const inputs = reactive(Object.fromEntries(skills.map(skill => [skill, { start: '', target: '' }])));
      const result = shallowRef(null);
      const activeSkill = ref('');
      const syllabusPanel = ref(null);
      const errors = reactive({});
      const notice = ref('');
      const picked = computed(() => skills.filter(skill => selected.value.includes(skill)));
      const scoreRules = computed(() => {
        const bySkill = Object.fromEntries(skills.map(skill => [skill, new Map()]));
        for (const outline of outlines.filter(item => item.exam === exam.value)) {
          const [low, high] = outline.start;
          for (let start = low; start <= high; start += 0.5) {
            const byTarget = bySkill[outline.skill].get(start) || new Map();
            for (const variant of outline.variants) {
              const target = variant.target ?? start + variant.gain;
              byTarget.set(target, { outline, variant });
            }
            bySkill[outline.skill].set(start, byTarget);
          }
        }
        return bySkill;
      });

      function entryScores(skill) {
        return [...scoreRules.value[skill].keys()].sort((a, b) => a - b);
      }

      function targetScores(skill) {
        const targets = scoreRules.value[skill].get(inputs[skill].start);
        return targets ? [...targets.keys()].sort((a, b) => a - b) : [];
      }

      function changeStart(skill) {
        if (!targetScores(skill).includes(inputs[skill].target)) inputs[skill].target = '';
        changeScores();
      }

      function lessonRange(lessons) {
        const ranges = [];
        for (const { number } of lessons) {
          const previous = ranges.at(-1);
          if (previous && previous[1] + 1 === number) previous[1] = number;
          else ranges.push([number, number]);
        }
        return ranges.map(([first, last]) => first === last ? String(first) : first + '–' + last).join('、');
      }

      function clearErrors() {
        for (const skill of skills) delete errors[skill];
      }

      function changeScores() {
        clearErrors();
        if (result.value) notice.value = '分数已调整，请重新生成方案。';
        result.value = null;
      }

      function clearForm() {
        selected.value = [];
        for (const skill of skills) Object.assign(inputs[skill], { start: '', target: '' });
        clearErrors();
        result.value = null;
        notice.value = '';
      }

      function changeExam(value) {
        if (exam.value === value) return;
        exam.value = value;
        clearForm();
      }

      function viewSkill(skill) {
        activeSkill.value = skill;
        nextTick(() => {
          syllabusPanel.value?.focus({ preventScroll: true });
          syllabusPanel.value?.scrollIntoView({ block: 'start' });
        });
      }

      function generate() {
        clearErrors();
        result.value = null;
        notice.value = '';
        if (picked.value.length === 0) {
          notice.value = '请至少选择一个单项。';
          return;
        }
        const items = [];
        for (const skill of picked.value) {
          const { start, target } = inputs[skill];
          if (start === '' || target === '') {
            errors[skill] = '请选择入学分与目标分。';
            continue;
          }
          const match = scoreRules.value[skill].get(start)?.get(target);
          if (!match) {
            errors[skill] = '请从下拉列表选择有原表依据的分数组合。';
            continue;
          }
          const { outline, variant } = match;
          const phases = outline.phases.map((phase, index) => {
            const lessons = phase.lessons.filter(lesson => variant.lessons[index].includes(lesson.number));
            return { name: phase.name, lessons, range: lessonRange(lessons) };
          });
          const count = phases.reduce((total, phase) => total + phase.lessons.length, 0);
          items.push({ skill, start, target, outline, evidence: variant.evidence, phases, count });
        }
        if (items.length !== picked.value.length) {
          notice.value = '请调整标记项的分数，或取消该单项后再生成。';
          return;
        }
        if (!items.some(item => item.skill === activeSkill.value)) activeSkill.value = items[0].skill;
        result.value = { items, total: items.reduce((sum, item) => sum + item.count, 0) };
      }

      function loadExample(product) {
        exam.value = product;
        clearForm();
        if (product === '雅思') {
          selected.value = ['听力', '写作'];
          Object.assign(inputs.听力, { start: 6, target: 7 });
          Object.assign(inputs.写作, { start: 4, target: 5.5 });
        } else {
          selected.value = ['阅读'];
          Object.assign(inputs.阅读, { start: 2, target: 4 });
        }
        generate();
      }

      loadExample('雅思');
      return { exam, skills, selected, inputs, picked, result, activeSkill, syllabusPanel, errors, notice,
        entryScores, targetScores, changeStart, changeExam, changeScores, loadExample, generate, viewSkill };
    }
  };

  const App = {
    template: '#app-template',
    components: { Planner, DetailContent, Portrait, AttachmentPreview, ShowcaseRow, HonorCard, ArticleEditor },
    setup() {
      const data = reactive(restoreState());
      const identityId = ref('super');
      const identity = computed(() => identities.find(item => item.id === identityId.value) || identities[0]);
      const isSuper = computed(() => identity.value.role === 'super');
      const canPlan = computed(() => ['super', 'advisor'].includes(identity.value.role));
      const canManageGroup = computed(() => isSuper.value || identity.value.role === 'group');
      const canManageBranch = computed(() => isSuper.value || identity.value.role === 'branch');
      const chosenOrg = ref(116);
      const orgId = computed(() => isSuper.value ? chosenOrg.value : identity.value.orgId);
      const orgName = computed(() => organizationNames[orgId.value] || '');
      const page = ref('showcase');
      const currentPage = computed(() => pageTitles[page.value]);
      const currentParent = computed(() => ['platform', 'branch'].includes(page.value) ? '系统管理 / 展示内容管理' : '教学展示');
      const sidebarOpen = ref(false);
      const workArea = ref(null);

      function canOpen(target) {
        return target === 'showcase' || (target === 'planner' && canPlan.value) ||
          (target === 'platform' && canManageGroup.value) || (target === 'branch' && canManageBranch.value);
      }

      function go(target) {
        if (!canOpen(target)) return;
        page.value = target;
        reading.value = null;
        list.value = null;
        sidebarOpen.value = false;
        nextTick(() => workArea.value?.scrollTo({ top: 0 }));
      }

      const activeBanner = ref(0);
      const autoplay = ref(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const bannerHover = ref(false);
      let timer;
      const publishedResources = computed(() => data.records.resource.filter(r => r.published).sort(comparePublished));
      const publishedResourceMap = computed(() => new Map(publishedResources.value.map(record => [record.id, record])));
      const bannerRecords = computed(() => data.bannerIds.map(id => publishedResourceMap.value.get(id)).filter(Boolean));
      const currentBanner = computed(() => bannerRecords.value[activeBanner.value] || bannerRecords.value[0]);
      const bannerMedia = computed(() => {
        const record = currentBanner.value;
        return record ? coverFor(record.published, data.bannerCovers[record.id]) : null;
      });
      const bannerSnapshot = computed(() => ['pdf', 'pptx'].includes(bannerMedia.value?.source));
      watch(() => bannerRecords.value.map(record => record.id).join(','), () => { activeBanner.value = 0; });

      function setBanner(index) {
        if (bannerRecords.value.length > 0) activeBanner.value = (index + bannerRecords.value.length) % bannerRecords.value.length;
      }

      onMounted(() => {
        timer = window.setInterval(() => {
          if (page.value === 'showcase' && autoplay.value && !bannerHover.value && !detail.value && !reading.value && !list.value) {
            setBanner(activeBanner.value + 1);
          }
        }, 7800);
      });
      onUnmounted(() => window.clearInterval(timer));

      const anchors = [
        { id: 'teams', kind: 'team', mark: '队', shade: 'blue' },
        { id: 'honors', kind: 'honor', mark: '学', shade: 'coral' },
        { id: 'outcomes', kind: 'outcome', mark: '成', shade: 'teal' },
        { id: 'resources', kind: 'resource', mark: '资', shade: 'slate' }
      ];
      function jump(section) {
        document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      const teams = computed(() => fromOrg('team'));
      const honors = computed(() => fromOrg('honor'));
      const outcomes = computed(() => fromOrg('outcome'));
      const teamGroups = computed(() => groupByProduct(teams.value));
      const honorGroups = computed(() => groupByProduct(honors.value));
      const honorProduct = ref(products[0]);
      function groupByProduct(records) {
        return productOrder
          .map(product => ({ product, items: records.filter(record => recordProduct(record.published) === product) }))
          .filter(group => group.product !== '未分类' || group.items.length);
      }
      function fromOrg(kind) {
        const items = data.records[kind].filter(item => item.orgId === orgId.value && item.published);
        return items.sort(kind === 'team' ? comparePublishedTeams : comparePublished);
      }

      function staffName(id, targetOrg = orgId.value) {
        return staff[targetOrg]?.find(person => person.id === id)?.name || '';
      }
      function publishedTeam(id, targetOrg) {
        return data.records.team.find(rec => rec.id === id && rec.orgId === targetOrg)?.published;
      }
      function teamName(id, targetOrg = orgId.value) {
        return publishedTeam(id, targetOrg)?.title || '';
      }

      function itemSummary(kind, item, includeProduct = false) {
        let fields;
        if (kind === 'team') {
          const name = staffName(item.captain);
          const memberCount = (item.members?.length || 0) + Number(Boolean(item.captain));
          fields = [name && '队长 ' + name, memberCount + ' 位成员'];
        } else if (kind === 'honor') {
          fields = [item.score && '官考 ' + item.score, item.school, item.grade || item.stage];
        } else {
          fields = [caseScoreSummary(item), teamName(item.teamId)];
        }
        return [includeProduct && item.product, ...fields].filter(Boolean).join(' · ');
      }

      const detail = shallowRef(null);
      const reading = shallowRef(null);
      const list = ref(null);
      const listProduct = ref('');
      const listStage = ref('');
      const listSearch = ref('');
      const listPage = ref(1);
      const directoryProducts = computed(() => list.value && list.value.kind !== 'resource' &&
        fromOrg(list.value.kind).some(({ published }) => recordProduct(published) === '未分类') ? productOrder : products);
      let listReturn = 0;
      let readingReturn = 0;
      function scrollTo(top = 0) {
        nextTick(() => workArea.value?.scrollTo({ top }));
      }
      const listItems = computed(() => {
        if (!list.value) return [];
        const { kind, category } = list.value;
        if (kind === 'resource') return publishedResources.value.filter(r => r.published.category === category);
        const query = clean(listSearch.value).toLowerCase();
        return fromOrg(kind).filter(({ published: p }) => {
          const text = [p.title, p.school, p.problem, staffName(p.captain)].filter(Boolean).join(' ').toLowerCase();
          return (!listProduct.value || recordProduct(p) === listProduct.value) &&
            (!listStage.value || p.stage === listStage.value) && (!query || text.includes(query));
        });
      });
      watch([listProduct, listStage, listSearch], () => { listPage.value = 1; });
      function openList(kind, value = '') {
        listReturn = workArea.value?.scrollTop || 0;
        listProduct.value = kind === 'resource' ? '' : value;
        listStage.value = '';
        listSearch.value = '';
        listPage.value = 1;
        list.value = { kind, category: kind === 'resource' ? value : '', title: kind === 'resource' ? value : labels[kind] };
        scrollTo();
      }
      function closeList() {
        list.value = null;
        scrollTo(listReturn);
      }
      function closeReading() {
        reading.value = null;
        scrollTo(readingReturn);
      }

      function showDetail(kind, record, preview = false) {
        const canView = preview ? organizationCanEdit(kind, record.orgId) : kind === 'resource' || record.orgId === orgId.value;
        if (!canView) return;
        const item = preview ? record.draft || record.published : record.published;
        if (!item) return;
        if (kind === 'resource') {
          const type = resourceType(item);
          if (!preview && type === 'link') {
            const url = safeLink(item.url || item.sourceUrl);
            if (url) window.open(url, '_blank', 'noopener,noreferrer');
            return;
          }
          if (type === 'attachment' && isPresentationFile(item.attachment)) {
            openAttachment(item.attachment, item.title);
            return;
          }
        }
        const value = { kind, item, orgId: record.orgId, preview, publishedAt: record.publishedAt };
        if (preview) {
          detail.value = value;
        } else {
          readingReturn = workArea.value?.scrollTop || 0;
          reading.value = value;
          scrollTo();
        }
      }

      watch([identityId, orgId], ([nextIdentity, nextOrg], [previousIdentity, previousOrg]) => {
        detail.value = null;
        reading.value = null;
        list.value = null;
        listProduct.value = '';
        listStage.value = '';
        editor.value = null;
        bannerSetup.value = null;
        editorUploads.clear();
        resetContentFilters();
        if (nextIdentity !== previousIdentity) filterOrg.value = null;
        if (nextOrg !== previousOrg) {
          honorProduct.value = honorGroups.value.find(group => group.items.length)?.product || products[0];
        }
        if (!canOpen(page.value)) go('showcase');
      });

      const maintenanceTab = ref('team');
      const bannerSetup = ref(null);
      const bannerDraftRows = computed(() => {
        const selection = bannerSetup.value;
        if (!selection) return [];
        return selection.ids.flatMap(id => {
          const record = publishedResourceMap.value.get(id);
          if (!record) return [];
          const cover = coverFor(record.published, selection.covers[id]);
          return [{ record, cover, file: selection.files.get(cover?.id), busy: selection.pending.has(id) }];
        });
      });
      const bannerOptions = computed(() => publishedResources.value.filter(record => !bannerSetup.value?.ids.includes(record.id)));
      function openBannerSetup() {
        if (!canManageGroup.value) return;
        bannerSetup.value = {
          ids: bannerRecords.value.map(record => record.id), candidate: '', covers: clone(data.bannerCovers),
          pending: new Map(), files: new Map(), saving: false
        };
        for (const { record, cover } of bannerDraftRows.value) prepareBannerCover(record, cover);
      }
      function addBanner() {
        const selection = bannerSetup.value;
        const record = bannerOptions.value.find(row => row.id === selection?.candidate);
        if (!record || selection.saving) return;
        selection.ids.push(record.id);
        selection.candidate = '';
        prepareBannerCover(record, coverFor(record.published, selection.covers[record.id]));
      }
      function moveBanner(id, offset) {
        const selection = bannerSetup.value;
        if (!selection || selection.saving) return;
        const ids = selection.ids;
        const current = ids.indexOf(id);
        const next = current + offset;
        if (current >= 0 && next >= 0 && next < ids.length) [ids[current], ids[next]] = [ids[next], ids[current]];
      }
      function removeBanner(id) {
        const selection = bannerSetup.value;
        if (!selection || selection.saving) return;
        selection.ids = selection.ids.filter(value => value !== id);
        selection.pending.delete(id);
        setBannerCover(selection, id, null);
      }
      function setBannerCover(selection, id, cover, file) {
        selection.files.delete(selection.covers[id]?.id);
        if (!cover) {
          delete selection.covers[id];
          return;
        }
        if (file) {
          cover.id = uniqueId();
          selection.files.set(cover.id, file);
        }
        selection.covers[id] = cover;
      }
      function prepareBannerCover(record, cover) {
        const item = record.published;
        if (!cover && resourceType(item) === 'attachment' && snapshotFormat(item.attachment)) {
          return generateBannerCover(record, true);
        }
      }
      function uploadBannerCover(event, record) {
        const selection = bannerSetup.value;
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file || !selection || selection.saving || !selection.ids.includes(record.id)) return;
        if (!/^image\/(?:jpeg|png|webp|gif)$/.test(file.type)) {
          ElMessage.warning('请选择 JPEG、PNG、WebP 或 GIF 图片。');
          return;
        }
        selection.pending.delete(record.id);
        setBannerCover(selection, record.id, { name: file.name, type: file.type, source: 'upload' }, file);
      }
      function resetBannerCover(record) {
        const selection = bannerSetup.value;
        if (!selection || selection.saving || !selection.ids.includes(record.id)) return;
        selection.pending.delete(record.id);
        setBannerCover(selection, record.id, null);
        prepareBannerCover(record, coverFor(record.published));
      }
      async function generateBannerCover(record, automatic = false) {
        const selection = bannerSetup.value;
        const item = record.published;
        if (!selection || selection.saving || !item || !selection.ids.includes(record.id) || selection.pending.has(record.id)) return;
        const job = uniqueId();
        selection.pending.set(record.id, job);
        const isCurrent = () => bannerSetup.value === selection && selection.pending.get(record.id) === job;
        try {
          const { cover, blob } = resourceType(item) === 'link'
            ? { cover: await shareCover(item.url) }
            : await captureCover(item);
          if (isCurrent() && record.published && coverTarget(record.published) === coverTarget(item)) {
            setBannerCover(selection, record.id, cover, blob);
          }
        } catch (error) {
          if (isCurrent() && !automatic) ElMessage.warning(error.message || '无法生成封面，可手动上传图片。');
        } finally {
          if (isCurrent()) selection.pending.delete(record.id);
        }
      }
      async function saveBannerSetup() {
        const selection = bannerSetup.value;
        if (!canManageGroup.value || !selection || selection.pending.size || selection.saving) return;
        selection.saving = true;
        try {
          const rows = bannerDraftRows.value;
          let temporaryCover = false;
          for (const { cover, file } of rows) {
            if (file && !await keepFile(cover.id, file)) temporaryCover = true;
          }
          if (bannerSetup.value !== selection || !canManageGroup.value) return;
          data.bannerIds = rows.map(({ record }) => record.id);
          data.bannerCovers = Object.fromEntries(rows.flatMap(({ record }) => {
            const cover = selection.covers[record.id];
            return cover ? [[record.id, cover]] : [];
          }));
          if (persist()) {
            if (temporaryCover) ElMessage.warning('轮播设置已保存，部分封面仅在本次会话中可用。');
            else ElMessage.success('轮播设置已保存');
          }
          bannerSetup.value = null;
        } finally {
          selection.saving = false;
        }
      }
      const maintenanceKind = computed(() => page.value === 'platform' ? 'resource' : maintenanceTab.value);
      const maintenanceSortOrder = ref('ascending');
      const filterName = ref('');
      const filterCategory = ref('');
      const filterStatus = ref('');
      const filterOrg = ref(null);

      function status(record) {
        if (record.published) return record.draft ? '有未发布修改' : '已发布';
        return record.withdrawn ? '已下架' : '草稿';
      }
      function statusType(record) {
        if (!record.published) return 'info';
        return record.draft ? 'warning' : 'success';
      }
      const maintenanceItems = computed(() => {
        const kind = maintenanceKind.value;
        const query = clean(filterName.value);
        return data.records[kind].filter(record => {
          const item = record.draft || record.published;
          return organizationCanEdit(kind, record.orgId) && item &&
            (kind === 'resource' || !isSuper.value || !filterOrg.value || record.orgId === filterOrg.value) &&
            (!query || clean(item.title).includes(query)) &&
            (!filterCategory.value || item.category === filterCategory.value) &&
            (!filterStatus.value || status(record) === filterStatus.value);
        }).sort((a, b) => {
          const left = a.draft || a.published;
          const right = b.draft || b.published;
          const direction = maintenanceSortOrder.value === 'descending' ? -1 : 1;
          const groupOrder = kind === 'team' ? compareProducts(left, right) : 0;
          return compareSort(left, right, direction, groupOrder) ||
            (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0) || a.id.localeCompare(b.id);
        });
      });
      function resetContentFilters() {
        filterName.value = '';
        filterCategory.value = '';
        filterStatus.value = '';
      }
      function resetFilters() {
        resetContentFilters();
        if (page.value === 'branch') filterOrg.value = null;
      }
      watch(maintenanceKind, resetContentFilters);

      const editor = ref(null);
      const editorNeedsOrg = computed(() => Boolean(editor.value && editor.value.kind !== 'resource' && !editor.value.orgId));
      const editorOrganizations = computed(() => organizations.filter(org => organizationCanEdit('team', org.id)));
      const editorUploads = new Map();
      const saving = ref(false);
      const teamPanel = computed(() => editor.value?.teamPanel || null);
      const teacherSpecialtyOptions = computed(() => {
        const editing = editor.value;
        if (editing?.kind !== 'team') return [];
        return uniqueSpecialtyTags([...orgSpecialtyTags(editing.orgId), ...profileSpecialtyTags(editing.item.memberProfiles)])
          .sort((left, right) => left.localeCompare(right, 'zh-CN'));
      });
      const honorPicker = computed(() => editor.value?.honorPicker || null);
      const linkedHonorScore = computed(() => findHonorScore(editor.value?.item.officialScoreId, editor.value?.orgId));
      const honorScoreRows = computed(() => {
        const panel = honorPicker.value;
        if (!panel) return [];
        const { query, product } = panel.filters;
        return honorScores.filter(row => eligibleHonorScore(row, editor.value.orgId) &&
          (!product || product === row.product) &&
          (row.studentName.toLowerCase().includes(query) || row.studentNumber.toLowerCase().includes(query)))
          .sort((left, right) => clean(right.examDate).localeCompare(clean(left.examDate)));
      });
      const honorScorePage = computed(() => {
        const page = honorPicker.value?.page || 1;
        const start = (page - 1) * honorScorePageSize;
        return honorScoreRows.value.slice(start, start + honorScorePageSize);
      });
      const editorContentReady = computed(() => {
        const editing = editor.value;
        if (editing?.kind === 'honor') return editing.item.learningStoryHtml !== undefined;
        if (editing?.kind === 'outcome') return editing.item.caseHtml !== undefined;
        return editing?.kind !== 'resource' || editing.item.type !== 'article' || editing.item.articleHtml !== undefined;
      });
      const editorReady = computed(() => {
        const editing = editor.value;
        if (!editing || editorNeedsOrg.value || !editorContentReady.value) return false;
        return editing.kind !== 'team' || (!teamPanel.value && validTeamCaptain(editing.item, editing.orgId));
      });
      const editorPeople = computed(() => staff[editor.value?.orgId] || []);
      const editorTeams = computed(() => data.records.team
        .filter(record => record.orgId === editor.value?.orgId && record.published).sort(comparePublishedTeams));
      const selectedPeople = computed(() => editor.value?.kind === 'team' ? teamPeople(editor.value.item, editor.value.orgId) : []);
      const staffMatches = computed(() => {
        const query = clean(teamPanel.value?.query).toLowerCase();
        return editorPeople.value.filter(person => person.name.toLowerCase().includes(query));
      });
      watch(selectedPeople, ids => {
        if (editor.value?.kind !== 'team') return;
        for (const id of ids) {
          const item = editor.value.item;
          item.memberProfiles[id] ??= { specialties: [] };
        }
      }, { flush: 'sync' });

      function validTeamCaptain(item, targetOrg) {
        return Boolean(item.captain && staffName(item.captain, targetOrg));
      }

      function teamPeople(item, targetOrg) {
        return teamMemberIds(item).filter(id => staffName(id, targetOrg));
      }

      function orgSpecialtyTags(targetOrg) {
        const inUse = data.records.team.filter(record => record.orgId === targetOrg).flatMap(record => [
          ...profileSpecialtyTags(record.published?.memberProfiles), ...profileSpecialtyTags(record.draft?.memberProfiles)
        ]);
        return [...(data.specialtyTags[targetOrg] || []), ...inUse];
      }

      function rememberSpecialtyTags(targetOrg, item) {
        data.specialtyTags[targetOrg] = uniqueSpecialtyTags([...orgSpecialtyTags(targetOrg), ...profileSpecialtyTags(item.memberProfiles)]);
      }

      function updateTeacherSpecialties(values) {
        if (teamPanel.value?.mode !== 'profile') return;
        editor.value.item.memberProfiles[teamPanel.value.id].specialties = uniqueSpecialtyTags(values);
      }

      function addTeamMembers() {
        const panel = teamPanel.value;
        if (panel?.mode !== 'add') return;
        const newIds = panel.selected.filter(id => editorPeople.value.some(person => person.id === id));
        const item = editor.value.item;
        item.members = [...new Set([...selectedPeople.value, ...newIds])].filter(id => id !== item.captain);
        editor.value.teamPanel = null;
      }

      function setTeamCaptain(id) {
        const item = editor.value.item;
        const roster = selectedPeople.value;
        const previousCaptain = item.captain;
        if (id === previousCaptain || !roster.includes(id)) return;
        const removePrevious = teamPanel.value?.mode === 'replace';
        item.captain = id;
        item.members = roster.filter(member => member !== id && (!removePrevious || member !== previousCaptain));
        if (removePrevious) delete item.memberProfiles[previousCaptain];
        editor.value.teamPanel = null;
        suggestTeamName();
      }

      function removeTeamMember(id) {
        const item = editor.value.item;
        if (id !== item.captain) {
          item.members = (item.members || []).filter(member => member !== id);
          delete item.memberProfiles[id];
        } else if (selectedPeople.value.some(member => member !== id)) {
          editor.value.teamPanel = { mode: 'replace', candidate: '' };
        } else {
          ElMessage.warning('请先添加一位队员，再移出当前队长。');
        }
      }

      function blank(kind) {
        if (kind === 'resource') return { title: '', category: '', type: 'link', url: '', summary: '', blocks: [], attachment: null };
        if (kind === 'team') return { title: '', product: '', captain: '', members: [], memberProfiles: {} };
        if (kind === 'honor') return { title: '', officialScoreId: '', school: '', stage: '', grade: '', summary: '', coverImage: null, learningStoryHtml: '' };
        return { title: '', product: '', teamId: '', caseHtml: '', before: '', after: '', metric: '', source: '', lessons: '', attachment: null };
      }

      function editRecord(record = null) {
        const kind = maintenanceKind.value;
        const available = editorOrganizations.value;
        const defaultOrg = available.find(org => org.id === filterOrg.value) || (available.length === 1 ? available[0] : null);
        const targetOrg = record ? record.orgId : kind === 'resource' ? null : defaultOrg?.id ?? null;
        const canChooseOrg = !record && kind !== 'resource' && targetOrg === null && available.length > 0;
        if (!canChooseOrg && !organizationCanEdit(kind, targetOrg)) return;
        const item = record ? clone(record.draft || record.published) : blank(kind);
        item.sortOrder = sortNumber(item);
        if (kind === 'resource') item.type = resourceType(item);
        item.blocks ||= item.body ? [{ id: uniqueId(), type: 'text', heading: '', text: item.body }] : [];
        if (kind === 'resource') delete item.body;
        editorUploads.clear();
        editor.value = { id: record?.id, kind, orgId: targetOrg, item };
        if (kind === 'outcome') {
          const editing = editor.value;
          const team = publishedTeam(item.teamId, targetOrg);
          if (team) item.product = team.product;
          const result = legacyCaseResult(item);
          delete item.result;
          if (item.caseHtml === undefined || result) {
            const existingHtml = item.caseHtml;
            const story = existingHtml === undefined ? caseStoryFromLegacy(item) : [];
            const attachments = existingHtml === undefined ? [] : item.blocks;
            if (result) story.push({ type: 'text', heading: '成果说明', text: result });
            editing.item.caseHtml = undefined;
            legacyArticle(story, '', image => attachments.push(image)).then(html => {
              if (editor.value !== editing) return;
              editing.item.blocks = attachments;
              editing.item.caseHtml = (existingHtml || '') + html;
            });
          }
        }
        if (kind === 'honor' && item.learningStoryHtml === undefined) {
          const editing = editor.value;
          if (!clean(item.journey)) editing.item.learningStoryHtml = '';
          else legacyArticle([], item.journey).then(html => {
            if (editor.value === editing) editing.item.learningStoryHtml = html;
          });
        }
        if (kind === 'resource' && item.articleHtml === undefined) {
          const editing = editor.value;
          if (!item.blocks.length) editing.item.articleHtml = '';
          else legacyArticle(item.blocks).then(html => {
            if (editor.value === editing) editing.item.articleHtml = html;
          });
        }
      }

      function updateEditorOrg(targetOrg) {
        const editing = editor.value;
        if (!editing || editing.id || saving.value || editing.kind === 'resource' || editing.orgId === targetOrg || !organizationCanEdit(editing.kind, targetOrg)) return;
        const { kind, item } = editing;
        if (kind === 'team') {
          if (item.title === editing.suggestedTeamName) item.title = '';
          delete editing.suggestedTeamName;
          Object.assign(item, { captain: '', members: [], memberProfiles: {} });
          editing.teamPanel = null;
        } else if (kind === 'honor') {
          Object.assign(item, { officialScoreId: '', product: '', score: '', examDate: '', itemScores: {} });
          closeHonorPicker();
        } else if (kind === 'outcome') {
          Object.assign(item, { teamId: '', product: '' });
        }
        editing.orgId = targetOrg;
      }

      function chooseFile(event, target, field, imageOnly = false) {
        const file = event.target.files?.[0];
        if (!file) return;
        if (imageOnly && !file.type.startsWith('image/')) {
          ElMessage.warning('请选择图片文件。');
          return;
        }
        const id = uniqueId();
        stageFile(id, file);
        editorUploads.set(id, file);
        target[field] = { id, name: file.name, type: file.type, size: file.size };
        if (editor.value.kind === 'resource' && field === 'attachment' && !clean(editor.value.item.title)) {
          editor.value.item.title = file.name.replace(/\.[^.]+$/, '');
        }
        event.target.value = '';
      }

      function updateCaseTeam(id) {
        const editing = editor.value;
        editing.item.product = publishedTeam(id, editing.orgId)?.product || '';
      }

      function openHonorPicker() {
        const editing = editor.value;
        if (editing?.kind !== 'honor' || saving.value || !organizationCanEdit('honor', editing.orgId)) return;
        editing.honorPicker = { query: '', product: '', filters: { query: '', product: '' }, page: 1 };
      }

      function closeHonorPicker() {
        if (editor.value) editor.value.honorPicker = null;
      }

      function searchHonorScores() {
        const panel = honorPicker.value;
        if (!panel) return;
        panel.filters = { query: clean(panel.query).toLowerCase(), product: panel.product };
        panel.page = 1;
      }

      function applyHonorScore(scoreId) {
        const editing = editor.value;
        if (!honorPicker.value || !organizationCanEdit('honor', editing.orgId)) return;
        const row = honorScorePage.value.find(entry => entry.id === scoreId);
        if (!row) return;
        const { id, product, score, itemScores, examDate } = row;
        Object.assign(editing.item, { officialScoreId: id, product, score, itemScores: { ...itemScores }, examDate });
        closeHonorPicker();
      }

      function suggestTeamName() {
        const editing = editor.value;
        const item = editing.item;
        if (!clean(item.title) && item.captain && item.product) {
          editing.suggestedTeamName = staffName(item.captain, editing.orgId) + item.product + '学术战队';
          item.title = editing.suggestedTeamName;
        }
      }

      function organizationCanEdit(kind, targetOrg) {
        return kind === 'resource'
          ? canManageGroup.value && targetOrg === null
          : canManageBranch.value && Boolean(organizationNames[targetOrg]) && (isSuper.value || targetOrg === identity.value.orgId);
      }

      function publishError(kind, item, targetOrg) {
        if (!clean(item.title)) return '请填写展示名称。';
        if (kind === 'resource') {
          if (!item.category) return '请选择资料分类。';
          if (item.type === 'link' && !safeLink(item.url)) return '请输入完整的网页链接。';
          if (item.type === 'attachment' && !item.attachment) return '请上传资料附件。';
          if (resourceType(item) === 'article') {
            const hasContent = item.articleHtml === undefined
              ? item.blocks?.some(block => clean(block.text) || block.media) || clean(item.body)
              : hasArticleContent(item.articleHtml);
            if (!hasContent) return '请为图文稿件添加文字或图片。';
          }
        }
        if (kind === 'team') {
          if (!item.product || !validTeamCaptain(item, targetOrg)) return '请选择所属科目与本机构队长。';
          const missing = teamPeople(item, targetOrg).find(id => !clean(item.memberProfiles?.[id]?.bio));
          if (missing) return '请填写' + staffName(missing, targetOrg) + '的个人简介。';
        }
        if (kind === 'honor') {
          if (!findHonorScore(item.officialScoreId, targetOrg)) return '请从成绩管理选择一份本机构的有效官考成绩。';
          if (!clean(item.school) || !item.stage) return '请填写就读学校并选择学段。';
        }
        if (kind === 'outcome') {
          if (!publishedTeam(item.teamId, targetOrg)?.product) return '请选择所属战队。';
          const score = caseScorePair(item);
          if (!score?.metric) return '请填写进步科目、起点分和结果分。';
          if (![score.before, score.after].every(value => /^\d+(?:\.\d+)?$/.test(value) && Number.isFinite(Number(value)))) return '起点分和结果分需填写数字。';
          const hasStory = item.caseHtml === undefined
            ? caseStoryFromLegacy(item).some(block => clean(block.text) || block.media)
            : hasArticleContent(item.caseHtml, true);
          if (!hasStory) return '请填写案例正文。';
        }
        return '';
      }

      function persist() {
        try {
          localStorage.setItem(storageKey, JSON.stringify(data));
          return true;
        } catch {
          ElMessage.warning('浏览器无法持久保存，本次打开期间仍可继续演示。');
          return false;
        }
      }

      function previewEditor() {
        const editing = editor.value;
        if (!editing || !editorReady.value || honorPicker.value) return;
        showDetail(editing.kind, { orgId: editing.orgId, draft: clone(editing.item) }, true);
      }

      async function saveEditor(publish = false) {
        const editing = editor.value;
        if (!editing || saving.value || !editorReady.value || honorPicker.value || !organizationCanEdit(editing.kind, editing.orgId)) return;
        const item = clone(editing.item);
        item.sortOrder = sortNumber(item);
        if (editing.kind === 'team') {
          const roster = teamPeople(item, editing.orgId);
          item.members = roster.filter(id => id !== item.captain);
          item.memberProfiles = Object.fromEntries(roster.map(id => [id, item.memberProfiles[id]]));
        }
        if (editing.kind === 'resource' && item.type === 'article') {
          item.articleHtml = cleanHtml(item.articleHtml);
          delete item.blocks;
        }
        if (editing.kind === 'honor') {
          item.learningStoryHtml = cleanHtml(item.learningStoryHtml);
          delete item.journey;
        }
        if (editing.kind === 'outcome') {
          item.caseHtml = cleanHtml(item.caseHtml);
          for (const field of ['body', 'context', 'problem', 'method', 'takeaway', 'duration']) delete item[field];
        }
        if (publish) {
          const error = publishError(editing.kind, item, editing.orgId);
          if (error) return ElMessage.warning(error);
        }
        saving.value = true;
        try {
          const id = editing.id || uniqueId();
          const media = [item.attachment, item.coverImage, ...((item.blocks || []).map(block => block.media)),
            ...Object.values(item.memberProfiles || {}).map(profile => profile.photo)];
          for (const entry of media) {
            if (entry && editorUploads.has(entry.id) && !await keepFile(entry.id, editorUploads.get(entry.id))) {
              ElMessage.warning('附件已在本次会话中保存。');
            }
          }
          if (editor.value !== editing || !organizationCanEdit(editing.kind, editing.orgId)) return;
          const time = new Date().toISOString();
          const collection = data.records[editing.kind];
          let record = collection.find(row => row.id === id);
          if (!record) {
            record = { id, orgId: editing.orgId, draft: null, published: null, publishedAt: '', updatedAt: time };
            collection.push(record);
            record = collection[collection.length - 1];
          }
          record.updatedAt = time;
          if (publish) {
            setPublished(editing.kind, record, item, time);
          } else {
            if (editing.kind === 'team') rememberSpecialtyTags(record.orgId, item);
            record.draft = item;
          }
          const saved = persist();
          editor.value = null;
          editorUploads.clear();
          if (saved) ElMessage.success(publish ? '已发布' : '草稿已保存');
        } finally {
          saving.value = false;
        }
      }

      function setPublished(kind, record, item, time) {
        if (kind === 'outcome') item.product = publishedTeam(item.teamId, record.orgId).product;
        if (kind === 'team') rememberSpecialtyTags(record.orgId, item);
        record.published = item;
        record.draft = null;
        record.withdrawn = false;
        record.publishedAt = time;
        record.updatedAt = time;
      }

      function publishRecord(record) {
        const kind = maintenanceKind.value;
        if (!record.draft || record.published || !organizationCanEdit(kind, record.orgId)) return;
        const item = { ...clone(record.draft), sortOrder: sortNumber(record.draft) };
        const error = publishError(kind, item, record.orgId);
        if (error) return ElMessage.warning(error);
        setPublished(kind, record, item, new Date().toISOString());
        if (persist()) ElMessage.success('已发布');
      }

      function withdrawRecord(record) {
        const kind = maintenanceKind.value;
        if (!record.published || !organizationCanEdit(kind, record.orgId)) return;
        record.draft ||= clone(record.published);
        record.published = null;
        if (kind === 'resource') {
          data.bannerIds = data.bannerIds.filter(id => id !== record.id);
          delete data.bannerCovers[record.id];
        }
        record.withdrawn = true;
        record.updatedAt = new Date().toISOString();
        if (persist()) ElMessage.success('已下架');
      }

      return {
        data, organizations, organizationNames, categories, products, stages, labels, identities, identityId, isSuper, canPlan,
        canManageGroup, canManageBranch, chosenOrg, orgId, orgName, page, currentPage, currentParent, go, sidebarOpen, workArea,
        activeBanner, autoplay, bannerHover, bannerRecords, currentBanner, bannerMedia, bannerSnapshot, setBanner, publishedResources, anchors, jump,
        bannerSetup, bannerOptions, bannerDraftRows, openBannerSetup, addBanner, moveBanner, removeBanner, saveBannerSetup,
        coverSource, uploadBannerCover, resetBannerCover, generateBannerCover, snapshotFormat,
        teams, honors, outcomes, teamGroups, honorGroups, honorProduct, itemSummary, staffName, teamName,
        detail, reading, list, listItems, listProduct, listStage,
        listSearch, listPage, directoryProducts, openList, closeList, closeReading, categoryLabel, resourceType, resourceTypes,
        showDetail, maintenanceTab, maintenanceKind, branchTabs, maintenanceItems, maintenanceSortOrder, filterName, filterCategory, filterStatus, filterOrg,
        status, statusType, resetFilters, editor, editorNeedsOrg, editorOrganizations, updateEditorOrg, saving, editorTeams, selectedPeople, sortNumber, editorReady, editorContentReady,
        teamPanel, staffMatches, addTeamMembers, setTeamCaptain, removeTeamMember, teacherSpecialtyOptions, updateTeacherSpecialties,
        honorPicker, linkedHonorScore, honorScoreProducts, honorScoreRows, honorScorePage, honorScorePageSize,
        openHonorPicker, closeHonorPicker, searchHonorScores, applyHonorScore, honorScoreBreakdown,
        editRecord, chooseFile, caseScoreSummary, updateCaseTeam, suggestTeamName, previewEditor, saveEditor, publishRecord, withdrawRecord, formatDate
      };
    }
  };

  createApp(App).use(ElementPlus, { locale: window.ElementPlusLocaleZhCn }).mount('#app');
})();
