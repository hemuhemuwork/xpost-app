# X Post Creator

X（旧Twitter）の投稿を自動生成するWebアプリケーションです。

## 機能

- **6つのカテゴリ**から投稿タイプを選択
  - ノウハウ（Claude）
  - 実績（Gemini）
  - ファン化・共感（Gemini）
  - 教育（Claude）
  - 大衆向け（Claude）
  - ニュース（Claude）

- **対話形式**でテーマ→1行目→本文を段階的に生成
- **Web検索機能**で最新情報を反映（Tavily API）
- **コードブロック**で投稿本文を表示、ワンクリックコピー
- **スレッド形式**の複数投稿にも対応

## 技術スタック

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- Claude API (Anthropic)
- Gemini API (Google)
- Tavily Research API

## セットアップ

### 1. リポジトリをクローン

```bash
git clone https://github.com/your-username/xpost-app.git
cd xpost-app
```

### 2. 依存関係をインストール

```bash
npm install
```

### 3. 環境変数を設定

`.env.example`をコピーして`.env.local`を作成し、APIキーを設定：

```bash
cp .env.example .env.local
```

必要なAPIキー：
- `ANTHROPIC_API_KEY` - [Anthropic Console](https://console.anthropic.com/)から取得
- `GEMINI_API_KEY` - [Google AI Studio](https://aistudio.google.com/)から取得
- `TAVILY_API_KEY` - [Tavily](https://tavily.com/)から取得（オプション）

### 4. 開発サーバーを起動

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開く

## 使い方

1. カテゴリを選択
2. AIの質問に答えてテーマを決定
3. テーマ候補から選択
4. 1行目候補から選択
5. 生成された投稿をコピーして使用

## デプロイ

Vercelへのデプロイが最も簡単です：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/xpost-app)

環境変数をVercelのダッシュボードで設定してください。

## ライセンス

MIT
