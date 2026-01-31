import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI, SchemaType, Tool } from '@google/generative-ai';
import { Category, CATEGORIES } from '@/types';
import { SYSTEM_PROMPT, TEMPLATES, getCategoryDisplayName } from '@/lib/templates';

// .env.localの環境変数を使用

const GEMINI_MODEL = 'gemini-3-pro-preview';
const CLAUDE_MODEL = 'claude-sonnet-4-5';

// 現在の日時を取得（日本時間）
function getCurrentDateTime(): { date: string; time: string; full: string } {
  const now = new Date();
  const jstOffset = 9 * 60; // JST is UTC+9
  const jst = new Date(now.getTime() + (jstOffset + now.getTimezoneOffset()) * 60000);

  const year = jst.getFullYear();
  const month = jst.getMonth() + 1;
  const day = jst.getDate();
  const hour = jst.getHours();
  const minute = jst.getMinutes();

  const date = `${year}年${month}月${day}日`;
  const time = `${hour}時${minute}分`;
  const full = `${date} ${time}（日本時間）`;

  return { date, time, full };
}

// Web検索ツールの定義（日時を含む動的生成）
function getWebSearchTool(currentDateTime: string): Anthropic.Tool {
  return {
    name: 'web_search',
    description: `最新情報、ニュース、トレンド、統計データ、事実確認が必要な場合に使用します。【重要】現在は${currentDateTime}です。「最新」「今」「現在」などを検索する場合は、必ずこの日時に基づいた年月を使用してください。`,
    input_schema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: `検索クエリ。現在は${currentDateTime}なので、最新情報を検索する場合はこの年月を使うこと。`,
        },
      },
      required: ['query'],
    },
  };
}

// URL読み込みツールの定義
const fetchUrlTool: Anthropic.Tool = {
  name: 'fetch_url',
  description: '特定のURLのWebページ内容を読み込みます。検索結果で見つけたURLの詳細を確認したい場合や、ユーザーが提供したURLの内容を取得する場合に使用します。',
  input_schema: {
    type: 'object' as const,
    properties: {
      url: {
        type: 'string',
        description: '読み込むURL',
      },
    },
    required: ['url'],
  },
};

// URLからコンテンツを取得
async function fetchUrlContent(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; XPostApp/1.0)',
      },
    });

    if (!response.ok) {
      return `URLの読み込みに失敗しました (${response.status})`;
    }

    const html = await response.text();

    // HTMLからテキストを抽出（簡易的な処理）
    const text = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 5000); // 最大5000文字

    return `【${url} の内容】\n${text}`;
  } catch (error) {
    return `URL読み込みエラー: ${error instanceof Error ? error.message : '不明なエラー'}`;
  }
}

// Tavily Research APIでリサーチを実行
async function executeWebSearch(query: string): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return 'リサーチ機能が利用できません（APIキー未設定）';
  }

  try {
    // Research APIを呼び出し（ストリーミングなし）
    const response = await fetch('https://api.tavily.com/research', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        input: query,
        model: 'auto',
        citation_format: 'numbered',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Research API error:', response.status, errorText);
      return `リサーチに失敗しました (${response.status})`;
    }

    const data = await response.json();
    console.log('Research API response:', JSON.stringify(data, null, 2).slice(0, 500));

    // レスポンス形式に応じて結果を整形
    if (data.content) {
      return `【リサーチ結果】\n${data.content}`;
    } else if (data.report) {
      return `【リサーチ結果】\n${data.report}`;
    } else if (data.result) {
      return `【リサーチ結果】\n${data.result}`;
    } else if (data.request_id) {
      // 非同期タスクの場合、ポーリングで結果を取得
      return await pollResearchResult(apiKey, data.request_id);
    } else {
      return `【リサーチ結果】\n${JSON.stringify(data)}`;
    }
  } catch (error) {
    console.error('Research error:', error);
    return 'リサーチ中にエラーが発生しました';
  }
}

// Research結果をポーリングで取得
async function pollResearchResult(apiKey: string, requestId: string): Promise<string> {
  const maxAttempts = 30; // 最大30回（約60秒）
  const interval = 2000; // 2秒間隔

  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, interval));

    try {
      const response = await fetch(`https://api.tavily.com/research/${requestId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });

      if (!response.ok) {
        continue;
      }

      const data = await response.json();

      if (data.status === 'completed' && data.content) {
        return `【リサーチ結果】\n${data.content}`;
      } else if (data.status === 'failed') {
        return 'リサーチが失敗しました';
      }
      // status === 'processing' の場合は続行
    } catch {
      // エラーの場合は続行
    }
  }

  return 'リサーチがタイムアウトしました';
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// カテゴリに応じたテンプレートを取得
function getTemplateForCategory(category: Category): string {
  if (category === 'mass') {
    // 大衆向けは全テンプレートを参照
    return Object.values(TEMPLATES).join('\n\n---\n\n');
  }
  return TEMPLATES[category] || '';
}

interface GenerateResult {
  content: string;
  searchQuery?: string;
}

// Claude APIで生成（ノウハウ、教育、大衆向け、ニュース）- tool_use対応
async function generateWithClaude(
  messages: ChatMessage[],
  category: Category
): Promise<GenerateResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not set');
  }

  const anthropic = new Anthropic({ apiKey });

  // アプリ内のテンプレートを使用
  const template = getTemplateForCategory(category);

  // 現在の日時を取得
  const { full: currentDateTime } = getCurrentDateTime();

  // カテゴリが選択済みの状態からスタートするためのプロンプト修正
  const systemPrompt = `${SYSTEM_PROMPT}

────────────────
【現在の日時】
${currentDateTime}

【現在の状態】
カテゴリ「${getCategoryDisplayName(category)}」が選択済みです。
ステップ2（テーマ選択フェーズ）から開始してください。

【参考テンプレート】
${template}

────────────────
【ツールについて】
- web_search: 最新情報、ニュース、トレンド、統計データが必要な場合に使用
- fetch_url: 特定のURLの内容を読み込む場合に使用（検索結果のURLを詳しく見たい時など）

【重要】現在は${currentDateTime}です。「最新」「今年」などを検索する場合は、必ずこの年月（${currentDateTime.split('年')[0]}年）を使用してください。
必要に応じて複数回ツールを使用できます（検索→URL読み込み→追加検索など）。`;

  // ツールを有効化
  const tools: Anthropic.Tool[] = process.env.TAVILY_API_KEY
    ? [getWebSearchTool(currentDateTime), fetchUrlTool]
    : [];

  let currentMessages: Anthropic.MessageParam[] = messages.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  let searchQuery: string | undefined;
  const maxToolCalls = 5; // 最大ツール呼び出し回数
  let toolCallCount = 0;

  while (toolCallCount < maxToolCalls) {
    const response = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 2000,
      system: systemPrompt,
      tools,
      messages: currentMessages,
    });

    // ツール呼び出しがあるかチェック
    const toolUseBlocks = response.content.filter(block => block.type === 'tool_use');

    if (toolUseBlocks.length === 0) {
      // ツール呼び出しがなければ、テキストレスポンスを返す
      const textBlocks = response.content.filter(block => block.type === 'text');
      const content = textBlocks.map(block => block.type === 'text' ? block.text : '').join('\n');
      return { content, searchQuery };
    }

    // ツール呼び出しを処理
    const toolResults: { type: 'tool_result'; tool_use_id: string; content: string }[] = [];

    for (const toolUse of toolUseBlocks) {
      if (toolUse.type !== 'tool_use') continue;

      let result = '';

      if (toolUse.name === 'web_search') {
        const query = (toolUse.input as { query: string }).query;
        searchQuery = query; // 最後の検索クエリを保存
        console.log('AI requested research:', query);
        result = await executeWebSearch(query);
      } else if (toolUse.name === 'fetch_url') {
        const url = (toolUse.input as { url: string }).url;
        console.log('AI requested fetch URL:', url);
        result = await fetchUrlContent(url);
      }

      toolResults.push({
        type: 'tool_result',
        tool_use_id: toolUse.id,
        content: result,
      });
    }

    // メッセージ履歴を更新
    currentMessages = [
      ...currentMessages,
      { role: 'assistant' as const, content: response.content },
      { role: 'user' as const, content: toolResults },
    ];

    toolCallCount++;
  }

  // 最大回数に達した場合、最終的なテキストレスポンスを生成
  const finalResponse = await anthropic.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 2000,
    system: systemPrompt,
    messages: currentMessages,
  });

  const textBlocks = finalResponse.content.filter(block => block.type === 'text');
  const content = textBlocks.map(block => block.type === 'text' ? block.text : '').join('\n');
  return { content, searchQuery };
}

// Gemini APIで生成（実績、ファン化・共感）- Function Calling対応
async function generateWithGemini(
  messages: ChatMessage[],
  category: Category
): Promise<GenerateResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set');
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  // アプリ内のテンプレートを使用
  const template = getTemplateForCategory(category);

  // 現在の日時を取得
  const { full: currentDateTime } = getCurrentDateTime();

  const systemPrompt = `${SYSTEM_PROMPT}

────────────────
【現在の日時】
${currentDateTime}

【現在の状態】
カテゴリ「${getCategoryDisplayName(category)}」が選択済みです。
ステップ2（テーマ選択フェーズ）から開始してください。

【参考テンプレート】
${template}

────────────────
【Web検索について】
最新情報、ニュース、トレンド、統計データ、具体的な事実が必要な場合は、web_searchツールを使用してください。
【重要】現在は${currentDateTime}です。「最新」「今年」などを検索する場合は、必ずこの年月（${currentDateTime.split('年')[0]}年）を使用してください。`;

  // Tavily APIキーがある場合のみツールを有効化
  const tools: Tool[] | undefined = process.env.TAVILY_API_KEY
    ? [
      {
        functionDeclarations: [
          {
            name: 'web_search',
            description: `最新情報、ニュース、トレンド、統計データ、事実確認が必要な場合に使用します。【重要】現在は${currentDateTime}です。検索クエリには必ずこの年（${currentDateTime.split('年')[0]}年）を使用してください。`,
            parameters: {
              type: SchemaType.OBJECT,
              properties: {
                query: {
                  type: SchemaType.STRING,
                  description: `検索クエリ。現在は${currentDateTime}なので、最新情報を検索する場合は${currentDateTime.split('年')[0]}年を使うこと。`,
                },
              },
              required: ['query'],
            },
          },
        ],
      } as Tool,
    ]
    : undefined;

  const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    tools,
    systemInstruction: systemPrompt,
  });

  // Convert messages to Gemini format
  // フロントエンドから常にuserメッセージが先頭で送られてくる
  const history = messages.slice(0, -1).map(m => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }],
  }));

  const chat = model.startChat({
    history: history as { role: 'user' | 'model'; parts: { text: string }[] }[],
  });

  const lastMessage = messages[messages.length - 1];
  let result = await chat.sendMessage(lastMessage.content);

  // Function Callがある場合、検索を実行して再度生成
  let searchQuery: string | undefined;
  const functionCall = result.response.functionCalls()?.[0];
  if (functionCall && functionCall.name === 'web_search') {
    searchQuery = (functionCall.args as { query: string }).query;
    console.log('Gemini requested research:', searchQuery);

    const searchResult = await executeWebSearch(searchQuery);

    // 検索結果を返して再度生成
    result = await chat.sendMessage([
      {
        functionResponse: {
          name: 'web_search',
          response: { result: searchResult },
        },
      },
    ]);
  }

  return { content: result.response.text(), searchQuery };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, category } = body as {
      messages: ChatMessage[];
      category: Category;
    };

    if (!messages || !category) {
      return NextResponse.json(
        { error: 'messages and category are required' },
        { status: 400 }
      );
    }

    const categoryInfo = CATEGORIES.find(c => c.id === category);
    if (!categoryInfo) {
      return NextResponse.json(
        { error: 'Invalid category' },
        { status: 400 }
      );
    }

    let result: GenerateResult;

    // モデル分岐:
    // - ノウハウ, 教育, 大衆向け, ニュース → Claude
    // - 実績, ファン化・共感 → Gemini
    if (categoryInfo.model === 'claude') {
      result = await generateWithClaude(messages, category);
    } else {
      result = await generateWithGemini(messages, category);
    }

    return NextResponse.json({
      content: result.content,
      model: categoryInfo.model,
      searchQuery: result.searchQuery,
    });
  } catch (error) {
    console.error('Generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Generation failed' },
      { status: 500 }
    );
  }
}
