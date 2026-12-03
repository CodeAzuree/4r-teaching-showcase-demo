(() => {
  const organizations = [
    [116, '武汉学校'], [117, '北京学校'], [179, '重庆学校'], [181, '集团机关'],
    [182, '青岛学校'], [184, '石家庄学校'], [202, '厦门学校'], [204, '台州学校'],
    [206, '温州学校'], [208, '长沙学校'], [210, '成都学校'], [213, '哈尔滨学校'],
    [215, '太原学校'], [217, '大连学校'], [219, '广州学校'], [221, '上海学校'],
    [223, '昆明学校'], [225, '嘉兴学校'], [227, '苏州学校'], [229, '沈阳学校'],
    [231, '杭州学校'], [233, '济南学校'], [235, '合肥学校'], [238, '无锡学校'],
    [240, '福州学校'], [243, '佛山学校'], [245, '郑州学校'], [247, '南宁学校'],
    [256, '泉州学校'], [260, '湖州学校'], [261, '金华学校'], [262, '南京学校'],
    [263, '宁波学校'], [264, '绍兴学校'], [265, '西安学校'], [266, '淄博学校'],
    [267, '常州学校'], [268, '深圳学校'], [269, '潍坊学校'], [270, '洛阳学校'],
    [296, '东莞学校'], [297, '珠海学校'], [298, '天津学校'], [830, '南昌学校'],
    [867, '绵阳学校'], [870, '邯郸学校']
  ].map(([id, name]) => ({ id, name }));

  const categories = ['理论与战略', '方法论与差异化', '技能与工具', '教研培训'];
  const products = ['雅思', '托福', 'SAT', '留学预备'];
  const stages = ['初中', '高中', '大学', '其他'];
  const skills = ['听力', '阅读', '口语', '写作'];
  const resourcesUrl = 'https://mcn6lcas1bhc.feishuapp.com/app/app_17c3cbhdjha';
  const records = { resource: [], team: [], honor: [], outcome: [] };
  const staff = {};
  const bios = {};

  function add(kind, id, published, orgId = null, publishedAt = '2026-11-24T09:00:00+08:00') {
    records[kind].push({ id, orgId, published, draft: null, publishedAt, updatedAt: publishedAt });
  }

  add('resource', 'declaration', {
    title: '新航道 4R 个性化学习方案宣言', category: categories[0], format: '文章',
    summary: '从结果、责任、检查和激励四个维度，理解 4R 如何回应学员的个性化学习需求。',
    body: '4R 以 Result（结果）、Responsibility（责任）、Review（检查）、Reward（激励）组织学习方案。员工可以从这四个角度回看一次完整的教学服务：目标如何约定，任务如何落实，过程如何检查，进展如何反馈。\n\n本页为原型资料摘要，原文收录于集团资料库的「学习专栏」。',
    cover: 'assets/learning.jpg', sourceUrl: resourcesUrl + '/articles'
  }, null, '2026-12-01T09:00:00+08:00');
  add('resource', 'seven-steps', {
    title: '4R 个性化七步落地实战交流', category: categories[1], format: '文章',
    summary: '结合分校落地经验，梳理目标确认、教学实施和过程复盘中的关键问题。',
    body: '会前可带着三个问题查阅资料：如何确认学员起点与目标，如何把教学安排落实到每次课，如何根据过程反馈调整安排。\n\n原资料收录于集团资料库「全国校长会 → 4R 个性化七步落地实战交流」。',
    cover: 'assets/method.jpg', sourceUrl: resourcesUrl + '/documents'
  }, null, '2026-11-30T09:00:00+08:00');
  add('resource', 'training', {
    title: '4R 系统使用专项会', category: categories[3], format: '文章',
    summary: '从系统操作与日常协作两个角度，回顾员工培训材料。',
    body: '可在专项会资料中查阅系统操作、培训安排和交流材料。适合新加入战队的同事快速熟悉日常操作。\n\n原资料收录于集团资料库「专题培训会 → 4R 系统使用专项会」。',
    cover: 'assets/training.jpg', sourceUrl: resourcesUrl + '/documents'
  }, null, '2026-11-29T09:00:00+08:00');
  add('resource', 'handbook', {
    title: '战队产品手册标准化资料', category: categories[2], format: '资料',
    summary: '汇总雅思、托福战队产品手册在原资料库中的查阅入口。',
    body: '到集团资料库的「标准化设计源文件 → 战队产品手册标准化」可查阅各考试产品的手册素材。\n\n选用资料时可按产品与使用场景查找对应版本。',
    sourceUrl: resourcesUrl + '/documents'
  });
  add('resource', 'discussion', {
    title: '深入 4R 个性化推广七个思考', category: categories[0], format: '资料',
    summary: '集团资料库收录的 4R 推广交流材料。',
    body: '原资料收录于集团资料库「办公会领导直管学校会议 → 强化七个意识 全面招生」。',
    sourceUrl: resourcesUrl + '/documents'
  }, null, '2026-11-20T09:00:00+08:00');
  add('resource', 'library-link', {
    title: '4R 全国推广会议资料库', category: categories[1], type: 'link', url: resourcesUrl,
    summary: '查阅集团学习专栏、调研回顾与会议原资料。'
  }, null, '2026-11-18T09:00:00+08:00');
  add('resource', 'system-guide', {
    title: '4R 系统使用帮助', category: categories[2], type: 'attachment',
    summary: '员工端与学员端的操作帮助。',
    attachment: { url: './assets/4r-user-guide.pdf', name: '4R系统使用帮助_20261029.pdf', type: 'application/pdf' }
  }, null, '2026-11-17T09:00:00+08:00');
  add('resource', 'teaching-review-slides', {
    title: '4R 课堂复盘示例', category: categories[3], type: 'attachment',
    summary: '两页课后复盘示例。',
    attachment: { sample: 'teaching-review', name: '4R课堂复盘示例.pptx', type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }
  }, null, '2026-11-16T09:00:00+08:00');

  for (const record of records.resource) {
    if (record.published.type) continue;
    record.published.type = 'article';
    record.published.blocks = [
      { id: record.id + '-body', type: 'text', heading: '', text: record.published.body },
      ...(record.published.cover ? [{
        id: record.id + '-figure', type: 'image', text: '原型配图',
        media: { url: record.published.cover, type: 'image/jpeg', name: '稿件配图' }
      }] : [])
    ];
  }

  function addStaff(orgId, people) {
    staff[orgId] = people.map(([name, bio], index) => {
      const id = orgId + '-staff-' + (index + 1);
      if (bio) bios[orgId + ':' + id] = bio;
      return { id, name };
    });
  }

  function addTeam(orgId, key, title, product, captain, members) {
    add('team', key, {
      title, product, captain: staff[orgId][captain].id,
      members: members.map(index => staff[orgId][index].id)
    }, orgId);
  }

  addStaff(116, [
    ['周老师', '负责雅思学术战队的教学安排与阶段复盘，擅长阅读诊断和训练规划。'],
    ['许老师', '负责雅思听力和口语，常用精听复盘与场景表达帮助学员建立稳定的解题步骤。'],
    ['韩老师', '负责雅思写作，重视范例拆解、逐稿反馈和独立论证能力。'],
    ['陈老师', '负责托福阅读和学术词汇教学，擅长把长篇阅读拆分成短任务。'],
    ['王老师', '负责托福听力，关注学术场景笔记和信息结构识别。'],
    ['郭老师', '负责托福口语及写作，重视课堂练习中的即时反馈。'],
    ['陆老师', '负责 SAT 阅读和文法教学，帮助学员梳理证据与论点的关系。'],
    ['郑老师', '负责 SAT 数学训练，强调先解释问题，再选择解题路径。'],
    ['顾老师', '负责留学预备课程，通过分级阅读和讨论建立学术表达习惯。'],
    ['孟老师', '负责留学预备的写作与学习策略指导。'],
    ['高老师', '组织雅思阶段诊断和目标拆解，关注不同起点的训练节奏。']
  ]);
  addTeam(116, 'wuhan-ielts', '周老师雅思学术战队', '雅思', 0, [1, 2, 10, 4]);
  addTeam(116, 'wuhan-toefl', '陈老师托福学术战队', '托福', 3, [4, 5]);
  addTeam(116, 'wuhan-ielts-listening', '许老师雅思听说战队', '雅思', 1, [0, 2]);
  addTeam(116, 'wuhan-ielts-writing', '韩老师雅思写作战队', '雅思', 2, [0, 10]);
  addTeam(116, 'wuhan-ielts-stage', '高老师雅思进阶战队', '雅思', 10, [1, 2]);
  addTeam(116, 'wuhan-toefl-listening', '王老师托福听力战队', '托福', 4, [3, 5]);
  addTeam(116, 'wuhan-toefl-speaking', '郭老师托福听说战队', '托福', 5, [3, 4]);
  addTeam(116, 'wuhan-sat', '陆老师 SAT 学术战队', 'SAT', 6, [7]);
  addTeam(116, 'wuhan-prep', '顾老师留学预备战队', '留学预备', 8, [9]);
  add('honor', 'wuhan-lin', {
    title: '林同学', product: '雅思', score: '8.0', school: '武汉示例高中', stage: '高中', grade: '高二',
    itemScores: { 听力: '8.5', 阅读: '8.5', 口语: '7.5', 写作: '7.5' },
    examDate: '2026-11-23', summary: '从理顺阅读答题节奏开始，逐步养成错题复盘和精听的习惯。',
    coverImage: { url: 'assets/honor-study.jpg', type: 'image/jpeg', name: '备考场景示意配图' },
    learningStoryHtml: '<h2>先解决答题时间分配</h2><p>备考初期，林同学容易在一道阅读题上停留过久。每次练习结束后，他开始记下最耗时的题目，对照原文找出卡住的位置。</p><h2>把复盘变成每周习惯</h2><ul><li>阅读错题按定位、同义替换和题干理解分类。</li><li>听力练习后复听漏掉的片段，记录影响理解的词句。</li></ul><p>临近考试，他按官考时长完成整套练习，再针对暴露出的写作论证问题单独修改。</p>'
  }, 116);
  add('honor', 'wuhan-zhang', {
    title: '张同学', product: '托福', score: '5.5', school: '武汉示例大学', stage: '大学', grade: '大二',
    examDate: '2026-11-17', journey: '围绕学术场景的听说任务调整学习节奏，整理主题词汇并坚持口语录音复听。'
  }, 116);
  add('honor', 'wuhan-xu', {
    title: '徐同学', product: '雅思', score: '7.5', school: '武汉示例大学', stage: '大学', grade: '大三',
    examDate: '2026-11-08', journey: '用分阶段的写作练习和阅读限时任务提高稳定性，考前专注完成每周计划。'
  }, 116);
  add('honor', 'wuhan-sat-honor', {
    title: '沈同学', product: 'SAT', score: '1520', school: '武汉示例高中', stage: '高中', grade: '高三',
    itemScores: { 阅读与文法: '740', 数学: '780' },
    examDate: '2026-11-06', journey: '先按考试模块建立错题记录，复习时用自己的话解释每个正确选项。通过分周套题训练逐步稳定完成节奏。'
  }, 116);
  add('outcome', 'wuhan-reading', {
    title: '用错因复盘提高限时阅读的稳定性', product: '雅思', teamId: 'wuhan-ielts',
    problem: '阅读定位耗时较长，做对的题也难以解释依据。',
    result: '雅思阅读 5.5 → 7.0', before: '5.5', after: '7.0', metric: '阅读', source: '入学测评至阶段模考',
    method: '先把错题按定位、同义替换和题干判断分组。每次课只处理一个主要错因，再用新的同类题验证能否独立运用。\n最后两周加入限时练习，按完成率与正确率调整训练量。',
    duration: '6 周', lessons: '12', context: '高中阶段。词汇量能支持常规文章阅读，答题时定位意图和题干关键词常出现偏差。',
    takeaway: '适用于有一定词汇基础、限时阅读稳定性不足的学员。每周单独核对常见错因的变化，用新题验证方法能否迁移。',
    blocks: [
      { id: 'review-one', type: 'text', heading: '第一次复盘定位错因', text: '先保留原始答题思路，把定位错误、替换识别和题干判断分开记录。每次课从最常出现的错因切入。' },
      { id: 'review-photo', type: 'image', text: '课后复盘与错因归类示意', media: { url: 'assets/lesson-review.jpg', type: 'image/jpeg', name: '教学过程配图' } },
      { id: 'review-two', type: 'text', heading: '用新题检验迁移', text: '更换素材和题目，验证学员能否在不同语境中复述证据并独立定位。考前再加入限时组合练习。' }
    ]
  }, 116);
  add('outcome', 'wuhan-speaking', {
    title: '用口语录音复听完善回答结构', product: '托福', teamId: 'wuhan-toefl',
    problem: '准备时间充足时可以回答，限时表达时容易遗漏重点。', result: '阶段口语测评 3.5 → 4.5',
    before: '3.5', after: '4.5', metric: '口语', source: '阶段测评',
    method: '将同一个问题拆成提纲、连续表达和复听三个步骤。课后保留一段录音，下次课只对照一个要点检查改进，再切换到新话题验证。',
    duration: '4 周'
  }, 116);

  addStaff(117, [
    ['马老师', '负责雅思授课与任务安排，关注学习目标的可执行性。'],
    ['程老师', '擅长写作审题、论点组织和段落反馈。'], ['林老师', '负责雅思阅读与听力。']
  ]);
  addTeam(117, 'beijing-ielts', '马老师雅思精进战队', '雅思', 0, [1, 2]);
  add('honor', 'beijing-li', {
    title: '李同学', product: '雅思', score: '7.5', school: '北京示例高中', stage: '高中', grade: '高三',
    examDate: '2026-11-18', journey: '围绕阅读与写作两项建立每周任务，保留范文修改记录，并在阶段模考中调整答题时间。'
  }, 117);
  add('outcome', 'beijing-writing', {
    title: '用段落反馈改善写作论证', product: '雅思', teamId: 'beijing-ielts',
    problem: '作文结构完整，观点与例证之间关联较弱。', result: '写作阶段测评从 5.0 提升至 6.5',
    before: '5.0', after: '6.5', metric: '写作', source: '阶段测评',
    method: '每周选一段典型论证，从观点、解释、例证三个部分回看。周末独立写一段同题型文章，按录入的反馈修改后再次提交。'
  }, 117);

  addStaff(182, [
    ['蒋老师', '负责托福学习规划与阶段总结，擅长用任务拆解提升完成度。'],
    ['罗老师', '负责托福听力和学术词汇教学。'], ['唐老师', '负责托福阅读与试题复盘。']
  ]);
  addTeam(182, 'qingdao-toefl', '蒋老师托福进阶战队', '托福', 0, [1, 2]);
  add('honor', 'qingdao-sun', {
    title: '孙同学', product: '托福', score: '5.5', school: '青岛示例大学', stage: '大学', grade: '大三',
    examDate: '2026-11-20', journey: '用每周话题练习积累学术场景词汇，完成精听任务后再做整段信息归纳。'
  }, 182);
  add('outcome', 'qingdao-listening', {
    title: '用信息结构笔记强化学术听力', product: '托福', teamId: 'qingdao-toefl',
    problem: '能记下细节，但复述时难以归纳讲座主线。', result: '阶段练习中能稳定区分观点与支撑信息',
    method: '先用简短材料练习记录主题和转折。逐步加长材料，并在复述后对照文本找出被忽略的逻辑连接。'
  }, 182);

  const facultySpecialties = [
    ['雅思阅读', '学情诊断'], ['雅思听力', '口语训练'], ['雅思写作', '逐稿反馈'], ['托福阅读', '学术词汇'],
    ['托福听力', '逻辑笔记'], ['托福口语', '课堂反馈'], ['SAT 阅读', '证据定位'], ['SAT 数学', '解题思路'],
    ['学术阅读', '分级训练'], ['学术写作', '过渡课程'], ['课程规划', '阶段复盘'], ['分项提升', '过程评估']
  ];
  const principles = [
    '从学生当下遇到的一个问题出发，用可验证的练习逐步建立能力。',
    '让学员说得出方法，也能在新的题目中独立运用。',
    '用反馈帮助学员看见进步，用复盘把进步变成习惯。'
  ];
  const profiles = {};
  Object.entries(staff).forEach(([org, people], group) => people.forEach((person, index) => {
    const portrait = (index + group * 4) % 12;
    const key = org + ':' + person.id;
    profiles[key] = { portrait, bio: bios[key], philosophy: principles[index % principles.length], specialties: facultySpecialties[portrait] };
  }));

  for (const { id } of organizations) {
    if (!staff[id]) addStaff(id, [['示例教师 A'], ['示例教师 B']]);
  }

  const honorScoreProducts = ['雅思', '托福', '留学预备'];
  const honorScores = records.honor.flatMap(({ id, orgId, published }, index) => {
    const { title, product, score, itemScores = {}, examDate } = published;
    if (!honorScoreProducts.includes(product)) return [];
    const scoreId = 'demo-score-' + id;
    published.officialScoreId = scoreId;
    return [{ id: scoreId, orgId, studentName: title, studentNumber: 'DEMO-' + (1001 + index),
      examType: '官考', status: 'normal', product, score, itemScores, examDate }];
  });
  const linScore = honorScores.find(row => row.id === 'demo-score-wuhan-lin');
  honorScores.push(
    { ...linScore, id: 'demo-score-wuhan-lin-oct', examDate: '2026-10-18', score: '7.0',
      itemScores: { 听力: '7.5', 阅读: '7.0', 口语: '6.5', 写作: '7.0' } },
    { id: 'demo-score-wuhan-prep', orgId: 116, studentName: '程同学', studentNumber: 'DEMO-1007',
      examType: '官考', status: 'normal', product: '留学预备', examDate: '2026-11-15', score: '78',
      itemScores: { 科目1: '82', 科目2: '76', 科目3: '79', 科目4: '75' } }
  );

  window.TeachingDemoData = { organizations, categories, products, stages, skills, records, staff, bios, profiles, honorScores, honorScoreProducts };
})();
