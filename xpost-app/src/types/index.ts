export type Category =
  | 'knowhow'       // ノウハウ
  | 'achievement'   // 実績
  | 'fanbuilding'   // ファン化・共感
  | 'education'     // 教育
  | 'mass'          // 大衆向け
  | 'news';         // ニュース

export type AIModel = 'claude' | 'gemini';

export interface CategoryInfo {
  id: Category;
  name: string;
  description: string;
  model: AIModel;
  icon: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  hidden?: boolean; // UIでは非表示だが履歴には含める
}

export interface ChatState {
  category: Category | null;
  messages: Message[];
  isLoading: boolean;
  generatedPost: string | null;
}

export interface SearchResult {
  title: string;
  url: string;
  content: string;
}

export interface SearchResponse {
  answer: string;
  results: SearchResult[];
}

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'knowhow',
    name: 'ノウハウ',
    description: '相手に"できるようになる"情報を渡す投稿。具体的なやり方・コツ・手順・Tipsなどを提示して価値提供する。',
    model: 'claude',
    icon: '💡',
  },
  {
    id: 'achievement',
    name: '実績',
    description: '成果・数値・事例・ビフォーアフターで信頼と権威を積み上げる投稿。「この人に頼めば結果が出る」と思わせる役割。',
    model: 'gemini',
    icon: '🏆',
  },
  {
    id: 'fanbuilding',
    name: 'ファン化・共感',
    description: '価値観・ストーリー・人柄を伝え、共感や親近感を作る投稿。読者があなたに感情的に惹かれる状態をつくる。',
    model: 'gemini',
    icon: '❤️',
  },
  {
    id: 'education',
    name: '教育',
    description: '相手を理解段階に応じて"育てる"投稿。必要性・問題意識・選び方の基準・判断軸などを示して、購入やファン化へ進むための認知レベルを引き上げる役割。',
    model: 'claude',
    icon: '📚',
  },
  {
    id: 'mass',
    name: '大衆向け',
    description: '専門外の人でも興味を持つ話題・トレンド・身近なネタを扱い、広い層にリーチするための投稿。潜在層まで巻き込む役割。',
    model: 'claude',
    icon: '🌍',
  },
  {
    id: 'news',
    name: 'ニュース',
    description: '最新ニュースやトレンドを速報的に伝える投稿。衝撃点を冒頭に置き、疑問形や呼びかけで締めてエンゲージメントを高める。',
    model: 'claude',
    icon: '📰',
  },
];
