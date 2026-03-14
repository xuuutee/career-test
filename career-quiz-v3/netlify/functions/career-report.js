exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ error: 'method not allowed' }) };

  try {
    const { result_type, scores } = JSON.parse(event.body || '{}');

    const typeNames = {
      strategic: '战略规划型', creative: '创意表达型',
      technical: '技术研究型', commercial: '商业驱动型',
      organizing: '组织管理型', caring: '服务关怀型',
      analytical: '分析决策型', explorer: '自由探索型'
    };

    const scDesc = scores
      ? Object.entries(scores).map(([k, v]) => `${typeNames[k] || k}：${v}%`).join('、')
      : '';

    const prompt = `你是一位资深职业发展顾问，风格专业、精准、有洞察力。

用户职业天赋测试结果：
- 主类型：${typeNames[result_type] || result_type}
- 各维度：${scDesc}

生成专业职业天赋深度分析，严格按以下5个版块，每个版块保留标题：

【🧠 你的职业天赋核心】
（约120字，精准描述核心优势和思维模式，结合数据，让人感觉"说的就是我"）

【⚡ 你最被低估的能力】
（约100字，挖掘容易被自己忽视但极有价值的隐藏优势，要有洞见）

【🎯 最适合你的职业方向】
（3条，每条以"▸ "开头，约30字，说明为什么适合）

【🚀 职业成长路径】
（分1-2年/3-5年两阶段，每段约40字，具体可执行）

【💡 发挥天赋的关键行动】
（3条，每条以"→ "开头，约30字，针对这个类型最需要做的事）

语气专业自信，用"你"，有数据感，读完让人想收藏。`;

    const kimiRes = await fetch('https://api.moonshot.cn/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.KIMI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'moonshot-v1-8k',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.85,
        max_tokens: 1400
      })
    });

    if (!kimiRes.ok) {
      console.error('Kimi error:', kimiRes.status, await kimiRes.text());
      return { statusCode: 200, headers, body: JSON.stringify({ error: 'ai_fail', message: 'AI分析失败，请稍后重试' }) };
    }

    const data = await kimiRes.json();
    const report = data.choices?.[0]?.message?.content || '';
    return { statusCode: 200, headers, body: JSON.stringify({ success: true, report }) };

  } catch (err) {
    console.error('career-report error:', err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'server', message: err.message }) };
  }
};
