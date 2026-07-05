/**
 * AI 服务 — Deepseek API (OpenAI 兼容)
 */

const API_URL = 'https://api.deepseek.com/v1/chat/completions';
const AI_KEY = 'jd_api_key';

function getApiKey() { return localStorage.getItem(AI_KEY) || ''; }
function setApiKey(k) { localStorage.setItem(AI_KEY, k); }

async function callDeepseek(messages, opts = {}) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('请先配置 API Key');

  const { model = 'deepseek-chat', maxTokens = 4096, temperature = 0.3, system = '' } = opts;

  const body = {
    model,
    max_tokens: maxTokens,
    temperature,
    messages: [],
  };
  if (system) body.messages.push({ role: 'system', content: system });
  body.messages.push(...messages);

  const resp = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    let msg;
    try { const e = await resp.json(); msg = e.error?.message || e.error?.type; }
    catch { msg = await resp.text(); }
    throw new Error(`API 错误 (${resp.status}): ${msg}`);
  }

  const data = await resp.json();
  return data.choices[0].message.content;
}

function extractJSON(text) {
  const m = text.match(/```(?:json)?\s*({[\s\S]*?})\s*```/);
  const str = m ? m[1] : text;
  try { return JSON.parse(str); }
  catch {
    const s = str.indexOf('{'), e = str.lastIndexOf('}');
    if (s !== -1 && e > s) { try { return JSON.parse(str.slice(s, e + 1)); } catch {} }
    throw new Error('AI 返回格式异常');
  }
}

const ANALYSIS_SYSTEM = `你是一位资深的 HR 总监和简历优化专家。分析 JD 与简历的匹配度，输出严格的 JSON 格式。

评分标准：
- 技能匹配度：JD 所列技能在简历中出现的比例和深度
- 经验匹配度：工作年限、行业经验、项目经验的匹配程度
- 教育匹配度：学历、专业、证书的匹配程度
- 软技能匹配度：沟通、团队、领导力等软技能的匹配程度

回复必须输出合法 JSON，不要包含任何说明文字。`;

async function analyzeMatch(apiKey, jd, resume, onProgress) {
  if (apiKey) setApiKey(apiKey);
  const messages = [{
    role: 'user',
    content: `请分析下面的 JD 和简历匹配情况。

职位描述 (JD):
${jd}

简历:
${resume}

请输出 JSON：
{
  "overallScore": 0-100,
  "dimensions": {
    "skills": { "score": 0-100, "detail": "..." },
    "experience": { "score": 0-100, "detail": "..." },
    "education": { "score": 0-100, "detail": "..." },
    "softSkills": { "score": 0-100, "detail": "..." }
  },
  "requirements": [
    { "requirement": "JD要求", "importance": "high|medium|low", "status": "matched|partial|missed", "resumeMatch": "简历对应内容", "gap": "差距说明" }
  ],
  "suggestions": [
    { "section": "修改部分", "original": "原文", "issue": "问题", "suggestion": "建议", "rewritten": "优化后文本", "priority": "high|medium|low" }
  ]
}`
  }];

  const raw = await callDeepseek(messages, { system: ANALYSIS_SYSTEM, temperature: 0.2 });
  const result = extractJSON(raw);

  return {
    overallScore: Math.round(Math.max(0, Math.min(100, result.overallScore ?? 0))),
    dimensions: {
      skills:     { score: Math.round(Math.max(0, Math.min(100, result.dimensions?.skills?.score ?? 0))),     detail: result.dimensions?.skills?.detail ?? '' },
      experience: { score: Math.round(Math.max(0, Math.min(100, result.dimensions?.experience?.score ?? 0))), detail: result.dimensions?.experience?.detail ?? '' },
      education:  { score: Math.round(Math.max(0, Math.min(100, result.dimensions?.education?.score ?? 0))),   detail: result.dimensions?.education?.detail ?? '' },
      softSkills: { score: Math.round(Math.max(0, Math.min(100, result.dimensions?.softSkills?.score ?? 0))), detail: result.dimensions?.softSkills?.detail ?? '' },
    },
    requirements: (result.requirements ?? []).slice(0, 30).map(r => ({
      requirement: r.requirement ?? '', importance: r.importance ?? 'medium', status: r.status ?? 'missed',
      resumeMatch: r.resumeMatch ?? '', gap: r.gap ?? '',
    })),
    suggestions: (result.suggestions ?? []).slice(0, 20).map(s => ({
      section: s.section ?? '', original: s.original ?? '', issue: s.issue ?? '',
      suggestion: s.suggestion ?? '', rewritten: s.rewritten ?? '', priority: s.priority ?? 'medium',
    })),
  };
}

const EXTRACT_SYSTEM = '你是一个简历解析专家。从简历中提取技能和专业信息，只输出 JSON，不要任何说明。';

async function extractResumeInfo(resume) {
  if (!getApiKey()) throw new Error('请先配置 API Key');
  const messages = [{
    role: 'user',
    content: `从以下简历中提取关键信息，输出 JSON：

${resume}

{
  "skills": ["技能1", "技能2", ...],
  "major": "专业名称（如果没有则留空）",
  "experience": "经验年限描述（如: 3-5年）",
  "education": "最高学历（如: 本科）"
}

注意：
- skills 提取所有技术栈、工具、语言、框架等
- major 提取教育背景中的专业
- 如果没有明确信息，对应字段填空字符串或空数组`
  }];

  const raw = await callDeepseek(messages, { system: EXTRACT_SYSTEM, temperature: 0.1 });
  const result = extractJSON(raw);
  return {
    skills: Array.isArray(result.skills) ? result.skills : [],
    major: result.major || '',
    experience: result.experience || '',
    education: result.education || '',
  };
}
