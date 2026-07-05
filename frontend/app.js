/**
 * JD Match — 主应用逻辑
 */

// =============================================
//  全局状态
// =============================================
const appState = {
  user: null,
  jobs: [],
  currentPage: 1,
  categories: [],
};
window.appState = appState;

// =============================================
//  DOM 引用
// =============================================
const authPage = $('#authPage');
const mainApp = $('#mainApp');
const loginForm = $('#loginForm');
const registerForm = $('#registerForm');
const showRegister = $('#showRegister');
const showLogin = $('#showLogin');

// =============================================
//  认证守卫 & 初始化
// =============================================
appState.requireAuth = function() {
  const user = getCurrentUser();
  if (!user) {
    authPage.classList.remove('hidden');
    mainApp.classList.add('hidden');
    return false;
  }
  appState.user = user;
  authPage.classList.add('hidden');
  mainApp.classList.remove('hidden');
  $('#navUsername').textContent = user.username;
  $('#adminTab').style.display = user.role === 'admin' ? '' : 'none';
  return true;
};

// =============================================
//  登录 / 注册
// =============================================
showRegister.addEventListener('click', (e) => { e.preventDefault();
  loginForm.classList.add('hidden');
  registerForm.classList.remove('hidden');
});
showLogin.addEventListener('click', (e) => { e.preventDefault();
  registerForm.classList.add('hidden');
  loginForm.classList.remove('hidden');
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = loginForm.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = '登录中...';
  try {
    await login($('#loginUsername').value, $('#loginPassword').value);
    toast('✅ 登录成功');
    appState.requireAuth();
    initApp();
  } catch (err) {
    toast('❌ ' + err.message, 'error');
  }
  btn.disabled = false; btn.textContent = '登 录';
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const pwd = $('#registerPassword').value;
  const confirm = $('#registerConfirm').value;
  if (pwd !== confirm) { toast('❌ 两次密码不一致', 'error'); return; }
  const btn = registerForm.querySelector('button[type="submit"]');
  btn.disabled = true; btn.textContent = '注册中...';
  try {
    await register($('#registerUsername').value, pwd);
    toast('✅ 注册成功');
    appState.requireAuth();
    initApp();
  } catch (err) {
    toast('❌ ' + err.message, 'error');
  }
  btn.disabled = false; btn.textContent = '注 册';
});

$('#logoutBtn').addEventListener('click', () => {
  logout();
  authPage.classList.remove('hidden');
  mainApp.classList.add('hidden');
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
});

// =============================================
//  导航切换
// =============================================
$$('.nav-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    if (tab.style.display === 'none') return;
    const pageId = tab.dataset.page;
    $$('.nav-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    $$('.tab-page').forEach(p => p.classList.add('hidden'));
    const target = $(`#page${pageId.charAt(0).toUpperCase() + pageId.slice(1)}`);
    if (target) target.classList.remove('hidden');
    // 加载对应数据
    if (pageId === 'jobs') loadJobs();
    if (pageId === 'admin') loadAdminData();
  });
});

// =============================================
//  初始化
// =============================================
function initApp() {
  loadCategories();
  loadJobs();
}

if (appState.requireAuth()) {
  initApp();
}

// =============================================
//  加载分类
// =============================================
async function loadCategories() {
  try {
    const cats = await apiGet('/api/jobs/categories');
    appState.categories = cats;
    const sel = $('#categoryFilter');
    sel.innerHTML = '<option value="">全部分类</option>' +
      cats.map(c => `<option value="${c.category}">${c.category} (${c.count})</option>`).join('');
  } catch {}
}

// =============================================
//  岗位浏览
// =============================================
async function loadJobs(page = 1) {
  const search = $('#jobSearch').value;
  const category = $('#categoryFilter').value;
  const grid = $('#jobsGrid');
  grid.innerHTML = '<div class="loading">加载中...</div>';

  try {
    const params = new URLSearchParams({ page, limit: 12 });
    if (search) params.set('search', search);
    if (category) params.set('category', category);

    const result = await apiGet('/api/jobs?' + params.toString());
    appState.jobs = result.data;
    appState.currentPage = result.page;

    if (result.data.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><p class="text-muted">没有找到匹配的岗位</p></div>';
    } else {
      grid.innerHTML = result.data.map(job => renderJobCard(job)).join('');
      // 绑定点击事件
      grid.querySelectorAll('.job-card').forEach(el => {
        el.addEventListener('click', () => showJobDetail(parseInt(el.dataset.id)));
      });
    }

    // 分页
    const totalPages = Math.ceil(result.total / result.limit);
    renderPagination(totalPages, page);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p class="text-muted">加载失败: ${err.message}</p></div>`;
  }
}

function renderJobCard(job) {
  const reqs = job.requirements || [];
  const tags = job.tags || [];
  const isHot = job.is_hot;
  const match = job.matchScore !== undefined;

  return `
    <div class="job-card" data-id="${job.id}">
      <div class="job-card-header">
        <div>
          <div class="job-card-title">${escHtml(job.title)} ${isHot ? '🔥' : ''}</div>
          <div class="job-card-company">${escHtml(job.company || '')}</div>
        </div>
        ${match ? `<div class="match-score" style="color:${scoreColor(job.matchScore)}">${job.matchScore}%</div>` : ''}
      </div>
      <div class="job-card-meta">
        <span>📍 ${escHtml(job.location || '未知')}</span>
        <span>💰 ${salaryStr(job.salary_min, job.salary_max)}</span>
        <span>📅 ${job.experience || '不限'}</span>
      </div>
      ${job.no_gender_discrimination ? '<span class="tag tag-good">✅ 无性别歧视</span>' : ''}
      ${match && job.matchReasons ? `<div class="job-card-reasons">${job.matchReasons.join(' · ')}</div>` : ''}
      <div class="job-card-tags">
        ${tags.slice(0, 4).map(t => `<span class="tag tag-skill">${escHtml(t)}</span>`).join('')}
        <span class="tag tag-category">${escHtml(job.category || '未分类')}</span>
      </div>
    </div>
  `;
}

function renderPagination(totalPages, current) {
  const el = $('#jobPagination');
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  let html = '';
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="${i === current ? 'active' : ''}" onclick="loadJobs(${i})">${i}</button>`;
  }
  el.innerHTML = html;
}

// 搜索防抖
$('#jobSearch').addEventListener('input', debounce(() => loadJobs(), 400));
$('#categoryFilter').addEventListener('change', () => loadJobs());

// =============================================
//  岗位详情弹窗
// =============================================
async function showJobDetail(jobId) {
  const modal = $('#jobModal');
  const body = $('#modalBody');
  modal.classList.remove('hidden');
  body.innerHTML = '<div class="loading">加载中...</div>';

  try {
    const job = await apiGet(`/api/jobs/${jobId}`);
    body.innerHTML = renderJobDetail(job);

    // 记录浏览
    apiPost('/api/analytics/record', {
      job_id: jobId,
      action_type: 'view',
      visitor_id: appState.user?.username || 'anonymous'
    }).catch(() => {});
  } catch (err) {
    body.innerHTML = `<p class="text-muted">加载失败: ${err.message}</p>`;
  }
}

function renderJobDetail(job) {
  const reqs = job.requirements || [];
  const tags = job.tags || [];
  return `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <h2 style="font-size:20px">${escHtml(job.title)} ${job.is_hot ? '🔥' : ''}</h2>
      <div>
        ${job.no_gender_discrimination ? '<span class="tag tag-good" style="font-size:13px">✅ 无性别歧视</span>' : '<span class="tag tag-hot" style="font-size:13px">⚠️ 歧视情况未确认</span>'}
      </div>
    </div>
    <p style="color:var(--primary-hover);font-size:16px;margin-bottom:12px">${escHtml(job.company || '')} · ${escHtml(job.location || '')}</p>

    <div class="detail-grid">
      <div class="detail-item"><div class="detail-label">💰 薪资范围</div><div class="detail-value">${salaryStr(job.salary_min, job.salary_max)}</div></div>
      <div class="detail-item"><div class="detail-label">📅 经验要求</div><div class="detail-value">${job.experience || '不限'}</div></div>
      <div class="detail-item"><div class="detail-label">🎓 学历要求</div><div class="detail-value">${job.education || '不限'}</div></div>
      <div class="detail-item"><div class="detail-label">📚 偏好专业</div><div class="detail-value">${job.major || '不限'}</div></div>
      <div class="detail-item"><div class="detail-label">📂 分类</div><div class="detail-value">${job.category || '未分类'}</div></div>
    </div>

    <h3>📋 职位描述</h3>
    <p>${escHtml(job.description || '暂无描述')}</p>

    <h3>🛠️ 能力需求清单</h3>
    <div style="display:flex;gap:4px;flex-wrap:wrap">
      ${reqs.map(r => `<span class="tag tag-skill" style="font-size:13px;padding:4px 12px">${escHtml(r)}</span>`).join('')}
    </div>
    ${tags.length > 0 ? `
      <h3>🏷️ 标签</h3>
      <div style="display:flex;gap:4px;flex-wrap:wrap">
        ${tags.map(t => `<span class="tag tag-category">${escHtml(t)}</span>`).join('')}
      </div>
    ` : ''}
  `;
}

$('#modalClose').addEventListener('click', () => $('#jobModal').classList.add('hidden'));
$('#jobModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden'); });

// =============================================
//  文件上传 + PDF/Word 解析
// =============================================
const uploadZone = $('#uploadZone');
const fileInput = $('#fileInput');

uploadZone.addEventListener('click', () => fileInput.click());

uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('dragover');
});
uploadZone.addEventListener('dragleave', () => {
  uploadZone.classList.remove('dragover');
});
uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('dragover');
  if (e.dataTransfer.files.length > 0) {
    handleFile(e.dataTransfer.files[0]);
  }
});
fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    handleFile(fileInput.files[0]);
  }
});

async function handleFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext !== 'pdf' && ext !== 'docx') {
    toast('❌ 仅支持 PDF 和 DOCX 格式', 'error');
    return;
  }

  toast('📄 正在解析文件...');
  uploadZone.querySelector('.upload-text').textContent = `解析中: ${file.name}...`;

  try {
    let text = '';
    if (ext === 'pdf') {
      text = await parsePDF(file);
    } else if (ext === 'docx') {
      text = await parseDOCX(file);
    }
    $('#resumeInput').value = text;
    uploadZone.querySelector('.upload-text').textContent = `✅ ${file.name} 解析完成 (${text.length} 字符)`;
    toast('✅ 简历已自动填入');
  } catch (err) {
    uploadZone.querySelector('.upload-text').textContent = `❌ 解析失败: ${err.message}`;
    toast('❌ 文件解析失败: ' + err.message, 'error');
  }
}

async function parsePDF(file) {
  // 使用 CDN 加载 pdf.js
  if (typeof pdfjsLib === 'undefined') {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = '';
  for (let i = 1; i <= Math.min(pdf.numPages, 20); i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(' ') + '\n';
  }
  return text;
}

async function parseDOCX(file) {
  if (typeof mammoth === 'undefined') {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
  }
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

// =============================================
//  简历分析 (AI)
// =============================================
// ---------- 清空按钮 ----------
$('#clearBtn').addEventListener('click', () => {
  $('#jdInput').value = '';
  $('#resumeInput').value = '';
  $('#editorTextarea').value = '';
  $('#analysisResults').classList.add('hidden');
  $('#resumeRecommendResults').innerHTML = '';
  updateEditorStats();
  toast('已清空');
});

$('#analyzeBtn').addEventListener('click', async () => {
  const jd = $('#jdInput').value.trim();
  const resume = $('#resumeInput').value.trim();
  if (!jd) { toast('请粘贴职位描述', 'error'); return; }
  if (!resume) { toast('请填写或上传简历', 'error'); return; }

  const apiKey = getApiKey();
  if (!apiKey) { toast('请先在设置中配置 Deepseek API Key', 'error'); return; }

  $('#analyzeBtn').disabled = true;
  $('#analyzeBtn').textContent = '分析中...';

  try {
    const result = await analyzeMatch(apiKey, jd, resume, null);
    renderAnalysisResults(result);
    $('#analysisResults').classList.remove('hidden');
    // 自动填充编辑器
    fillEditor(resume);
    toast('✅ 分析完成');
  } catch (err) {
    toast('❌ ' + err.message, 'error');
  }
  $('#analyzeBtn').disabled = false;
  $('#analyzeBtn').textContent = '🚀 开始分析';
});

function renderAnalysisResults(result) {
  const s = result.overallScore;
  $('#overallScore').textContent = s;
  $('#scoreTitle').textContent = scoreLabel(s);

  const circ = 2 * Math.PI * 52;
  const offset = circ * (1 - s / 100);
  const circle = $('#scoreCircle');
  circle.style.strokeDasharray = circ;
  circle.style.strokeDashoffset = offset;
  circle.style.stroke = scoreColor(s);

  const list = $('#suggestionsList');
  if (!result.suggestions || result.suggestions.length === 0) {
    list.innerHTML = '<p class="text-muted">暂无优化建议</p>';
    return;
  }
  list.innerHTML = result.suggestions.map((s, i) => {
    const escOrig = escHtml(s.original);
    const escRewr = escHtml(s.rewritten);
    return `
    <div class="suggestion-item">
      <h4>📌 ${escHtml(s.section || '通用')} ${s.priority === 'high' ? '🔴' : s.priority === 'medium' ? '🟡' : '🟢'}</h4>
      ${s.issue ? `<p><strong>问题：</strong>${escHtml(s.issue)}</p>` : ''}
      ${s.suggestion ? `<p><strong>建议：</strong>${escHtml(s.suggestion)}</p>` : ''}
      ${s.original ? `<div class="suggestion-original"><strong>原文：</strong>${escOrig}</div>` : ''}
      ${s.rewritten ? `<div class="suggestion-rewritten"><strong>优化后：</strong>${escRewr}</div>` : ''}
      ${s.rewritten ? `<button class="btn btn-primary btn-sm" style="margin-top:6px" onclick="applyToEditor('${escOrig.replace(/'/g, "\\'")}', '${escRewr.replace(/'/g, "\\'")}')">📋 应用到简历</button>` : ''}
    </div>
  `}).join('');
}

// =============================================
//  根据简历推荐岗位
// =============================================
$('#resumeRecommendBtn')?.addEventListener('click', async () => {
  const resume = $('#resumeInput').value.trim();
  if (!resume) { toast('请先填写或上传简历', 'error'); return; }
  if (!getApiKey()) { toast('请先配置 Deepseek API Key', 'error'); return; }

  const btn = $('#resumeRecommendBtn');
  const grid = $('#resumeRecommendResults');
  btn.disabled = true;
  btn.textContent = '⏳ AI 分析简历中...';
  grid.innerHTML = '<div class="loading">🤖 AI 正在提取技能和专业信息...</div>';

  try {
    // 1. AI 提取简历信息
    const info = await extractResumeInfo(resume);
    if (info.skills.length === 0 && !info.major) {
      grid.innerHTML = '<div class="empty-state"><p class="text-muted">未能从简历中提取到技能或专业信息</p></div>';
      btn.disabled = false;
      btn.textContent = '🤖 AI 分析并推荐岗位';
      return;
    }

    btn.textContent = `🔍 已识别 ${info.skills.length} 项技能，正在匹配岗位...`;
    grid.innerHTML = '<div class="loading">正在匹配最适合你的岗位...</div>';

    // 2. 调用推荐 API
    const params = new URLSearchParams();
    params.set('skills', info.skills.join(','));
    if (info.major) params.set('major', info.major);

    const jobs = await apiGet('/api/jobs/recommend?' + params.toString());

    // 3. 展示结果
    if (jobs.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><p class="text-muted">暂时没有找到匹配的岗位，试试更新简历内容</p></div>';
    } else {
      grid.innerHTML = `
        <div style="grid-column:1/-1">
          <span class="tag tag-good" style="font-size:13px">✅ 已识别技能: ${escHtml(info.skills.join('、'))}</span>
          ${info.major ? `<span class="tag tag-category" style="font-size:13px;margin-left:6px">🎓 ${escHtml(info.major)}</span>` : ''}
        </div>
        ${jobs.map(job => renderJobCard(job)).join('')}
      `;
      grid.querySelectorAll('.job-card').forEach(el => {
        el.addEventListener('click', () => showJobDetail(parseInt(el.dataset.id)));
      });
    }
    toast(`✅ 找到 ${jobs.length} 个匹配岗位`);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
    toast('❌ ' + err.message, 'error');
  }
  btn.disabled = false;
  btn.textContent = '🤖 AI 分析并推荐岗位';
});

// =============================================
//  岗位推荐
// =============================================
$('#recommendBtn').addEventListener('click', async () => {
  const skills = $('#skillInput').value.trim();
  const major = $('#majorInput').value.trim();
  if (!skills && !major) { toast('请至少输入技能或专业', 'error'); return; }

  const grid = $('#recommendResults');
  grid.innerHTML = '<div class="loading">计算中...</div>';

  try {
    const params = new URLSearchParams();
    if (skills) params.set('skills', skills);
    if (major) params.set('major', major);

    const result = await apiGet('/api/jobs/recommend?' + params.toString());
    if (result.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><p class="text-muted">未找到匹配的岗位，试试调整技能关键词</p></div>';
    } else {
      grid.innerHTML = result.map(job => renderJobCard(job)).join('');
      grid.querySelectorAll('.job-card').forEach(el => {
        el.addEventListener('click', () => showJobDetail(parseInt(el.dataset.id)));
      });
    }
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
  }
});

// =============================================
//  专业匹配
// =============================================
$('#majorMatchBtn').addEventListener('click', async () => {
  const major = $('#majorMatchInput').value.trim();
  if (!major) { toast('请输入你的专业', 'error'); return; }

  const grid = $('#majorResults');
  grid.innerHTML = '<div class="loading">匹配中...</div>';

  try {
    const result = await apiGet(`/api/jobs/major/${encodeURIComponent(major)}`);
    if (result.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🎓</div><p class="text-muted">未找到与该专业匹配的岗位</p></div>';
    } else {
      grid.innerHTML = result.map(job => renderJobCard(job)).join('');
      grid.querySelectorAll('.job-card').forEach(el => {
        el.addEventListener('click', () => showJobDetail(parseInt(el.dataset.id)));
      });
    }
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><p class="text-muted">${err.message}</p></div>`;
  }
});

// =============================================
//  管理后台
// =============================================
async function loadAdminData() {
  loadUserList();
  loadAdminJobs();
}

async function loadUserList() {
  const el = $('#userList');
  try {
    const users = await apiGet('/api/users');
    el.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>ID</th><th>用户名</th><th>角色</th><th>注册时间</th><th>操作</th></tr></thead>
        <tbody>
          ${users.map(u => `
            <tr>
              <td>${u.id}</td>
              <td>${escHtml(u.username)}</td>
              <td>${u.role === 'admin' ? '👑 管理员' : '👤 用户'}</td>
              <td>${u.created_at || '-'}</td>
              <td>${u.role !== 'admin' ? `<button class="btn btn-outline btn-xs" onclick="deleteUser(${u.id})">删除</button>` : '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    el.innerHTML = `<p class="text-muted">加载失败: ${err.message}</p>`;
  }
}

window.deleteUser = async function(id) {
  if (!confirm('确定删除该用户？')) return;
  try {
    await apiDelete(`/api/users/${id}`);
    toast('✅ 用户已删除');
    loadUserList();
  } catch (err) {
    toast('❌ ' + err.message, 'error');
  }
};

async function loadAdminJobs() {
  const el = $('#adminJobList');
  try {
    const result = await apiGet('/api/jobs?limit=100');
    el.innerHTML = `
      <table class="admin-table">
        <thead><tr><th>ID</th><th>职位</th><th>公司</th><th>分类</th><th>热门</th><th>操作</th></tr></thead>
        <tbody>
          ${result.data.map(j => `
            <tr>
              <td>${j.id}</td>
              <td>${escHtml(j.title)}</td>
              <td>${escHtml(j.company || '-')}</td>
              <td>${j.category || '-'}</td>
              <td>${j.is_hot ? '🔥' : '-'}</td>
              <td><button class="btn btn-outline btn-xs" onclick="deleteJob(${j.id})">删除</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (err) {
    el.innerHTML = `<p class="text-muted">加载失败: ${err.message}</p>`;
  }
}

window.deleteJob = async function(id) {
  if (!confirm('确定删除该岗位？')) return;
  try {
    await apiDelete(`/api/jobs/${id}`);
    toast('✅ 岗位已删除');
    loadAdminJobs();
  } catch (err) {
    toast('❌ ' + err.message, 'error');
  }
};

// =============================================
//  新增岗位
// =============================================
$('#addJobBtn').addEventListener('click', () => {
  const modal = $('#addJobModal');
  const form = $('#addJobForm');
  form.innerHTML = `
    <div class="form-group"><label>职位名称 *</label><input id="aj_title" class="input" placeholder="如: 前端开发工程师"></div>
    <div class="form-group"><label>公司</label><input id="aj_company" class="input" placeholder="如: 字节跳动"></div>
    <div class="form-group"><label>地点</label><input id="aj_location" class="input" placeholder="如: 北京"></div>
    <div class="form-group"><label>分类</label><select id="aj_category" class="input">${['技术开发','设计','产品','运营','管理','数据/AI','职能'].map(c => `<option>${c}</option>`).join('')}</select></div>
    <div class="form-group"><label>薪资下限 (K)</label><input id="aj_salary_min" class="input" type="number" placeholder="如: 15"></div>
    <div class="form-group"><label>薪资上限 (K)</label><input id="aj_salary_max" class="input" type="number" placeholder="如: 30"></div>
    <div class="form-group"><label>经验要求</label><input id="aj_experience" class="input" placeholder="如: 3-5年"></div>
    <div class="form-group"><label>学历要求</label><input id="aj_education" class="input" placeholder="如: 本科及以上"></div>
    <div class="form-group"><label>偏好专业</label><input id="aj_major" class="input" placeholder="如: 计算机科学与技术"></div>
    <div class="form-group" style="grid-column:span 2"><label>职位描述</label><textarea id="aj_description" class="textarea" rows="4" placeholder="职位描述..."></textarea></div>
    <div class="form-group" style="grid-column:span 2"><label>能力需求 (逗号分隔)</label><input id="aj_requirements" class="input" placeholder="如: React, TypeScript, Node.js"></div>
    <div class="form-group" style="grid-column:span 2"><label>标签 (逗号分隔)</label><input id="aj_tags" class="input" placeholder="如: 前端, React"></div>
    <div class="form-group"><label><input id="aj_hot" type="checkbox"> 标记为热门</label></div>
    <div class="form-group"><label><input id="aj_nodisc" type="checkbox" checked> 无性别歧视</label></div>
  `;
  modal.classList.remove('hidden');
});

$('#addJobClose').addEventListener('click', () => $('#addJobModal').classList.add('hidden'));
$('#addJobModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden'); });

$('#submitJobBtn').addEventListener('click', async () => {
  const data = {
    title: $('#aj_title').value.trim(),
    company: $('#aj_company').value.trim(),
    location: $('#aj_location').value.trim(),
    category: $('#aj_category').value,
    salary_min: parseInt($('#aj_salary_min').value) || 0,
    salary_max: parseInt($('#aj_salary_max').value) || 0,
    experience: $('#aj_experience').value.trim(),
    education: $('#aj_education').value.trim(),
    major: $('#aj_major').value.trim(),
    description: $('#aj_description').value.trim(),
    requirements: $('#aj_requirements').value.split(',').map(s => s.trim()).filter(Boolean),
    tags: $('#aj_tags').value.split(',').map(s => s.trim()).filter(Boolean),
    is_hot: $('#aj_hot').checked ? 1 : 0,
    no_gender_discrimination: $('#aj_nodisc').checked ? 1 : 0,
  };
  if (!data.title) { toast('请输入职位名称', 'error'); return; }

  try {
    await apiPost('/api/jobs', data);
    toast('✅ 岗位已添加');
    $('#addJobModal').classList.add('hidden');
    loadAdminJobs();
    loadJobs();
    loadCategories();
  } catch (err) {
    toast('❌ ' + err.message, 'error');
  }
});

// =============================================
//  设置弹窗 (API Key 配置)
// =============================================
const savedKey = getApiKey();
if (savedKey) $('#apiKeyInput').value = savedKey;
const savedModel = localStorage.getItem('jd_model') || 'deepseek-chat';
$('#modelSelect').value = savedModel;

$('#settingsBtn').addEventListener('click', () => $('#settingsModal').classList.remove('hidden'));
$('#settingsClose').addEventListener('click', () => $('#settingsModal').classList.add('hidden'));
$('#settingsModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) e.currentTarget.classList.add('hidden');
});

$('#toggleKeyBtn').addEventListener('click', () => {
  const input = $('#apiKeyInput');
  input.type = input.type === 'password' ? 'text' : 'password';
  $('#toggleKeyBtn').textContent = input.type === 'password' ? '👁️' : '🙈';
});

$('#saveApiKeyBtn').addEventListener('click', () => {
  const key = $('#apiKeyInput').value.trim();
  if (!key) { toast('请输入 API Key', 'error'); return; }
  if (!key.startsWith('sk-')) { toast('API Key 格式不对，应以 sk- 开头', 'error'); return; }
  setApiKey(key);
  localStorage.setItem('jd_model', $('#modelSelect').value);
  $('#settingsModal').classList.add('hidden');
  toast('✅ 设置已保存');
});

// 按 Esc 关闭设置弹窗
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('#settingsModal').classList.add('hidden');
  }
});

// =============================================
//  简历编辑器 (AI 修改建议可应用 + 导出)
// =============================================
// 分析完成后自动填充编辑器
function fillEditor(resume) {
  $('#editorTextarea').value = resume;
  updateEditorStats();
}

function updateEditorStats() {
  const text = $('#editorTextarea').value || '';
  $('#editorWordCount').textContent = `${text.replace(/\s/g, '').length} 字`;
}

$('#editorTextarea').addEventListener('input', updateEditorStats);

// 重置编辑器为原始简历
$('#resetEditorBtn').addEventListener('click', () => {
  const resume = $('#resumeInput').value;
  if (!resume) { toast('没有可恢复的原始内容', 'error'); return; }
  if (confirm('恢复将丢失当前编辑内容，确定吗？')) {
    $('#editorTextarea').value = resume;
    updateEditorStats();
    toast('已恢复');
  }
});

// 导出 TXT
$('#exportTxtBtn').addEventListener('click', () => {
  const text = $('#editorTextarea').value;
  if (!text) { toast('编辑器为空', 'error'); return; }
  exportText(text, '优化简历.txt');
  toast('✅ 已导出');
});

// 导出/打印 PDF
$('#exportPdfBtn2').addEventListener('click', () => {
  const text = $('#editorTextarea').value;
  if (!text) { toast('编辑器为空', 'error'); return; }
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>我的简历</title><style>
    body { font-family: 'PingFang SC','Microsoft YaHei',sans-serif; max-width:800px; margin:40px auto; padding:0 20px; line-height:1.8; white-space:pre-wrap; font-size:14px; }
    @media print { body { margin:0; padding:20px; } }
  </style></head><body>${escHtml(text)}</body></html>`);
  w.document.close();
  setTimeout(() => w.print(), 300);
});

// 全局函数：AI 建议「应用到简历」
window.applyToEditor = function(original, rewritten) {
  const editor = $('#editorTextarea');
  const current = editor.value;
  // 尝试替换原文
  if (current.includes(original)) {
    editor.value = current.replace(original, rewritten);
  } else {
    // 如果找不到原文，追加到末尾
    editor.value = current + '\n\n--- 优化建议 ---\n' + rewritten;
  }
  updateEditorStats();
  // 切换到简历 tab 并高亮编辑器
  $$('.nav-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.page === 'resume');
  });
  $$('.tab-page').forEach(p => p.classList.add('hidden'));
  $('#pageResume').classList.remove('hidden');
  editor.scrollIntoView({ behavior: 'smooth', block: 'center' });
  toast('✅ 已应用到编辑器');
};

// =============================================
//  键盘快捷键
// =============================================
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('#jobModal').classList.add('hidden');
    $('#addJobModal').classList.add('hidden');
  }
  // Ctrl+Enter 分析
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    const resumePage = $('#pageResume');
    if (resumePage && !resumePage.classList.contains('hidden')) {
      e.preventDefault();
      $('#analyzeBtn').click();
    }
  }
});
