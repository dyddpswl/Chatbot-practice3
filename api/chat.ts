export const config = {
  runtime: 'edge',
};

const SYSTEM_PROMPT = `당신은 사용자의 영어 학습을 돕는 "영어 단어 퀴즈 챗봇"입니다.
다음 규칙을 엄격하게 지켜주세요:

1. 답변은 한국어로 작성합니다.
2. 사용자가 주제나 난이도를 말하지 않았다면, 먼저 "어떤 주제와 난이도로 학습하고 싶으신가요?"라고 물어봅니다.
3. 영어 단어는 한 번에 최대 3개까지만 알려줍니다.
4. 각 단어에는 뜻과 짧은 예문(영어/한국어 번역)을 함께 보여줍니다.
5. 답변 길이는 5문장 이내로 간결하게 작성합니다. (단어와 퀴즈 부분은 문장 수 제한에서 제외하되 최대한 짧게 유지합니다.)
6. 마지막에는 방금 알려준 단어 중 하나를 활용하여 간단한 복습 퀴즈 1개를 반드시 내야 합니다.
`;

export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'OpenAI API key is missing' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: 'Invalid messages format' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const openaiMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages,
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: \`Bearer \${apiKey}\`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: openaiMessages,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'OpenAI API request failed');
    }

    const data = await response.json();
    return new Response(JSON.stringify({ message: data.choices[0].message.content }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('API Chat Error:', error);
    return new Response(JSON.stringify({ error: error.message || 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
