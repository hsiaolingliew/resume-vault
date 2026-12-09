/* ============================================================
   智能履历总库 · 扫码考试求职匹配与岗位定向简历生成系统
   交互原型 — 单文件逻辑（localStorage 持久化）
   Author: Liew Hsiao Ling
   ============================================================ */
(() => {
  'use strict';


/* ---------- 内联 SVG 图标（不依赖 emoji 字体） ---------- */
const ICONS = {
  medal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="15" r="6"/><path d="M8.2 9.6 6 3h12l-2.2 6.6"/><path d="M12 12.8v2.6"/></svg>',
  cap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 4 10 5-10 5L2 9z"/><path d="M6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/><path d="M22 9v6"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
  brief: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7"/><path d="M2.5 12.5h19"/></svg>',
  rocket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c3.5 2 5.5 5.5 5.5 9.5 0 3-1 5.5-2.5 7.5h-6C7.5 17.5 6.5 15 6.5 12c0-4 2-7.5 5.5-9.5Z"/><circle cx="12" cy="10" r="1.8"/><path d="M9 19.5c-1.2 1-2 1.5-3 1.5.2-1.2.4-2.3 1-3.5M15 19.5c1.2 1 2 1.5 3 1.5-.2-1.2-.4-2.3-1-3.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5 12 20.5a5 5 0 0 1-7-7l9-9a3.4 3.4 0 0 1 4.8 4.8l-9 9a1.8 1.8 0 0 1-2.5-2.5l8.3-8.3"/></svg>',
  dot: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="6"/></svg>',
};
function icon(name, size = 15, color = 'currentColor') {
  return `<span style="display:inline-flex;width:${size}px;height:${size}px;color:${color}">${ICONS[name] || ''}</span>`;
}

  /* ---------------- 工具 ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date().toISOString().slice(0, 10);
  const fmtDate = (d) => (d || '').replace(/-/g, '.').slice(0, 10);
  const pct = (n) => Math.round(n);
  const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, n));
  const uniq = (a) => [...new Set(a.filter(Boolean))];

  function toast(msg, kind = 'ok') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span class="dot" style="background:${kind === 'ok' ? '#3ddc97' : kind === 'warn' ? '#f0b429' : '#e8735f'}"></span><span>${esc(msg)}</span>`;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = '0'; t.style.transform = 'translateX(20px)'; }, 2600);
    setTimeout(() => t.remove(), 3000);
  }

  /* ---------------- 示例数据 ---------------- */
  const SEED = () => ({
    profile: {
      name: 'Liew Hsiao Ling',
      en: 'Liew Hsiao Ling',
      title: '数据分析 / 教育科技产品运营',
      email: 'hsiaolingliew@proton.me',
      phone: '+60 12-236 6418',
      city: '吉隆坡, 马来西亚',
      nationality: '马来西亚',
      birth: '1990-03-05',
      summary: '7 年数据分析与教育科技运营经验，擅长把考试成绩与学习行为数据转化为招生与教学决策；具备跨部门项目落地与双语（中/英/马来）沟通能力。',
      account: 'HSL-790305-548',
      qrPublic: true,          // 个人二维码对外可被机构扫码调取
      autoExpire: 30,          // 授权有效期（天）
      skills: ['SQL', 'Python', 'Tableau', 'Power BI', 'Excel 建模', 'A/B 测试', '用户研究', '数据治理', '项目管理', '双语沟通', '课程设计', 'SPSS'],
    },
    awards: [
      { id: 'aw1', title: '马来西亚数据科学协会年度优秀分析师', org: 'Malaysia Data Science Association', date: '2023-11-18', level: '国家级', tags: ['数据分析', '行业认可'], file: 'award_2023.pdf', verified: true, vis: true },
      { id: 'aw2', title: '全国大学生统计建模大赛一等奖', org: '中国统计教育学会', date: '2013-09-20', level: '国家级', tags: ['统计建模', '数学'], file: 'award_2013.pdf', verified: true, vis: true },
      { id: 'aw3', title: '校级优秀毕业生 (Dean\u2019s List)', org: 'Universiti Malaya', date: '2014-07-01', level: '校级', tags: ['学业表现'], file: 'deans_list.pdf', verified: true, vis: true },
      { id: 'aw4', title: '企业内部创新奖 — 招生漏斗看板', org: 'EduNova Group', date: '2022-12-15', level: '企业级', tags: ['数据可视化', '业务价值'], file: '', verified: false, vis: true },
    ],
    edu: [
      { id: 'ed1', school: 'Universiti Malaya（马来亚大学）', degree: '硕士', major: '数据科学 (Data Science)', start: '2014-09', end: '2016-07', gpa: '3.86 / 4.00', honors: '院长嘉许名单', tags: ['数据科学', '机器学习', '统计学'], verified: true, vis: true },
      { id: 'ed2', school: 'Universiti Tunku Abdul Rahman（拉曼大学）', degree: '学士', major: '统计学 (Statistics)', start: '2010-09', end: '2014-07', gpa: '3.72 / 4.00', honors: '一等荣誉学位', tags: ['统计学', '数学建模'], verified: true, vis: true },
      { id: 'ed3', school: 'SMJK Chung Ling（钟灵国民型中学）', degree: '高中', major: '理科', start: '2004-01', end: '2009-12', gpa: 'SPM 9A', honors: '理科班班长', tags: ['理科'], verified: true, vis: false },
    ],
    exams: [
      { id: 'ex1', name: '雅思 IELTS Academic', org: 'British Council', date: '2019-05-11', score: '7.5', full: '9.0', breakdown: '听力 8.0 / 阅读 8.5 / 写作 6.5 / 口语 7.0', tags: ['英语', '语言能力'], file: 'ielts_trf.pdf', verified: true, vis: true },
      { id: 'ex2', name: 'Google Data Analytics Professional Certificate', org: 'Google / Coursera', date: '2021-08-30', score: '通过', full: '', breakdown: '8 门课程全部完成', tags: ['数据分析', 'SQL', 'Tableau'], file: 'google_da.pdf', verified: true, vis: true },
      { id: 'ex3', name: 'PMP 项目管理专业人士', org: 'PMI', date: '2023-03-22', score: 'Above Target', full: '', breakdown: '人员 88% / 过程 82% / 业务环境 90%', tags: ['项目管理', 'PMP'], file: 'pmp.pdf', verified: true, vis: true },
      { id: 'ex4', name: '大学英语六级 CET-6', org: '教育部考试中心', date: '2012-12-22', score: '512', full: '710', breakdown: '', tags: ['英语'], file: '', verified: false, vis: true },
      { id: 'ex5', name: 'SPM 马来西亚教育文凭', org: 'Lembaga Peperiksaan Malaysia', date: '2009-11-20', score: '9A', full: '', breakdown: '数学 A+ / 高级数学 A+ / 物理 A', tags: ['理科', '数学'], file: 'spm.pdf', verified: true, vis: true },
    ],
    works: [
      { id: 'wk1', role: '高级数据分析师', org: 'EduNova Group（教育科技）', start: '2021-04', end: '', current: true, desc: '负责招生与学习行为数据体系搭建；主导招生漏斗看板，使转化率提升 18%；带领 3 人小组完成 A/B 测试体系落地。', tags: ['数据分析', 'SQL', 'Tableau', 'A/B 测试', '项目管理'], verified: true, vis: true },
      { id: 'wk2', role: '产品运营专员', org: 'Sunway Education（招生办）', start: '2017-06', end: '2021-03', current: false, desc: '统筹线上招生渠道运营，年招生咨询量 1.2 万+；设计报名资料核验流程，将人工审核时长缩短 40%。', tags: ['产品运营', '招生', '用户研究', 'Excel 建模'], verified: true, vis: true },
      { id: 'wk3', role: '数据分析实习生', org: 'Axiata Digital', start: '2016-08', end: '2017-05', current: false, desc: '用户分群与留存分析，产出 6 份专题报告支撑市场投放决策。', tags: ['Python', '用户研究', '数据可视化'], verified: true, vis: true },
    ],
    projects: [
      { id: 'pj1', role: '项目负责人 · 招生智能匹配引擎', org: 'EduNova Group', start: '2023-02', end: '2023-10', current: false, desc: '以课程要求与学员履历做多维匹配，匹配准确率 87%，试点覆盖 4 个校区。', tags: ['Python', '推荐系统', '数据治理'], verified: true, vis: true },
      { id: 'pj2', role: '独立作者 · 双语数据可视化课程', org: 'Udemy', start: '2022-01', end: '2022-06', current: false, desc: '累计学员 4,300+，评分 4.7/5；覆盖 Tableau 与 Power BI 实战。', tags: ['Tableau', '课程设计', '双语沟通'], verified: true, vis: true },
    ],
    applications: [],   // 报名记录
    authLogs: [
      { id: 'lg1', who: 'British Council 考点', what: '核验 IELTS 成绩单', at: '2025-01-08 10:22', mode: '扫码调取' },
      { id: 'lg2', who: 'EduNova HR', what: '查看工作经历 2 项', at: '2025-02-14 15:40', mode: '账号授权' },
    ],
    todos: [],
    selectedExam: 'e1',
    selectedJob: 'j1',
    resumes: {},
  });

  /* ---------------- 考试与岗位样本 ---------------- */
  const EXAMS = [
    {
      id: 'e1', code: 'EXM-MBA-2026', name: '2026 年 MBA 招生入学考试', org: 'Universiti Malaya 商学院',
      tag: '研究生入学', deadline: '2026-03-31', examAt: '2026-04-18 09:00', venue: '马来亚大学 主校区 · 考场 B3', fee: 'RM 250',
      desc: '面向具有 3 年以上工作经验的管理类硕士申请者，考察分析写作、数据推理与英文表达。',
      req: {
        degree: '学士', gpaMin: 3.0, years: 3, lang: '英语（雅思 6.5 或同等）',
        skills: ['数据分析', '英语', '项目管理', '逻辑推理'],
        bonus: ['统计建模', 'PMP', '双语沟通'],
        docs: ['本科成绩单', '学位证书', '雅思/托福成绩', '工作证明', '两封推荐信'],
      },
    },
    {
      id: 'e2', code: 'EXM-CDA-2026', name: 'CDA 数据分析师（Level II）认证考试', org: '中国商业统计学会',
      tag: '职业资格', deadline: '2026-02-20', examAt: '2026-03-14 13:30', venue: '线上机考（远程监考）', fee: 'RM 480',
      desc: '考核 SQL、统计分析、数据可视化与业务建模能力，需提交 1 份实战项目报告。',
      req: {
        degree: '学士', gpaMin: 0, years: 1, lang: '中文或英文',
        skills: ['SQL', 'Python', '统计学', '数据可视化', 'Tableau'],
        bonus: ['A/B 测试', '数据治理', 'Excel 建模'],
        docs: ['身份证明', '学历证明', '项目报告（PDF）'],
      },
    },
    {
      id: 'e3', code: 'EXM-TEACH-2026', name: '中学数学教师资格认证（笔试）', org: '马来西亚教育部',
      tag: '教师资质', deadline: '2026-01-25', examAt: '2026-02-28 08:30', venue: 'Kuala Lumpur 考试中心 A 座', fee: 'RM 120',
      desc: '考察中学数学学科知识与教育心理学基础，需具备相关学科背景。',
      req: {
        degree: '学士', gpaMin: 2.75, years: 0, lang: '马来语 / 英语',
        skills: ['数学', '课程设计', '双语沟通', '教育心理学'],
        bonus: ['统计学', '公开演讲'],
        docs: ['学位证书', '成绩单', '无犯罪记录证明', '体检报告'],
      },
    },
  ];

  const JOBS = [
    {
      id: 'j1', code: 'JOB-DA-SR-0912', title: '高级数据分析师（教育科技）', company: 'Sunway Digital Sdn Bhd',
      location: '吉隆坡 · 混合办公', salary: 'RM 9,000 – 12,000 / 月', posted: '2026-01-12',
      desc: '我们正在寻找一位既懂数据又懂教育业务的高级分析师，负责招生与学习成效数据体系，直接向数据负责人汇报。你将与产品、市场、教务团队紧密协作，把复杂数据转化为可执行的增长策略。',
      req: {
        degree: '学士及以上', gpaMin: 0, years: 4,
        skills: ['SQL', 'Python', 'Tableau', 'A/B 测试', '数据治理', '用户研究', 'dbt'],
        bonus: ['Power BI', '项目管理', '教育行业经验', '双语沟通'],
        nice: ['推荐系统', '用户增长', '机器学习'],
        keywords: ['招生转化', '看板搭建', '跨部门协作', '数据驱动决策'],
      },
    },
    {
      id: 'j2', code: 'JOB-PM-EDU-0233', title: '教育产品经理（K12 数字化）', company: 'EduNova Group',
      location: '吉隆坡 · 现场办公', salary: 'RM 8,500 – 11,000 / 月', posted: '2026-01-20',
      desc: '负责 K12 数字化学习产品从 0 到 1 的规划与落地，需要兼具用户研究能力与数据敏感度，能独立推动跨部门项目。',
      req: {
        degree: '学士及以上', gpaMin: 0, years: 3,
        skills: ['产品运营', '用户研究', '项目管理', '课程设计', '数据分析', 'Figma', 'Axure'],
        bonus: ['A/B 测试', '双语沟通', '教育行业经验', '用户增长'],
        nice: ['SQL', 'Tableau', '公开演讲'],
        keywords: ['需求分析', '产品路线图', '用户增长', '0 到 1'],
      },
    },
    {
      id: 'j3', code: 'JOB-DE-INTL-0771', title: 'Data Engineer（国际化业务）', company: 'Grab Holdings',
      location: '新加坡 · 现场办公', salary: 'SGD 7,000 – 9,500 / 月', posted: '2026-01-28',
      desc: '构建支撑国际化业务的实时数据管道，需要扎实的工程能力（Spark / Kafka / Airflow）与云平台经验。',
      req: {
        degree: '学士及以上', gpaMin: 3.0, years: 5,
        skills: ['Python', 'SQL', 'Spark', 'Airflow', 'Kafka', 'AWS', '数据建模'],
        bonus: ['数据治理', 'Scala', '机器学习'],
        nice: ['Tableau'],
        keywords: ['实时管道', '数据仓库', 'SLA 保障'],
      },
    },
  ];

  const STORE_KEY = 'cv_vault_proto_v1';
  const SCHEMA = 3;   // 结构版本：变更时旧缓存自动作废，避免字段不兼容
  let S = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        // 结构完整且版本一致才复用，否则回落到种子数据
        if (d && d.profile && d.__schema === SCHEMA) return d;
      }
    } catch (e) { /* 数据损坏则重建 */ }
    const seed = SEED();
    seed.__schema = SCHEMA;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(seed)); } catch (e) { /* 无痕模式等场景忽略 */ }
    return seed;
  }
  function save() {
    S.__schema = SCHEMA;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  }

  /* ---------------- 匹配引擎 ---------------- */
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');

  // 分层技能库：
  //  declared = 用户在技能标签中主动声明的 + 证书/学历专业明确授予的
  //  evidenced = 工作/项目经历中实际用过的（附证明强度）
  //  岗位要求的技能，只有在 declared 或 evidenced 中出现才算命中
  function vaultSkillSet() {
    const set = new Set();
    S.profile.skills.forEach((s) => set.add(norm(s)));
    // 仅「证书 / 学历专业」授予的技能算硬性声明；工作与项目 tags 单独走证据层
    [...S.awards, ...S.edu, ...S.exams].forEach((r) => (r.tags || []).forEach((t) => set.add(norm(t))));
    return set;
  }
  function evidencedSkills() {
    const map = new Map();
    [...S.works, ...S.projects].forEach((r) => {
      (r.tags || []).forEach((t) => {
        const k = norm(t);
        if (!map.has(k)) map.set(k, { count: 0, latest: r.start || r.date || '' });
        const e = map.get(k);
        e.count++;
        if (String(r.start || r.date) > e.latest) e.latest = String(r.start || r.date);
      });
    });
    return map;
  }
  // 综合技能命中判定：声明即可算基础命中，但需标注证据强度
  function skillHit(skill) {
    const k = norm(skill);
    const declared = vaultSkillSet().has(k);
    const ev = evidencedSkills().get(k);
    return {
      hit: declared || !!ev,
      declared,
      evidence: ev ? ev.count : 0,
      // 证据等级：有工作/项目实证 > 证书或学历授予 > 仅技能标签自述
      level: ev ? 'verified' : declared ? 'declared' : 'none',
    };
  }

  function bestEvidence(skill) {
    const k = norm(skill);
    const pool = [];
    S.exams.forEach((e) => { if ((e.tags || []).some((t) => norm(t) === k)) pool.push({ type: '证书', t: e.name, d: e.date }); });
    S.works.forEach((w) => { if ((w.tags || []).some((t) => norm(t) === k)) pool.push({ type: '工作', t: w.role + ' @ ' + w.org, d: w.start }); });
    S.projects.forEach((p) => { if ((p.tags || []).some((t) => norm(t) === k)) pool.push({ type: '项目', t: p.role, d: p.start }); });
    S.edu.forEach((e) => { if ((e.tags || []).some((t) => norm(t) === k)) pool.push({ type: '教育', t: e.major, d: e.end }); });
    S.awards.forEach((a) => { if ((a.tags || []).some((t) => norm(t) === k)) pool.push({ type: '奖项', t: a.title, d: a.date }); });
    pool.sort((a, b) => String(b.d).localeCompare(String(a.d)));
    return pool[0] || null;
  }

  // 为材料清单项寻找履历中的佐证记录
  function findDocEvidence(docName) {
    const d = norm(docName);
    // 语言类材料只认证书记录
    if (d.includes('雅思') || d.includes('托福') || d.includes('语言') || d.includes('英语')) {
      const ex = S.exams.find((e) => /ielts|toefl|雅思|托福|english|英语/i.test(e.name + ' ' + e.org));
      return ex ? `${ex.name}（${ex.score}）` : null;
    }
    if (d.includes('证明') && d.includes('犯罪')) {
      const w = S.works.find((x) => /教师|teacher|教育/i.test(x.org + x.role));
      return w ? `在职证明（${w.org}）` : null;
    }
    if (d.includes('体检')) return null;
    if (d.includes('推荐信')) {
      const w = S.works.find((x) => x.current);
      return w ? `可由现任上级 ${w.org} 出具` : null;
    }
    if (d.includes('工作证明')) {
      const w = S.works.find((x) => x.current) || S.works[0];
      return w ? `在职证明（${w.org} · ${w.role}）` : null;
    }
    if (d.includes('报告')) {
      const pj = S.projects.find((x) => /匹配|引擎|数据/i.test(x.role + x.desc));
      return pj ? `项目报告（${pj.role}）` : null;
    }
    if (d.includes('身份')) {
      return `${S.profile.name} · ${S.profile.account}（实名档案已核验）`;
    }
    // 成绩单 / 学位 / 学历类：按学历层次匹配，且优先最高学历
    const eduSorted = [...S.edu].sort((a, b) => String(b.end).localeCompare(String(a.end)));
    for (const e of eduSorted) {
      const hay = norm(e.school + ' ' + e.degree + ' ' + e.major + ' ' + e.gpa);
      if (d.includes('成绩单') || d.includes('成绩')) {
        if (e.gpa) return `${e.school} · ${e.degree}成绩单（GPA ${e.gpa}）`;
      }
      if (d.includes('学位')) {
        if (e.degree && /学士|硕士|博士|degree|diploma/i.test(e.degree)) return `${e.school} · ${e.degree}学位证书`;
      }
      if (d.includes('学历')) {
        if (e.school) return `${e.school} · ${e.degree} · ${e.major}`;
      }
    }
    for (const a of S.awards) {
      if (d.includes('证书') && a.file) return `${a.title}（附件 ${a.file}）`;
    }
    return null;
  }

  function eduLevel(deg) {
    const m = { '博士': 5, '硕士': 4, '学士': 3, '本科': 3, '大专': 2, '高中': 1 };
    let best = 0;
    S.edu.forEach((e) => { best = Math.max(best, m[e.degree] || 0); });
    return best;
  }

  function workYears() {
    let total = 0;
    S.works.forEach((w) => {
      const s = new Date(w.start + '-01');
      const e = w.current ? new Date() : new Date((w.end || w.start) + '-01');
      const y = (e - s) / (365.25 * 24 * 3600 * 1000);
      total += Math.max(0, y);
    });
    return Math.round(total * 10) / 10;
  }

  function maxGPA() {
    let g = 0;
    S.edu.forEach((e) => { const m = String(e.gpa || '').match(/(\d+(\.\d+)?)\s*\/\s*(\d+(\.\d+)?)/); if (m) g = Math.max(g, parseFloat(m[1]) / parseFloat(m[3]) * 4); });
    return g;
  }

  function analyze(kind, target) {
    const req = target.req;
    const must = req.skills || [];
    const bonus = req.bonus || [];
    const nice = req.nice || [];

    const mustInfo = must.map((s) => ({ skill: s, ...skillHit(s) }));
    const matched = must.filter((s) => skillHit(s).hit);
    const missed = must.filter((s) => !skillHit(s).hit);
    const bonusHit = bonus.filter((s) => skillHit(s).hit);
    const niceHit = nice.filter((s) => skillHit(s).hit);

    // 技能分 60：命中基础上按证据强度加权（有经历实证的权重更高）
    // 加分分 15 / 硬性条件 25
    const wSum = must.length ? must.reduce((a, s) => a + (skillHit(s).hit ? (skillHit(s).level === 'verified' ? 1.0 : skillHit(s).level === 'declared' ? 0.7 : 0) : 0), 0) : 1;
    const skillScore = must.length ? (wSum / must.length) * 60 : 60;
    const bonusScore = bonus.length ? (bonusHit.length / bonus.length) * 15 : 12;
    const hard = [];
    const lv = eduLevel();
    const needLv = { '博士': 5, '硕士': 4, '学士': 3, '本科': 3, '学士及以上': 3, '大专': 2 }[req.degree] || 0;
    hard.push({ ok: lv >= needLv, label: '学历要求', detail: `要求 ${req.degree}，当前最高 ${['', '高中', '大专', '学士', '硕士', '博士'][lv] || '未填'}` });
    if (req.gpaMin) {
      const g = maxGPA();
      hard.push({ ok: g >= req.gpaMin || g === 0, label: 'GPA 要求', detail: `要求 ≥ ${req.gpaMin.toFixed(2)}，当前 ${g ? g.toFixed(2) : '未提供'}` });
    }
    if (req.years) {
      const y = workYears();
      hard.push({ ok: y >= req.years, label: '工作年限', detail: `要求 ≥ ${req.years} 年，累计 ${y} 年` });
    }
    if (req.lang) hard.push({ ok: true, label: '语言要求', detail: req.lang });
    const hardOk = hard.filter((h) => h.ok).length;
    const hardScore = hard.length ? (hardOk / hard.length) * 25 : 25;

    const score = clamp(Math.round(skillScore + bonusScore + hardScore));

    // 生成叙事
    const strengths = [];
    matched.slice(0, 5).forEach((s) => {
      const info = skillHit(s);
      const ev = bestEvidence(s);
      if (info.level === 'verified' && ev) strengths.push({ skill: s, text: `「${s}」已在${ev.type}「${ev.t}」中实际使用`, ev });
      else if (ev) strengths.push({ skill: s, text: `「${s}」有${ev.type}记录佐证（${ev.t}）`, ev });
      else strengths.push({ skill: s, text: `「${s}」已在个人技能标签中登记，建议补充案例说明` });
    });
    // 可迁移优势：加分项命中 + 软技能
    const transfer = bonusHit.slice(0, 3).map((s) => {
      const info = skillHit(s);
      const ev = info.level === 'verified' ? '已有工作/项目经历直接支撑' : '已在履历中声明，具备迁移空间';
      return { skill: s, text: `加分项「${s}」${ev}` };
    });
    const gaps = missed.map((s) => ({
      skill: s,
      text: `必备能力「${s}」在履历总库中没有可核验的证据`,
      hint: `建议补充：${s} 相关项目/证书/课程；若以邻近经验替代（如 A/B 测试 可用数据治理与用户研究佐证），可在面试中说明迁移逻辑`,
    }));
    const hardFails = hard.filter((h) => !h.ok).map((h) => ({ skill: h.label, text: h.detail, hint: '需补齐硬性条件后方可满足' }));

    return { score, matched, missed, bonusHit, niceHit, hard, strengths, transfer, gaps, hardFails, skillScore: Math.round(skillScore), bonusScore: Math.round(bonusScore), hardScore: Math.round(hardScore) };
  }

  /* ---------------- 视图路由 ---------------- */
  let currentTab = 'vault';
  const view = $('#view');

  function render() {
    $$('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === currentTab));
    if (currentTab === 'vault') view.innerHTML = viewVault();
    if (currentTab === 'exam') view.innerHTML = viewExam();
    if (currentTab === 'job') view.innerHTML = viewJob();
    if (currentTab === 'resume') view.innerHTML = viewResume();
    $('#whoStatus').textContent = S.profile.qrPublic ? '个人档案 · 已授权' : '个人档案 · 已关闭公开';
    bind();
  }

  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (!b) return;
    currentTab = b.dataset.tab;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------------- 视图 1：履历总库 ---------------- */
  let vaultTab = 'awards';

  function countOf(k) { return (S[k] || []).length; }

  function viewVault() {
    const p = S.profile;
    const stat = [
      { k: 'awards', label: '奖状荣誉', icon: 'medal', n: countOf('awards') },
      { k: 'edu', label: '入学/学历', icon: 'cap', n: countOf('edu') },
      { k: 'exams', label: '考试/成绩', icon: 'doc', n: countOf('exams') },
      { k: 'works', label: '工作经历', icon: 'brief', n: countOf('works') },
      { k: 'projects', label: '项目经验', icon: 'rocket', n: countOf('projects') },
    ];
    const verified = [...S.awards, ...S.edu, ...S.exams, ...S.works, ...S.projects].filter((r) => r.verified).length;
    const total = S.awards.length + S.edu.length + S.exams.length + S.works.length + S.projects.length;
    const completeness = Math.round(
      (total ? (verified / total) * 60 : 0) +
      (p.skills.length ? 15 : 0) + (p.summary ? 10 : 0) + (p.email ? 5 : 0) + (p.phone ? 5 : 0) + (S.exams.length ? 5 : 0)
    );

    return `
    <div class="grid" id="vaultGrid" style="--cols:1fr 320px;gap:16px">
      <div>
        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div class="row" style="gap:14px;flex:1;min-width:220px">
              <div class="avatar" style="width:52px;height:52px;font-size:17px">LL</div>
              <div style="min-width:0">
                <div class="row" style="gap:8px">
                  <h2 style="margin:0;font-size:17px;letter-spacing:-.3px">${esc(p.name)}</h2>
                  <span class="chip g">✓ 实名档案</span>
                </div>
                <div class="tiny" style="margin-top:2px">${esc(p.title)} · ${esc(p.city)}</div>
                <div class="row" style="gap:6px;margin-top:8px">
                  <span class="chip o">账号 ${esc(p.account)}</span>
                  <span class="chip o">📧 ${esc(p.email)}</span>
                </div>
              </div>
            </div>
            <button class="btn sm" data-act="editProfile">编辑档案</button>
          </div>
          <div style="margin-top:14px">
            <div class="row" style="justify-content:space-between;margin-bottom:5px">
              <span class="tiny" style="font-weight:600;color:var(--ink-2)">档案完整度 / Profile completeness</span>
              <b style="font-size:12px">${completeness}%</b>
            </div>
            <div class="meter ${completeness > 75 ? 'g' : completeness > 45 ? 'y' : 'r'}"><i style="width:${completeness}%"></i></div>
            <div class="tiny" style="margin-top:6px">${verified}/${total} 条记录已核验 · ${p.skills.length} 项技能标签 · ${workYears()} 年工作累计</div>
          </div>
          <p class="muted" style="font-size:12.5px;margin:12px 0 0;line-height:1.7">${esc(p.summary)}</p>
        </div>

        <div class="grid" id="statRow" style="--cols:repeat(5,1fr);gap:8px;margin-bottom:16px">
          ${stat.map((s) => `
            <div class="card pad" style="padding:11px 12px;cursor:pointer" data-act="gotoVaultTab" data-k="${s.k}">
              <div style="color:var(--ink-2);line-height:0">${icon(s.icon, 17)}</div>
              <div style="font-size:19px;font-weight:700;letter-spacing:-.5px;line-height:1.3">${s.n}</div>
              <div class="tiny" style="font-size:10.5px">${s.label}</div>
            </div>`).join('')}
        </div>

        <div class="row" style="justify-content:space-between;margin-bottom:12px">
          <div class="pill-tabs" id="vaultTabs">
            ${[['awards', '奖状荣誉'], ['edu', '入学 / 学历'], ['exams', '考试 / 成绩单'], ['works', '工作经历'], ['projects', '项目经验'], ['apps', '报名记录']]
        .map(([k, l]) => `<button data-k="${k}" class="${vaultTab === k ? 'on' : ''}">${l}${k === 'apps' && S.applications.length ? ' · ' + S.applications.length : ''}</button>`).join('')}
          </div>
          <button class="btn primary sm" data-act="add" data-k="${vaultTab}">+ 新增记录</button>
        </div>

        <div id="vaultList">${renderVaultList()}</div>
      </div>

      <div>
        ${qrCard()}
        ${skillCard()}
        ${authCard()}
      </div>
    </div>
`;
  }

  function qrCard() {
    const p = S.profile;
    return `
    <div class="card pad" style="margin-bottom:14px">
      <div class="row" style="justify-content:space-between;margin-bottom:12px">
        <h3>个人凭证码 / QR</h3>
        <span class="chip ${p.qrPublic ? 'g' : ''}">${p.qrPublic ? '公开可扫' : '已关闭'}</span>
      </div>
      <div style="display:grid;place-items:center;padding:10px 0 12px">
        <div style="position:relative;${p.qrPublic ? '' : 'filter:grayscale(1);opacity:.35'}">
          ${qrSvg(p.account, 150)}
          ${p.qrPublic ? '' : '<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:11px;font-weight:700;color:#0f172a">已停用</div>'}
        </div>
        <div class="tiny" style="margin-top:9px;font-family:var(--mono)">${esc(p.account)}</div>
      </div>
      <div class="row" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line-2)">
        <div><div style="font-size:12.5px;font-weight:600">允许机构扫码调取</div><div class="tiny">学校 / 考场 / 招聘方可发起请求</div></div>
        <label class="switch"><input type="checkbox" id="qrToggle" ${p.qrPublic ? 'checked' : ''}/><i></i></label>
      </div>
      <div class="row" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line-2)">
        <div><div style="font-size:12.5px;font-weight:600">授权有效期</div><div class="tiny">到期自动失效</div></div>
        <select id="expireSel" style="width:96px;padding:5px 8px;font-size:12px">
          ${[7, 30, 90].map((d) => `<option value="${d}" ${p.autoExpire === d ? 'selected' : ''}>${d} 天</option>`).join('')}
        </select>
      </div>
      <button class="btn block sm" style="margin-top:8px" data-act="copyLink">复制凭证链接</button>
    </div>`;
  }

  function skillCard() {
    return `
    <div class="card pad" style="margin-bottom:14px">
      <div class="row" style="justify-content:space-between;margin-bottom:10px">
        <h3>技能标签 <span class="tiny" style="font-weight:400">Skills</span></h3>
        <button class="btn ghost sm" data-act="addSkill">+ 添加</button>
      </div>
      <div class="row" style="gap:6px">
        ${S.profile.skills.map((s, i) => `<span class="tag" style="font-size:11px;padding:3px 8px">${esc(s)}<button data-act="delSkill" data-i="${i}" style="border:0;background:none;color:#aab3c2;cursor:pointer;padding:0 0 0 5px;font-size:11px">×</button></span>`).join('') || '<span class="tiny">暂无技能标签</span>'}
      </div>
    </div>`;
  }

  function authCard() {
    return `
    <div class="card pad">
      <div class="row" style="justify-content:space-between;margin-bottom:10px">
        <h3>授权与调取记录</h3>
        <span class="tiny">Audit log</span>
      </div>
      ${S.authLogs.length ? S.authLogs.slice(0, 4).map((l) => `
        <div style="padding:8px 0;border-bottom:1px solid var(--line-2)">
          <div style="font-size:12px;font-weight:600">${esc(l.who)}</div>
          <div class="tiny">${esc(l.what)} · ${esc(l.mode)}</div>
          <div class="tiny" style="font-family:var(--mono);font-size:10px">${esc(l.at)}</div>
        </div>`).join('') : '<div class="tiny">暂无记录</div>'}
      <div class="tiny" style="margin-top:9px;line-height:1.6">遵循最小必要原则：仅开放已授权字段，全程留痕。</div>
    </div>`;
  }

  function renderVaultList() {
    if (vaultTab === 'apps') return renderApps();
    const arr = S[vaultTab] || [];
    if (!arr.length) return `<div class="empty">暂无记录，点击右上角「+ 新增记录」开始录入</div>`;
    const fns = { awards: rowAward, edu: rowEdu, exams: rowExam, works: rowWork, projects: rowWork };
    return arr.map((r) => fns[vaultTab](r)).join('');
  }

  function visBadge(r) {
    return `<span class="chip o" style="font-size:10px">${r.vis ? '对外可见' : '仅自己可见'}</span>`;
  }
  function verBadge(r) {
    return r.verified ? `<span class="chip g" style="font-size:10px">✓ 已核验</span>` : `<span class="chip y" style="font-size:10px">待核验</span>`;
  }
  function rowActions(k, r) {
    return `<div class="row" style="gap:4px;margin-left:auto">
      <button class="btn ghost sm" data-act="toggleVis" data-k="${k}" data-id="${r.id}">${r.vis ? '隐藏' : '公开'}</button>
      <button class="btn ghost sm" data-act="del" data-k="${k}" data-id="${r.id}">删除</button>
    </div>`;
  }

  function rowAward(r) {
    return `<div class="item">
      <div class="item-t">
        <div style="width:34px;height:34px;border-radius:9px;background:var(--warn-soft);display:grid;place-items:center;flex:0 0 auto">${icon('medal', 17, 'var(--warn)')}</div>
        <div style="flex:1;min-width:0">
          <h4>${esc(r.title)}</h4>
          <div class="item-sub">${esc(r.org)} · ${fmtDate(r.date)} · ${esc(r.level)}</div>
          <div class="row" style="gap:5px;margin-top:7px">
            ${(r.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
            ${verBadge(r)} ${visBadge(r)}
            ${r.file ? `<span class="chip o" style="font-size:10px">${icon('clip', 11, 'var(--ink-3)')} ${esc(r.file)}</span>` : ''}
          </div>
        </div>
        ${rowActions('awards', r)}
      </div>
    </div>`;
  }

  function rowEdu(r) {
    return `<div class="item">
      <div class="item-t">
        <div style="width:34px;height:34px;border-radius:9px;background:var(--brand-soft);display:grid;place-items:center;flex:0 0 auto">${icon('cap', 17, 'var(--brand)')}</div>
        <div style="flex:1;min-width:0">
          <h4>${esc(r.school)}</h4>
          <div class="item-sub">${esc(r.degree)} · ${esc(r.major)} · ${fmtDate(r.start)} – ${fmtDate(r.end)}</div>
          <div class="row" style="gap:5px;margin-top:7px">
            <span class="chip o" style="font-size:10px">GPA ${esc(r.gpa || '—')}</span>
            ${r.honors ? `<span class="chip o" style="font-size:10px">${esc(r.honors)}</span>` : ''}
            ${(r.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
            ${verBadge(r)} ${visBadge(r)}
          </div>
        </div>
        ${rowActions('edu', r)}
      </div>
    </div>`;
  }

  function rowExam(r) {
    return `<div class="item">
      <div class="item-t">
        <div style="width:34px;height:34px;border-radius:9px;background:var(--violet-soft);display:grid;place-items:center;flex:0 0 auto">${icon('doc', 17, 'var(--violet)')}</div>
        <div style="flex:1;min-width:0">
          <h4>${esc(r.name)}</h4>
          <div class="item-sub">${esc(r.org)} · ${fmtDate(r.date)}</div>
          <div class="row" style="gap:5px;margin-top:7px">
            <span class="chip b" style="font-size:10px">成绩 ${esc(r.score)}${r.full ? ' / ' + esc(r.full) : ''}</span>
            ${r.breakdown ? `<span class="tiny">${esc(r.breakdown)}</span>` : ''}
          </div>
          <div class="row" style="gap:5px;margin-top:6px">
            ${(r.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
            ${verBadge(r)} ${visBadge(r)}
            ${r.file ? `<span class="chip o" style="font-size:10px">${icon('clip', 11, 'var(--ink-3)')} ${esc(r.file)}</span>` : ''}
          </div>
        </div>
        ${rowActions('exams', r)}
      </div>
    </div>`;
  }

  function rowWork(r) {
    const k = vaultTab;
    return `<div class="item">
      <div class="item-t">
        <div style="width:34px;height:34px;border-radius:9px;background:${k === 'works' ? 'var(--ok-soft)' : 'var(--brand-soft)'};display:grid;place-items:center;flex:0 0 auto">${icon(k === 'works' ? 'brief' : 'rocket', 17, k === 'works' ? 'var(--ok)' : 'var(--brand)')}</div>
        <div style="flex:1;min-width:0">
          <h4>${esc(r.role)}</h4>
          <div class="item-sub">${esc(r.org)} · ${fmtDate(r.start)} – ${r.current ? '至今' : fmtDate(r.end)}</div>
          <p class="muted" style="font-size:12px;margin:6px 0 0;line-height:1.65">${esc(r.desc)}</p>
          <div class="row" style="gap:5px;margin-top:7px">
            ${(r.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
            ${verBadge(r)} ${visBadge(r)}
          </div>
        </div>
        ${rowActions(k, r)}
      </div>
    </div>`;
  }

  function renderApps() {
    if (!S.applications.length) return `<div class="empty">还没有报名记录。前往「扫码查考与报名」完成一次一键报名，记录会自动回写到总库。</div>`;
    return S.applications.map((a) => `
      <div class="item">
        <div class="item-t">
          <div style="width:34px;height:34px;border-radius:9px;background:var(--ok-soft);display:grid;place-items:center;flex:0 0 auto">${icon('check', 16, 'var(--ok)')}</div>
          <div style="flex:1;min-width:0">
            <h4>${esc(a.examName)}</h4>
            <div class="item-sub">${esc(a.org)} · 报名于 ${fmtDate(a.at)} · 单号 ${esc(a.no)}</div>
            <div class="row" style="gap:5px;margin-top:7px">
              <span class="chip g" style="font-size:10px">已提交</span>
              <span class="chip o" style="font-size:10px">考试 ${esc(a.examAt)}</span>
              <span class="chip o" style="font-size:10px">${esc(a.venue)}</span>
              <span class="chip v" style="font-size:10px">契合度 ${a.score}%</span>
            </div>
            <div class="tiny" style="margin-top:6px">随报名提交资料：${a.docs.map(esc).join('、')}</div>
          </div>
        </div>
      </div>`).join('');
  }

  /* ---------------- 视图 2：扫码查考 ---------------- */
  function viewExam() {
    const ex = EXAMS.find((e) => e.id === S.selectedExam) || EXAMS[0];
    const res = analyze('exam', ex);
    const applied = S.applications.find((a) => a.examId === ex.id);
    const eligible = res.hardFails.length === 0;

    return `
    <div class="split" style="--side:340px">
      <div>
        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="justify-content:space-between;margin-bottom:10px">
            <h3>扫描考场二维码</h3><span class="tiny">Exam QR</span>
          </div>
          <div class="scan-wrap" id="scanWrap">
            ${qrSvg(ex.code, 140)}
            <div class="laser"></div>
            <div class="scan-hint" id="scanHint">将二维码置于取景框内…</div>
          </div>
          <button class="btn primary block" style="margin-top:12px" data-act="doScan" data-kind="exam">模拟扫码识别</button>
          <div class="tiny" style="text-align:center;margin-top:8px">或直接选择一场示例考试</div>
          <div style="margin-top:8px">
            ${EXAMS.map((e) => `
              <button class="btn block" style="justify-content:flex-start;margin-bottom:6px;text-align:left;${e.id === ex.id ? 'border-color:var(--brand);background:var(--brand-soft);color:var(--brand-ink)' : ''}" data-act="pickExam" data-id="${e.id}">
                <span style="font-size:11px;font-family:var(--mono);color:var(--ink-3)">${esc(e.code)}</span>
                <span style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(e.name)}</span>
              </button>`).join('')}
          </div>
        </div>
      </div>

      <div>
        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="justify-content:space-between;align-items:flex-start;margin-bottom:6px">
            <div>
              <div class="row" style="gap:7px;margin-bottom:5px">
                <span class="chip v">${esc(ex.tag)}</span>
                <span class="chip o" style="font-family:var(--mono);font-size:10px">${esc(ex.code)}</span>
                ${applied ? '<span class="chip g">✓ 已报名</span>' : ''}
              </div>
              <h2 style="margin:0;font-size:18px;letter-spacing:-.3px">${esc(ex.name)}</h2>
              <div class="tiny" style="margin-top:3px">主办方：${esc(ex.org)}</div>
            </div>
          </div>
          <div class="grid" style="--cols:repeat(4,1fr);gap:8px;margin-top:14px" class="g4">
            ${[['考试时间', ex.examAt], ['报名截止', ex.deadline], ['考试地点', ex.venue], ['报名费', ex.fee]]
        .map(([l, v]) => `<div style="background:var(--surface-2);border:1px solid var(--line-2);border-radius:10px;padding:9px 11px"><div class="tiny" style="font-size:10.5px">${l}</div><div style="font-size:12px;font-weight:600;margin-top:2px">${esc(v)}</div></div>`).join('')}
          </div>
          <p class="muted" style="font-size:12.5px;margin:13px 0 0;line-height:1.7">${esc(ex.desc)}</p>
        </div>

        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="justify-content:space-between;margin-bottom:12px">
            <h3>条件比对 / Eligibility check</h3>
            <div class="row" style="gap:8px">
              <span class="chip ${eligible ? 'g' : 'r'}">${eligible ? '✓ 符合报名条件' : '✕ 存在硬性缺项'}</span>
              <b style="font-size:15px;color:${res.score >= 75 ? 'var(--ok)' : res.score >= 55 ? 'var(--warn)' : 'var(--bad)'}">${res.score}%</b>
            </div>
          </div>
          <div class="meter ${res.score >= 75 ? 'g' : res.score >= 55 ? 'y' : 'r'}" style="margin-bottom:14px"><i style="width:${res.score}%"></i></div>

          <div style="font-size:11px;font-weight:700;color:var(--ink-3);letter-spacing:.4px;margin-bottom:7px">硬性条件 HARD REQUIREMENTS</div>
          ${res.hard.map((h) => `
            <div class="row" style="gap:9px;padding:7px 0;border-bottom:1px solid var(--line-2)">
              <span style="width:18px;height:18px;border-radius:99px;display:grid;place-items:center;font-size:10px;background:${h.ok ? 'var(--ok-soft)' : 'var(--bad-soft)'};color:${h.ok ? 'var(--ok)' : 'var(--bad)'};flex:0 0 auto">${h.ok ? '✓' : '✕'}</span>
              <b style="font-size:12px;min-width:64px">${h.label}</b>
              <span class="tiny" style="flex:1">${esc(h.detail)}</span>
            </div>`).join('')}

          <div style="font-size:11px;font-weight:700;color:var(--ink-3);letter-spacing:.4px;margin:14px 0 7px">能力要求 SKILLS</div>
          <div class="row" style="gap:6px">
            ${ex.req.skills.map((s) => `<span class="tag ${res.matched.includes(s) ? 'hit' : 'miss'}" style="font-size:11px;padding:3px 9px">${res.matched.includes(s) ? '✓' : '✕'} ${esc(s)}</span>`).join('')}
          </div>
          <div class="tiny" style="margin:9px 0 5px">加分项：</div>
          <div class="row" style="gap:6px">
            ${ex.req.bonus.map((s) => `<span class="tag ${res.bonusHit.includes(s) ? 'hit' : ''}" style="font-size:11px">${res.bonusHit.includes(s) ? '✓' : '+'} ${esc(s)}</span>`).join('')}
          </div>
        </div>

        <div class="card pad">
          <div class="row" style="justify-content:space-between;margin-bottom:10px">
            <h3>材料清单 & 一键报名</h3>
            <span class="tiny">${applied ? '已完成' : '需确认后提交'}</span>
          </div>
          <div class="grid" style="--cols:1fr 1fr;gap:6px;margin-bottom:14px">
            ${ex.req.docs.map((d) => {
          const have = !!bestEvidence(d.replace(/成绩单|证书|证明|报告/g, '')) || ['身份证明', '学位证书', '学历证明', '本科成绩单'].includes(d);
          return `<div class="row" style="gap:7px;font-size:12px"><span style="color:${have ? 'var(--ok)' : 'var(--warn)'}">${have ? '✓' : '!'}</span>${esc(d)}<span class="tiny" style="margin-left:auto">${have ? '库内已有' : '需上传'}</span></div>`;
        }).join('')}
          </div>
          <div class="row" style="gap:10px;align-items:flex-start;background:var(--brand-soft);border-radius:10px;padding:11px 13px;margin-bottom:12px">
            <span style="color:var(--brand)">${icon('lock', 16)}</span>
            <div class="tiny" style="color:var(--brand-ink);line-height:1.6">点击报名后，系统将从履历总库中调取上列资料并生成报名包，仅向主办方开放本场考试所需字段，授权有效期 ${S.profile.autoExpire} 天。</div>
          </div>
          <div class="row" style="gap:8px">
            <button class="btn primary" data-act="applyExam" ${applied ? 'disabled' : ''}>${applied ? '✓ 已报名' : '一键报名'}</button>
            <button class="btn" data-act="genExamPack" data-id="${ex.id}">生成报考材料包</button>
            ${applied ? `<button class="btn ghost sm" data-act="cancelApply" data-id="${applied.id}">撤销报名</button>` : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------------- 视图 3：岗位契合度 ---------------- */
  function viewJob() {
    const job = JOBS.find((j) => j.id === S.selectedJob) || JOBS[0];
    const res = analyze('job', job);
    const grade = res.score >= 80 ? ['高度契合', 'g'] : res.score >= 65 ? ['较为契合', 'b'] : res.score >= 45 ? ['部分契合', 'y'] : ['暂不契合', 'r'];

    return `
    <div class="split" style="--side:340px">
      <div>
        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="justify-content:space-between;margin-bottom:10px">
            <h3>扫描岗位二维码</h3><span class="tiny">Job QR</span>
          </div>
          <div class="scan-wrap">
            ${qrSvg(job.code, 140)}
            <div class="laser"></div>
            <div class="scan-hint">对准招聘海报 / 宣讲会二维码</div>
          </div>
          <button class="btn primary block" style="margin-top:12px" data-act="doScan" data-kind="job">模拟扫码识别</button>
          <div class="tiny" style="text-align:center;margin:10px 0 6px">或粘贴职位描述 JD</div>
          <textarea id="jdInput" rows="5" placeholder="把招聘平台的岗位描述整段粘贴到这里，系统会解析必备技能、加分项与经验年限…">${esc(job.desc)}</textarea>
          <button class="btn block" style="margin-top:8px" data-act="parseJD">解析 JD 并评估</button>
        </div>
        <div class="card pad">
          <h3 style="margin-bottom:9px">示例岗位</h3>
          ${JOBS.map((j) => `
            <button class="btn block" style="justify-content:flex-start;text-align:left;margin-bottom:6px;${j.id === job.id ? 'border-color:var(--brand);background:var(--brand-soft);color:var(--brand-ink)' : ''}" data-act="pickJob" data-id="${j.id}">
              <span style="flex:1;overflow:hidden;text-overflow:ellipsis">${esc(j.title)}</span>
              <span class="tiny" style="font-size:10px">${esc(j.company.split(' ')[0])}</span>
            </button>`).join('')}
        </div>
      </div>

      <div>
        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="justify-content:space-between;align-items:flex-start">
            <div style="min-width:0">
              <div class="row" style="gap:7px;margin-bottom:5px">
                <span class="chip b">在招岗位</span>
                <span class="chip o" style="font-family:var(--mono);font-size:10px">${esc(job.code)}</span>
              </div>
              <h2 style="margin:0;font-size:18px;letter-spacing:-.3px">${esc(job.title)}</h2>
              <div class="tiny" style="margin-top:3px">${esc(job.company)} · ${esc(job.location)}</div>
              <div class="row" style="gap:6px;margin-top:8px">
                <span class="chip o">${esc(job.salary)}</span>
                <span class="chip o">发布于 ${esc(job.posted)}</span>
                <span class="chip o">要求 ${job.req.years} 年经验</span>
              </div>
            </div>
            <div style="text-align:center;flex:0 0 auto;padding-left:12px">
              <div style="font-size:38px;font-weight:750;letter-spacing:-2px;line-height:1;color:${res.score >= 80 ? 'var(--ok)' : res.score >= 65 ? 'var(--brand)' : res.score >= 45 ? 'var(--warn)' : 'var(--bad)'}">${res.score}<span style="font-size:15px;font-weight:600">%</span></div>
              <span class="chip ${grade[1]}" style="margin-top:6px">${grade[0]}</span>
            </div>
          </div>
          <div style="margin-top:14px">
            <div class="meter ${res.score >= 80 ? 'g' : res.score >= 45 ? 'y' : 'r'}"><i style="width:${res.score}%"></i></div>
            <div class="row" style="gap:14px;margin-top:8px">
              <span class="tiny">技能匹配 <b style="color:var(--ink)">${res.matched.length}/${job.req.skills.length}</b></span>
              <span class="tiny">加分项 <b style="color:var(--ink)">${res.bonusHit.length}/${job.req.bonus.length}</b></span>
              <span class="tiny">硬性条件 <b style="color:var(--ink)">${res.hard.filter((h) => h.ok).length}/${res.hard.length}</b></span>
            </div>
          </div>
        </div>

        <div class="grid" id="fitGrid" style="--cols:1fr 1fr;gap:14px;margin-bottom:14px">
          <div class="card pad">
            <div class="row" style="gap:7px;margin-bottom:10px"><span style="color:var(--ok)">${icon('dot', 9)}</span><h3>吻合项 / Strengths</h3></div>
            ${res.strengths.length ? res.strengths.map((s) => `
              <div style="padding:7px 0;border-bottom:1px solid var(--line-2)">
                <div class="row" style="gap:6px"><span class="tag hit">${esc(s.skill)}</span></div>
                <div class="tiny" style="margin-top:3px;line-height:1.55">${esc(s.text)}</div>
              </div>`).join('') : '<div class="tiny">暂未发现直接吻合项</div>'}
          </div>
          <div class="card pad">
            <div class="row" style="gap:7px;margin-bottom:10px"><span style="color:var(--warn)">${icon('dot', 9)}</span><h3>可迁移优势 / Transferable</h3></div>
            ${res.transfer.length ? res.transfer.map((s) => `
              <div style="padding:7px 0;border-bottom:1px solid var(--line-2)">
                <div class="row" style="gap:6px"><span class="tag">${esc(s.skill)}</span></div>
                <div class="tiny" style="margin-top:3px;line-height:1.55">${esc(s.text)}</div>
              </div>`).join('') : '<div class="tiny">暂无加分项命中，可在简历中用成果替代说明</div>'}
          </div>
        </div>

        <div class="card pad" style="margin-bottom:14px">
          <div class="row" style="gap:7px;margin-bottom:10px"><span style="color:var(--bad)">${icon('dot', 9)}</span><h3>差距项 / Skill gaps</h3><span class="tiny" style="margin-left:auto">${res.gaps.length + res.hardFails.length} 项待补齐</span></div>
          ${(res.gaps.concat(res.hardFails)).length ? (res.gaps.concat(res.hardFails)).map((g, gi) => `
            <div style="padding:9px 11px;background:var(--bad-soft);border-radius:9px;margin-bottom:7px">
              <div class="row" style="gap:6px"><span class="tag miss">${esc(g.skill)}</span>
                <button class="btn ghost sm" style="margin-left:auto;font-size:10.5px;padding:3px 8px" data-act="addTodo" data-skill="${esc(g.skill)}" data-hint="${esc(g.hint)}">+ 加入待办</button>
              </div>
              <div class="tiny" style="margin-top:4px;line-height:1.6;color:#8a3a30">${esc(g.text)}</div>
              <div class="tiny" style="margin-top:2px;color:var(--ink-2)">${icon('bulb', 12, 'var(--warn)')} ${esc(g.hint)}</div>
            </div>`).join('') : '<div class="tiny">未发现明显差距，可放心投递 ✓</div>'}
          <div id="todoBox" style="margin-top:4px">${renderTodos()}</div>
        </div>

        <div class="card pad" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <div style="flex:1;min-width:200px">
            <h3>下一步</h3>
            <div class="tiny" style="margin-top:2px">已为你预选 ${Math.min(5, res.matched.length + 1)} 项最相关凭证，可直接生成定向简历。</div>
          </div>
          <button class="btn primary" data-act="gotoResume">生成岗位定向简历 →</button>
        </div>
      </div>
    </div>
`;
  }

  function renderTodos() {
    if (!S.todos.length) return '';
    return `<div style="border-top:1px solid var(--line-2);padding-top:10px;margin-top:6px">
      <div class="row" style="justify-content:space-between;margin-bottom:7px">
        <b style="font-size:12px">补齐待办 / To-do</b>
        <span class="tiny">${S.todos.length} 项</span>
      </div>
      ${S.todos.map((t) => `
        <div class="row" style="gap:8px;padding:6px 0;border-bottom:1px solid var(--line-2)">
          <span style="width:15px;height:15px;border-radius:4px;border:1.5px solid var(--line);flex:0 0 auto"></span>
          <div style="flex:1;min-width:0">
            <div style="font-size:12px;font-weight:600">${esc(t.skill)}</div>
            <div class="tiny" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.hint)}</div>
          </div>
          <button class="btn ghost sm" data-act="delTodo" data-id="${t.id}">×</button>
        </div>`).join('')}
    </div>`;
  }

  /* ---------------- 视图 4：定向简历 ---------------- */
  let resumeState = null;

  // 相关度打分：必备技能命中权重最高，岗位关键词与描述文本匹配次之，时长/层级作平手判定
  function relevance(r, job) {
    const want = job.req.skills.concat(job.req.bonus || [], job.req.nice || []);
    const wn = want.map(norm);
    const tags = (r.tags || []).map(norm);
    let sc = 0;
    wn.forEach((w, i) => {
      const isMust = i < job.req.skills.length;
      const hit = tags.includes(w);
      if (hit) sc += isMust ? 10 : 4;
      else {
        // 描述文本中出现该技能词（弱信号）
        const txt = norm((r.desc || '') + ' ' + (r.title || '') + ' ' + (r.role || '') + ' ' + (r.major || '') + ' ' + (r.name || ''));
        if (txt.includes(w)) sc += isMust ? 3 : 1;
      }
    });
    // 岗位关键词（描述中出现的核心业务词）
    (job.req.keywords || []).forEach((k) => {
      const txt = norm((r.desc || '') + ' ' + (r.org || '') + ' ' + (r.role || ''));
      if (txt.includes(norm(k))) sc += 3;
    });
    return sc;
  }

  function pickRelevant(job, res) {
    const rank = (arr) => arr.map((r) => ({ ...r, _s: relevance(r, job) }))
      .sort((a, b) => b._s - a._s || String(b.start || b.date || '').localeCompare(String(a.start || a.date || '')));
    const works = rank([...S.works]);
    const projects = rank([...S.projects]);
    const exams = rank([...S.exams]);
    const awards = rank([...S.awards]);
    const edu = [...S.edu].sort((a, b) => String(b.end).localeCompare(String(a.end)));
    return { works, projects, exams, awards, edu };
  }

  function viewResume() {
    const job = JOBS.find((j) => j.id === S.selectedJob) || JOBS[0];
    const res = analyze('job', job);
    if (!resumeState || resumeState.jobId !== job.id) {
      const r = pickRelevant(job, res);
      resumeState = {
        jobId: job.id,
        head: { name: S.profile.name, title: job.title, email: S.profile.email, phone: S.profile.phone, city: S.profile.city },
        summary: buildSummary(job, res),
        works: r.works.filter((w) => w._s > 0).slice(0, 3).map((w) => ({ id: w.id, on: true })),
        projects: r.projects.filter((w) => w._s > 0).slice(0, 2).map((w) => ({ id: w.id, on: true })),
        exams: r.exams.filter((e) => e._s > 0).slice(0, 3).map((w) => ({ id: w.id, on: true })),
        awards: r.awards.filter((a) => a._s > 0).slice(0, 2).map((w) => ({ id: w.id, on: true })),
        edu: r.edu.slice(0, 2).map((w) => ({ id: w.id, on: true })),
        skills: job.req.skills.filter((s) => res.matched.includes(s)).concat(job.req.bonus.filter((s) => res.bonusHit.includes(s))).slice(0, 8),
        generatedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      };
    }
    return `
    <div class="split" style="--side:330px">
      <div>
        <div class="card pad" style="margin-bottom:14px">
          <h3 style="margin-bottom:10px">目标岗位</h3>
          <select id="jobSel">
            ${JOBS.map((j) => `<option value="${j.id}" ${j.id === job.id ? 'selected' : ''}>${esc(j.title)} — ${esc(j.company)}</option>`).join('')}
          </select>
          <div class="row" style="gap:8px;margin-top:10px">
            <span class="chip ${res.score >= 75 ? 'g' : 'y'}">契合度 ${res.score}%</span>
            <span class="tiny">自动选中 ${resumeState.works.length + resumeState.projects.length + resumeState.exams.length + resumeState.awards.length + resumeState.edu.length} 项素材</span>
          </div>
          <button class="btn primary block" style="margin-top:11px" data-act="regen">↻ 重新智能筛选</button>
        </div>

        <div class="card pad" style="margin-bottom:14px">
          <h3 style="margin-bottom:9px">素材勾选 / 可替换项</h3>
          ${matGroup('工作经历', 'works', resumeState.works, S.works, (w) => w.role + ' · ' + w.org)}
          ${matGroup('项目经验', 'projects', resumeState.projects, S.projects, (w) => w.role)}
          ${matGroup('证书 / 考试', 'exams', resumeState.exams, S.exams, (w) => w.name)}
          ${matGroup('荣誉奖项', 'awards', resumeState.awards, S.awards, (w) => w.title)}
          ${matGroup('教育背景', 'edu', resumeState.edu, S.edu, (w) => w.school + ' · ' + w.degree)}
        </div>

        <div class="card pad">
          <h3 style="margin-bottom:9px">导出</h3>
          <div class="row" style="gap:7px">
            <button class="btn sm" data-act="copyResume">复制文本</button>
            <button class="btn sm" data-act="printResume">打印 / PDF</button>
            <button class="btn sm" data-act="downloadResume">下载 .md</button>
          </div>
          <div class="tiny" style="margin-top:9px;line-height:1.6">导出内容仅含已勾选素材；未授权字段不会出现。</div>
        </div>
      </div>

      <div>
        <div class="card" style="padding:0;overflow:hidden">
          <div class="row" style="padding:11px 18px;border-bottom:1px solid var(--line);background:var(--surface-2);gap:9px">
            <span class="chip b">预览 Preview</span>
            <span class="tiny">A4 · 单页 · 可点击正文直接编辑</span>
            <span class="tiny" style="margin-left:auto">生成于 ${esc(resumeState.generatedAt)}</span>
          </div>
          <div id="resumePaper" style="padding:32px 38px;font-size:12.5px;line-height:1.72;color:#1a2029" contenteditable="false">
            ${resumeHTML(job)}
          </div>
        </div>
      </div>
    </div>
    <style>
      @media(max-width:900px){#resumePaper{padding:20px!important}}
      #resumePaper [contenteditable="true"]{outline:none;border-radius:3px}
      #resumePaper [contenteditable="true"]:focus{background:#f5f8ff;box-shadow:0 0 0 2px rgba(43,92,255,.18)}
      #resumePaper h1{font-size:22px;letter-spacing:-.5px;margin:0}
    </style>`;
  }

  function matGroup(label, key, sel, pool, fmt) {
    const selIds = sel.filter((x) => x.on).map((x) => x.id);
    return `<div style="margin-bottom:9px">
      <div class="tiny" style="font-weight:700;color:var(--ink-3);font-size:10px;letter-spacing:.4px;margin-bottom:4px">${label}</div>
      ${pool.map((p) => {
      const on = selIds.includes(p.id);
      return `<label class="row" style="gap:7px;font-size:11.5px;padding:3px 0;cursor:pointer;color:${on ? 'var(--ink)' : 'var(--ink-3)'}">
          <input type="checkbox" data-act="matToggle" data-key="${key}" data-id="${p.id}" ${on ? 'checked' : ''} style="width:13px;height:13px;accent-color:var(--brand)"/>
          <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(fmt(p))}</span>
        </label>`;
    }).join('')}
    </div>`;
  }

  function buildSummary(job, res) {
    const yrs = workYears();
    const top = res.matched.slice(0, 3).join('、');
    return `${yrs} 年数据与教育科技领域经验，核心能力覆盖 ${top || '数据分析与业务协作'}。曾主导招生漏斗与智能匹配项目，实现转化率提升 18%、匹配准确率 87%，与「${job.title}」岗位要求高度对应。`;
  }

  function resumeHTML(job) {
    const st = resumeState;
    const edu = S.edu.filter((e) => st.edu.find((x) => x.id === e.id && x.on));
    const works = S.works.filter((w) => st.works.find((x) => x.id === w.id && x.on));
    const prjs = S.projects.filter((w) => st.projects.find((x) => x.id === w.id && x.on));
    const exs = S.exams.filter((w) => st.exams.find((x) => x.id === w.id && x.on));
    const aws = S.awards.filter((w) => st.awards.find((x) => x.id === w.id && x.on));
    const sec = (t) => `<div style="display:flex;align-items:center;gap:10px;margin:20px 0 9px"><div style="font-size:11px;font-weight:800;letter-spacing:1.4px;color:#2b5cff">${t}</div><div style="flex:1;height:1px;background:#e6e9ef"></div></div>`;

    return `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:14px;border-bottom:2px solid #1a2029">
        <div>
          <h1><span contenteditable="true" data-f="name">${esc(st.head.name)}</span></h1>
          <div style="font-size:13px;color:#2b5cff;font-weight:650;margin-top:3px"><span contenteditable="true" data-f="title">${esc(st.head.title)}</span></div>
        </div>
        <div style="text-align:right;font-size:11.5px;color:#475569;line-height:1.85">
          <div contenteditable="true" data-f="email">${esc(st.head.email)}</div>
          <div contenteditable="true" data-f="phone">${esc(st.head.phone)}</div>
          <div contenteditable="true" data-f="city">${esc(st.head.city)}</div>
        </div>
      </div>

      ${sec('个人概述 · PROFILE')}
      <p style="margin:0;font-size:12.5px;line-height:1.75;color:#334155"><span contenteditable="true" data-f="summary">${esc(st.summary)}</span></p>

      ${sec('核心技能 · CORE SKILLS')}
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${st.skills.map((s) => `<span style="background:#eef3ff;color:#1a3fb8;border-radius:5px;padding:2px 9px;font-size:11px;font-weight:600">${esc(s)}</span>`).join('')}
      </div>

      ${works.length ? sec('工作经历 · EXPERIENCE') + works.map((w) => `
        <div style="margin-bottom:11px">
          <div style="display:flex;justify-content:space-between;gap:10px">
            <b style="font-size:12.5px">${esc(w.role)} <span style="font-weight:500;color:#475569">· ${esc(w.org)}</span></b>
            <span style="font-size:11px;color:#8794a1;white-space:nowrap">${fmtDate(w.start)} – ${w.current ? '至今' : fmtDate(w.end)}</span>
          </div>
          <div style="font-size:11.5px;color:#475569;margin-top:2px;line-height:1.7">${esc(w.desc)}</div>
        </div>`).join('') : ''}

      ${prjs.length ? sec('项目经验 · PROJECTS') + prjs.map((w) => `
        <div style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;gap:10px">
            <b style="font-size:12.5px">${esc(w.role)}</b>
            <span style="font-size:11px;color:#8794a1;white-space:nowrap">${fmtDate(w.start)} – ${fmtDate(w.end)}</span>
          </div>
          <div style="font-size:11.5px;color:#475569;margin-top:2px;line-height:1.7">${esc(w.desc)}</div>
        </div>`).join('') : ''}

      ${edu.length ? sec('教育背景 · EDUCATION') + edu.map((e) => `
        <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:7px">
          <div><b style="font-size:12.5px">${esc(e.school)}</b>
            <div style="font-size:11.5px;color:#475569">${esc(e.degree)} · ${esc(e.major)} · GPA ${esc(e.gpa)}${e.honors ? ' · ' + esc(e.honors) : ''}</div>
          </div>
          <span style="font-size:11px;color:#8794a1;white-space:nowrap">${fmtDate(e.start)} – ${fmtDate(e.end)}</span>
        </div>`).join('') : ''}

      ${(exs.length || aws.length) ? sec('证书与荣誉 · CERTIFICATIONS & AWARDS') + `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;font-size:11.5px;color:#334155">
          ${exs.map((e) => `<div>• ${esc(e.name)}（${esc(e.score)}）<span style="color:#8794a1"> · ${fmtDate(e.date)}</span></div>`).join('')}
          ${aws.map((a) => `<div>• ${esc(a.title)}<span style="color:#8794a1"> · ${fmtDate(a.date)}</span></div>`).join('')}
        </div>` : ''}
      <div style="margin-top:22px;padding-top:10px;border-top:1px solid #e6e9ef;font-size:10px;color:#a8b3c2;display:flex;justify-content:space-between">
        <span>本简历由「智能履历总库」依据岗位 ${esc(job.code)} 自动生成 · 仅使用已授权素材</span>
        <span>${esc(S.profile.name)}</span>
      </div>`;
  }

  /* ---------------- QR SVG ---------------- */
  function qrSvg(seed, size = 140) {
    const n = 21;
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    const rnd = () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
    const cells = [];
    const finder = (x, y) => (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let on;
        if (finder(x, y)) {
          const lx = x > n - 8 ? x - (n - 7) : x;
          const ly = y > n - 8 ? y - (n - 7) : y;
          const edge = lx === 0 || lx === 6 || ly === 0 || ly === 6;
          const core = lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4;
          on = edge || core;
        } else if (x === 6 || y === 6) on = (x + y) % 2 === 0;
        else on = rnd() > 0.52;
        cells.push(`<i class="${on ? '' : 'w'}" style="grid-area:${y + 1}/${x + 1}"></i>`);
      }
    }
    return `<div class="qrbox" style="width:${size}px;height:${size}px">${cells.join('')}</div>`;
  }

  /* ---------------- 弹窗 ---------------- */
  function openModal(html) {
    $('#modal').innerHTML = html;
    $('#mask').classList.add('on');
  }
  function closeModal() { $('#mask').classList.remove('on'); }
  $('#mask').addEventListener('click', (e) => { if (e.target.id === 'mask') closeModal(); });

  const FORMS = {
    awards: {
      title: '新增奖状 / 荣誉',
      fields: [['title', '奖项名称', 'text', ''], ['org', '颁发机构', 'text', ''], ['date', '获奖日期', 'date', today()], ['level', '级别', 'select', ['国家级', '省级', '校级', '企业级', '国际级']], ['tags', '技能标签（逗号分隔）', 'text', ''], ['file', '附件文件名', 'text', '']],
    },
    edu: {
      title: '新增入学 / 学历记录',
      fields: [['school', '院校名称', 'text', ''], ['degree', '学历层次', 'select', ['博士', '硕士', '学士', '大专', '高中']], ['major', '专业', 'text', ''], ['start', '入学时间', 'date', '2014-09'], ['end', '毕业时间', 'date', ''], ['gpa', 'GPA / 成绩', 'text', '3.80 / 4.00'], ['honors', '荣誉', 'text', ''], ['tags', '技能标签（逗号分隔）', 'text', '']],
    },
    exams: {
      title: '新增考试 / 成绩单',
      fields: [['name', '考试名称', 'text', ''], ['org', '主办机构', 'text', ''], ['date', '考试日期', 'date', today()], ['score', '成绩', 'text', ''], ['full', '满分', 'text', ''], ['breakdown', '分项成绩', 'text', ''], ['tags', '技能标签（逗号分隔）', 'text', '']],
    },
    works: {
      title: '新增工作经历',
      fields: [['role', '职位', 'text', ''], ['org', '公司 / 组织', 'text', ''], ['start', '开始时间', 'date', '2024-01'], ['end', '结束时间（留空表示至今）', 'date', ''], ['desc', '工作内容与成果', 'textarea', ''], ['tags', '技能标签（逗号分隔）', 'text', '']],
    },
    projects: {
      title: '新增项目经验',
      fields: [['role', '项目角色 / 名称', 'text', ''], ['org', '所属组织', 'text', ''], ['start', '开始时间', 'date', '2024-01'], ['end', '结束时间', 'date', ''], ['desc', '项目描述与成果', 'textarea', ''], ['tags', '技能标签（逗号分隔）', 'text', '']],
    },
  };

  function openForm(kind) {
    const cfg = FORMS[kind];
    openModal(`
      <div class="modal-h"><h3>${cfg.title}</h3><button class="x" data-act="closeModal">×</button></div>
      <div class="modal-b">
        ${cfg.fields.map(([k, l, t, def]) => `
          <div class="field"><label class="f">${l}</label>
            ${t === 'select'
        ? `<select id="f_${k}">${def.map((o) => `<option>${o}</option>`).join('')}</select>`
        : t === 'textarea' ? `<textarea id="f_${k}" rows="3"></textarea>`
          : `<input type="${t}" id="f_${k}" value="${esc(def || '')}" ${t === 'date' && !/^\d{4}-\d{2}$/.test(def || '') ? '' : t === 'date' ? 'type="text"' : ''}/>`}
          </div>`).join('')}
        <div class="row" style="gap:8px;margin-top:6px">
          <button class="btn primary" data-act="saveForm" data-kind="${kind}">保存到总库</button>
          <button class="btn ghost" data-act="closeModal">取消</button>
        </div>
      </div>`);
  }

  /* ---------------- 事件绑定 ---------------- */
  function bind() {
    // tabs in vault
    const vt = $('#vaultTabs');
    if (vt) vt.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]');
      if (!b) return;
      vaultTab = b.dataset.k;
      render();
    });
    const qs = $('#qrToggle');
    if (qs) qs.addEventListener('change', (e) => {
      S.profile.qrPublic = e.target.checked; save(); render();
      toast(e.target.checked ? '已开启扫码调取授权' : '已关闭对外调取', e.target.checked ? 'ok' : 'warn');
    });
    const es = $('#expireSel');
    if (es) es.addEventListener('change', (e) => { S.profile.autoExpire = +e.target.value; save(); toast('授权有效期已更新为 ' + e.target.value + ' 天'); });
    const js = $('#jobSel');
    if (js) js.addEventListener('change', (e) => { S.selectedJob = e.target.value; save(); resumeState = null; render(); });

    // inline resume editing persistence
    const paper = $('#resumePaper');
    if (paper) paper.addEventListener('blur', (e) => {
      const f = e.target.dataset && e.target.dataset.f;
      if (!f) return;
      const val = e.target.innerText.trim();
      if (f === 'summary') resumeState.summary = val; else resumeState.head[f] = val;
      saveResumeDraft();
    }, true);
  }

  function saveResumeDraft() {
    try { localStorage.setItem('cv_resume_draft', JSON.stringify(resumeState)); } catch (e) { }
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;

    if (act === 'closeModal') return closeModal();

    if (act === 'add') return openForm(el.dataset.k);
    if (act === 'saveForm') {
      const kind = el.dataset.kind;
      const cfg = FORMS[kind];
      const obj = { id: uid(kind), verified: false, vis: true };
      cfg.fields.forEach(([k]) => {
        const inp = $('#f_' + k);
        if (!inp) return;
        if (k === 'tags') obj.tags = inp.value.split(/[,，、\s]+/).filter(Boolean);
        else obj[k] = inp.value;
      });
      if (kind === 'works' || kind === 'projects') obj.current = !obj.end;
      const required = cfg.fields[0][0];
      if (!String(obj[required] || '').trim()) return toast('请填写' + cfg.fields[0][1], 'bad');
      S[kind].unshift(obj);
      save(); closeModal(); render();
      toast('已保存到履历总库，可在匹配与简历中调用');
      return;
    }
    if (act === 'del') {
      const k = el.dataset.k, id = el.dataset.id;
      S[k] = S[k].filter((x) => x.id !== id); save(); render(); toast('记录已删除', 'warn'); return;
    }
    if (act === 'toggleVis') {
      const k = el.dataset.k, id = el.dataset.id;
      const it = S[k].find((x) => x.id === id);
      it.vis = !it.vis; save(); render(); toast(it.vis ? '已设为对外可见' : '已设为仅自己可见'); return;
    }
    if (act === 'gotoVaultTab') { vaultTab = el.dataset.k; currentTab = 'vault'; render(); return; }
    if (act === 'addSkill') {
      const v = prompt('输入技能标签（例如：机器学习）');
      if (v && v.trim()) { S.profile.skills.push(v.trim()); save(); render(); toast('技能标签已添加'); }
      return;
    }
    if (act === 'delSkill') {
      S.profile.skills.splice(+el.dataset.i, 1); save(); render(); return;
    }
    if (act === 'editProfile') {
      openModal(`
        <div class="modal-h"><h3>编辑个人档案</h3><button class="x" data-act="closeModal">×</button></div>
        <div class="modal-b">
          <div class="field"><label class="f">姓名</label><input id="p_name" value="${esc(S.profile.name)}"/></div>
          <div class="field"><label class="f">职业定位</label><input id="p_title" value="${esc(S.profile.title)}"/></div>
          <div class="field"><label class="f">邮箱</label><input id="p_email" value="${esc(S.profile.email)}"/></div>
          <div class="field"><label class="f">电话</label><input id="p_phone" value="${esc(S.profile.phone)}"/></div>
          <div class="field"><label class="f">城市</label><input id="p_city" value="${esc(S.profile.city)}"/></div>
          <div class="field"><label class="f">个人概述</label><textarea id="p_summary" rows="4">${esc(S.profile.summary)}</textarea></div>
          <button class="btn primary" data-act="saveProfile">保存</button>
        </div>`);
      return;
    }
    if (act === 'saveProfile') {
      ['name', 'title', 'email', 'phone', 'city', 'summary'].forEach((k) => { S.profile[k] = $('#p_' + k).value; });
      save(); closeModal(); resumeState = null; render(); toast('档案已更新'); return;
    }
    if (act === 'copyLink') {
      const url = location.href.split('#')[0] + '#/v/' + S.profile.account;
      navigator.clipboard?.writeText(url).then(() => toast('凭证链接已复制'), () => toast('复制失败，请手动选择', 'bad'));
      return;
    }
    if (act === 'pickExam') { S.selectedExam = el.dataset.id; save(); render(); return; }
    if (act === 'pickJob') { S.selectedJob = el.dataset.id; save(); resumeState = null; render(); return; }
    if (act === 'doScan') {
      const kind = el.dataset.kind;
      const hint = $('#scanHint');
      if (hint) hint.textContent = '识别中…';
      toast('正在解析二维码…');
      setTimeout(() => {
        if (kind === 'exam') {
          const idx = EXAMS.findIndex((x) => x.id === S.selectedExam);
          S.selectedExam = EXAMS[(idx + 1) % EXAMS.length].id;
          save(); render(); toast('已识别考场码：' + EXAMS.find((x) => x.id === S.selectedExam).name);
        } else {
          const idx = JOBS.findIndex((x) => x.id === S.selectedJob);
          S.selectedJob = JOBS[(idx + 1) % JOBS.length].id;
          resumeState = null; save(); render(); toast('已识别岗位码：' + JOBS.find((x) => x.id === S.selectedJob).title);
        }
      }, 900);
      return;
    }
    if (act === 'parseJD') {
      const txt = ($('#jdInput') || {}).value || '';
      const pool = uniq(JOBS.flatMap((j) => j.req.skills.concat(j.req.bonus || [])));
      const found = pool.filter((s) => txt.toLowerCase().includes(s.toLowerCase()));
      const allSkills = vaultSkillSet();
      const hit = found.filter((s) => allSkills.has(norm(s)));
      if (!found.length) { toast('JD 中未识别到已知技能关键词，已使用示例岗位', 'warn'); }
      else toast(`解析完成：识别 ${found.length} 项要求，命中 ${hit.length} 项`);
      // 用 JD 文本构造临时岗位
      const custom = {
        id: 'custom', code: 'JOB-CUSTOM', title: '自定义岗位（JD 解析）', company: '来自粘贴的职位描述', location: '—', salary: '—', posted: today(),
        desc: txt,
        req: { degree: '学士及以上', gpaMin: 0, years: 2, skills: found.slice(0, 6).length ? found.slice(0, 6) : JOBS[0].req.skills, bonus: [], nice: [], keywords: [] },
      };
      JOBS.push(custom); S.selectedJob = 'custom'; resumeState = null; save(); render();
      toast('已按 JD 生成评估视图');
      return;
    }
    if (act === 'applyExam') {
      const ex = EXAMS.find((x) => x.id === S.selectedExam);
      const res = analyze('exam', ex);
      const eligible = res.hardFails.length === 0;
      openModal(`
        <div class="modal-h"><h3>确认报名 / Confirm application</h3><button class="x" data-act="closeModal">×</button></div>
        <div class="modal-b">
          <div style="background:var(--surface-2);border:1px solid var(--line-2);border-radius:11px;padding:13px 15px;margin-bottom:13px">
            <b style="font-size:13px">${esc(ex.name)}</b>
            <div class="tiny" style="margin-top:3px">${esc(ex.org)} · ${esc(ex.examAt)} · ${esc(ex.venue)}</div>
            <div class="row" style="gap:6px;margin-top:8px">
              <span class="chip ${eligible ? 'g' : 'r'}">${eligible ? '条件符合' : '存在缺项'}</span>
              <span class="chip b">契合度 ${res.score}%</span>
              <span class="chip o">报名费 ${esc(ex.fee)}</span>
            </div>
          </div>
          <div style="font-size:12px;font-weight:600;margin-bottom:6px">将提交以下履历资料：</div>
          <div class="row" style="gap:6px;margin-bottom:12px">${ex.req.docs.map((d) => `<span class="tag">${esc(d)}</span>`).join('')}</div>
          <label class="row" style="gap:8px;font-size:12px;margin-bottom:14px;align-items:flex-start">
            <input type="checkbox" id="agreeChk" style="width:14px;height:14px;margin-top:3px;accent-color:var(--brand)"/>
            <span>我授权主办方在 ${S.profile.autoExpire} 天内核验上述资料，仅限本场考试使用。</span>
          </label>
          <div class="row" style="gap:8px">
            <button class="btn primary" data-act="confirmApply">确认提交报名</button>
            <button class="btn ghost" data-act="closeModal">再想想</button>
          </div>
        </div>`);
      return;
    }
    if (act === 'confirmApply') {
      const chk = $('#agreeChk');
      if (!chk.checked) return toast('请先勾选授权条款', 'warn');
      const ex = EXAMS.find((x) => x.id === S.selectedExam);
      const res = analyze('exam', ex);
      S.applications.unshift({
        id: uid('app'), examId: ex.id, examName: ex.name, org: ex.org, examAt: ex.examAt, venue: ex.venue,
        at: today(), no: 'REG-' + Date.now().toString().slice(-8), score: res.score, docs: ex.req.docs,
      });
      S.authLogs.unshift({ id: uid('lg'), who: ex.org, what: '报名资料核验（' + ex.name + '）', at: new Date().toLocaleString('zh-CN', { hour12: false }), mode: '一键报名' });
      save(); closeModal(); render();
      toast('报名成功！记录已回写至履历总库');
      return;
    }
    if (act === 'cancelApply') {
      S.applications = S.applications.filter((a) => a.id !== el.dataset.id); save(); render(); toast('已撤销报名', 'warn'); return;
    }
    if (act === 'addTodo') {
      const skill = el.dataset.skill, hint = el.dataset.hint;
      if (S.todos.some((t) => t.skill === skill)) { toast('该待办已存在', 'warn'); return; }
      S.todos.unshift({ id: uid('todo'), skill, hint, at: today() });
      save();
      const box = $('#todoBox'); if (box) box.innerHTML = renderTodos();
      toast('已加入补齐待办，可在履历总库补录后重新评估');
      return;
    }
    if (act === 'delTodo') {
      S.todos = S.todos.filter((t) => t.id !== el.dataset.id); save();
      const box = $('#todoBox'); if (box) box.innerHTML = renderTodos();
      return;
    }
    if (act === 'genExamPack') {
      const ex = EXAMS.find((x) => x.id === el.dataset.id) || EXAMS[0];
      const res = analyze('exam', ex);
      const docs = ex.req.docs.map((d) => {
        const found = findDocEvidence(d);
        return { name: d, ok: !!found, note: found || '需手动上传扫描件' };
      });
      openModal(`
        <div class="modal-h"><h3>报考材料包 / Application pack</h3><button class="x" data-act="closeModal">×</button></div>
        <div class="modal-b">
          <div class="tiny" style="margin-bottom:9px">系统已从履历总库调取以下材料，缺失项需补录后重新生成。</div>
          ${docs.map((d) => `
            <div class="row" style="gap:8px;padding:7px 0;border-bottom:1px solid var(--line-2);align-items:flex-start">
              <span style="color:${d.ok ? 'var(--ok)' : 'var(--warn)'};flex:0 0 auto">${d.ok ? '✓' : '!'}</span>
              <div style="flex:1">
                <div style="font-size:12.5px;font-weight:600">${esc(d.name)}</div>
                <div class="tiny">${esc(d.note)}</div>
              </div>
            </div>`).join('')}
          <div class="row" style="gap:6px;margin-top:12px">
            <span class="chip g">契合度 ${res.score}%</span>
            <span class="chip ${res.hardFails.length ? 'r' : 'g'}">${res.hardFails.length ? res.hardFails.length + ' 项硬性缺项' : '硬性条件齐备'}</span>
          </div>
          <div class="row" style="gap:8px;margin-top:14px">
            <button class="btn primary" data-act="copyPack" data-id="${ex.id}">复制材料清单</button>
            <button class="btn ghost" data-act="closeModal">关闭</button>
          </div>
        </div>`);
      return;
    }
    if (act === 'copyPack') {
      const ex = EXAMS.find((x) => x.id === el.dataset.id) || EXAMS[0];
      const lines = [`【${ex.name}】报考材料清单 — ${ex.org}`,
        `考试时间：${ex.examAt}　地点：${ex.venue}　报名费：${ex.fee}`,
        '---'];
      ex.req.docs.forEach((d) => { const f = findDocEvidence(d); lines.push(`· ${d}${f ? ' — 已从履历总库调取：' + f : ' — 需补录'}`); });
      lines.push('---', '调取人：' + S.profile.name, '账号：' + S.profile.account, '授权有效期：' + S.profile.autoExpire + ' 天');
      navigator.clipboard?.writeText(lines.join('\n')).then(() => toast('材料清单已复制'), () => toast('复制失败', 'bad'));
      return;
    }
    if (act === 'gotoResume') { currentTab = 'resume'; resumeState = null; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (act === 'regen') {
      const job = JOBS.find((j) => j.id === S.selectedJob) || JOBS[0];
      const res = analyze('job', job);
      const r = pickRelevant(job, res);
      resumeState = {
        jobId: job.id,
        head: { name: S.profile.name, title: job.title, email: S.profile.email, phone: S.profile.phone, city: S.profile.city },
        summary: buildSummary(job, res),
        works: r.works.filter((w) => w._s > 0).slice(0, 3).map((w) => ({ id: w.id, on: true })),
        projects: r.projects.filter((w) => w._s > 0).slice(0, 2).map((w) => ({ id: w.id, on: true })),
        exams: r.exams.filter((e) => e._s > 0).slice(0, 3).map((w) => ({ id: w.id, on: true })),
        awards: r.awards.filter((a) => a._s > 0).slice(0, 2).map((w) => ({ id: w.id, on: true })),
        edu: r.edu.slice(0, 2).map((w) => ({ id: w.id, on: true })),
        skills: job.req.skills.filter((s) => res.matched.includes(s)).concat(job.req.bonus.filter((s) => res.bonusHit.includes(s))).slice(0, 8),
        generatedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      };
      render(); toast('已按岗位要求重新筛选素材'); return;
    }
    if (act === 'matToggle') {
      const key = el.dataset.key, id = el.dataset.id;
      const list = resumeState[key];
      const f = list.find((x) => x.id === id);
      if (f) f.on = el.checked; else list.push({ id, on: el.checked });
      resumeState[key] = list.filter((x) => x.on || x.id === id);
      const job = JOBS.find((j) => j.id === S.selectedJob) || JOBS[0];
      $('#resumePaper').innerHTML = resumeHTML(job);
      saveResumeDraft();
      return;
    }
    if (act === 'copyResume') {
      const txt = buildResumeText();
      navigator.clipboard?.writeText(txt).then(() => toast('简历文本已复制到剪贴板'), () => toast('复制失败', 'bad'));
      return;
    }
    if (act === 'printResume') {
      document.body.classList.add('printing-resume');
      const done = () => { document.body.classList.remove('printing-resume'); window.removeEventListener('afterprint', done); };
      window.addEventListener('afterprint', done);
      setTimeout(() => { window.print(); setTimeout(done, 400); }, 60);
      return;
    }
    if (act === 'downloadResume') {
      const txt = buildResumeText();
      const blob = new Blob([txt], { type: 'text/markdown;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${S.profile.name.replace(/\s+/g, '_')}_Resume_${(JOBS.find((j) => j.id === S.selectedJob) || JOBS[0]).title}.md`;
      a.click(); URL.revokeObjectURL(a.href);
      toast('已导出 Markdown 文件');
      return;
    }
  });

  function buildResumeText() {
    const st = resumeState;
    const job = JOBS.find((j) => j.id === S.selectedJob) || JOBS[0];
    const edu = S.edu.filter((e) => st.edu.find((x) => x.id === e.id && x.on));
    const works = S.works.filter((w) => st.works.find((x) => x.id === w.id && x.on));
    const prjs = S.projects.filter((w) => st.projects.find((x) => x.id === w.id && x.on));
    const exs = S.exams.filter((w) => st.exams.find((x) => x.id === w.id && x.on));
    const aws = S.awards.filter((w) => st.awards.find((x) => x.id === w.id && x.on));
    const L = [];
    L.push(`# ${st.head.name}`);
    L.push(`**${st.head.title}**`);
    L.push(`${st.head.email} · ${st.head.phone} · ${st.head.city}`);
    L.push('\n## 个人概述');
    L.push(st.summary);
    L.push('\n## 核心技能');
    L.push(st.skills.join(' / '));
    if (works.length) { L.push('\n## 工作经历'); works.forEach((w) => { L.push(`**${w.role}** · ${w.org}（${fmtDate(w.start)} – ${w.current ? '至今' : fmtDate(w.end)}）`); L.push(w.desc); }); }
    if (prjs.length) { L.push('\n## 项目经验'); prjs.forEach((w) => { L.push(`**${w.role}** · ${w.org}（${fmtDate(w.start)} – ${fmtDate(w.end)}）`); L.push(w.desc); }); }
    if (edu.length) { L.push('\n## 教育背景'); edu.forEach((e) => L.push(`- ${e.school} · ${e.degree} · ${e.major} · GPA ${e.gpa}（${fmtDate(e.start)} – ${fmtDate(e.end)}）`)); }
    if (exs.length || aws.length) {
      L.push('\n## 证书与荣誉');
      exs.forEach((e) => L.push(`- ${e.name}（${e.score}）· ${fmtDate(e.date)}`));
      aws.forEach((a) => L.push(`- ${a.title} · ${fmtDate(a.date)}`));
    }
    L.push(`\n---\n由「智能履历总库」依据岗位 ${job.code} 自动生成 · ${st.generatedAt}`);
    return L.join('\n');
  }

  /* ---------------- 初始化 ---------------- */
  render();
})();
