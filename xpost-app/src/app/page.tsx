'use client';

import { useState, useRef, useEffect, ReactNode } from 'react';
import { Category, CategoryInfo, Message, CATEGORIES } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';

// コードブロック用のコピーボタン付きコンポーネント
function CodeBlockWithCopy({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-2 not-prose">
      <pre className="bg-zinc-900 dark:bg-black rounded-lg p-4 overflow-x-auto text-sm text-zinc-100 whitespace-pre-wrap">
        {text}
      </pre>
      <button
        onClick={handleCopy}
        className="absolute top-2 right-2 p-1.5 rounded-md bg-zinc-700 hover:bg-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity"
        title={copied ? 'コピーしました' : 'コピー'}
      >
        {copied ? (
          <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-4 h-4 text-zinc-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        )}
      </button>
    </div>
  );
}

function CategorySelector({
  onSelect,
}: {
  onSelect: (category: Category) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8">
      <h1 className="text-3xl font-bold mb-2 text-center">X Post Creator</h1>
      <p className="text-zinc-500 mb-8 text-center">
        投稿カテゴリを選択してください
      </p>
      <div className="grid gap-4 w-full max-w-2xl">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelect(cat.id)}
            className="flex items-start gap-4 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all text-left"
          >
            <span className="text-3xl">{cat.icon}</span>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">{cat.name}</h2>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    cat.model === 'claude'
                      ? 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                  }`}
                >
                  {cat.model === 'claude' ? 'Claude' : 'Gemini'}
                </span>
              </div>
              <p className="text-sm text-zinc-500 mt-1">{cat.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ChatMessage({
  message,
  onRegenerate,
  onEdit,
  showActions = false,
  canEdit = false,
}: {
  message: Message;
  onRegenerate?: () => void;
  onEdit?: (newContent: string) => void;
  showActions?: boolean;
  canEdit?: boolean;
}) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [isEditing]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveEdit = () => {
    if (onEdit && editContent.trim()) {
      onEdit(editContent.trim());
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  return (
    <div
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} ${isUser && isEditing ? 'w-full' : ''}`}>
        {isUser && isEditing ? (
          // Edit mode
          <div className="w-full bg-zinc-800 rounded-2xl p-4">
            <textarea
              ref={textareaRef}
              value={editContent}
              onChange={(e) => {
                setEditContent(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = e.target.scrollHeight + 'px';
              }}
              className="w-full bg-transparent text-white text-sm resize-none focus:outline-none"
              style={{ minHeight: '60px' }}
            />
            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={handleCancelEdit}
                className="px-4 py-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
              >
                キャンセル
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={!editContent.trim()}
                className="px-4 py-1.5 text-sm bg-zinc-700 text-white rounded-lg hover:bg-zinc-600 disabled:opacity-50 transition-colors"
              >
                送信
              </button>
            </div>
          </div>
        ) : (
          <>
            <div
              className={`rounded-2xl ${
                isUser
                  ? 'bg-blue-600 text-white px-4 py-2'
                  : 'bg-zinc-100 dark:bg-zinc-800 px-4 py-3 max-w-[80%]'
              }`}
            >
              <div className={`text-sm ${isUser ? 'whitespace-pre-wrap' : 'prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 prose-pre:bg-transparent prose-pre:p-0 prose-code:before:content-none prose-code:after:content-none'}`}>
                {isUser ? (
                  message.content
                ) : (
                  <ReactMarkdown
                    remarkPlugins={[remarkBreaks]}
                    components={{
                      pre: ({ children }) => {
                        // childrenからテキストを抽出
                        const extractText = (node: React.ReactNode): string => {
                          if (typeof node === 'string') return node;
                          if (Array.isArray(node)) return node.map(extractText).join('');
                          if (node && typeof node === 'object' && 'props' in node) {
                            const element = node as React.ReactElement;
                            return extractText(element.props.children);
                          }
                          return '';
                        };
                        const text = extractText(children);
                        return <CodeBlockWithCopy text={text} />;
                      },
                      code: ({ children, className }) => {
                        // classNameがある場合はコードブロック内（preで処理済み）
                        if (className) {
                          return <>{children}</>;
                        }
                        // インラインコード
                        return <code className="bg-zinc-200 dark:bg-zinc-700 px-1 py-0.5 rounded text-sm">{children}</code>;
                      },
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                )}
              </div>
            </div>
            {/* Action buttons for user messages - edit only */}
            {isUser && canEdit && (
              <div className="flex items-center gap-1 mt-1 mr-1">
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  title="編集"
                >
                  <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              </div>
            )}
            {/* Action buttons for assistant messages */}
            {!isUser && showActions && (
              <div className="flex items-center gap-1 mt-1 ml-1">
                {/* Copy */}
                <button
                  onClick={handleCopy}
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                  title={copied ? 'コピーしました' : 'コピー'}
                >
                  {copied ? (
                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
                {/* Regenerate */}
                {onRegenerate && (
                  <button
                    onClick={onRegenerate}
                    className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                    title="再生成"
                  >
                    <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ChatInterface({
  category,
  onBack,
}: {
  category: CategoryInfo;
  onBack: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activityLog, setActivityLog] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // カテゴリ選択後、AIにテーマ候補を生成させる
    const initChat = async () => {
      setIsLoading(true);

      // 初期ユーザーメッセージ（履歴に含めるが非表示）
      const initUserMessage: Message = {
        id: 'init-user',
        role: 'user',
        content: '開始',
        timestamp: new Date(),
        hidden: true, // UIでは非表示
      };

      try {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: '開始' }],
            category: category.id,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const assistantMessage: Message = {
            id: 'init',
            role: 'assistant',
            content: data.content,
            timestamp: new Date(),
          };
          // 初期ユーザーメッセージも含めて履歴を保持
          setMessages([initUserMessage, assistantMessage]);
        } else {
          // フォールバック
          const greeting: Message = {
            id: 'greeting',
            role: 'assistant',
            content: `「${category.name}」カテゴリで投稿を作成します。\n\nどんなテーマで投稿を作りたいですか？`,
            timestamp: new Date(),
          };
          setMessages([initUserMessage, greeting]);
        }
      } catch {
        const greeting: Message = {
          id: 'greeting',
          role: 'assistant',
          content: `「${category.name}」カテゴリで投稿を作成します。\n\nどんなテーマで投稿を作りたいですか？`,
          timestamp: new Date(),
        };
        setMessages([initUserMessage, greeting]);
      } finally {
        setIsLoading(false);
      }
    };

    initChat();
  }, [category]);

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
      setActivityLog(null);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setActivityLog('生成中...');

    // Create new AbortController for this request
    abortControllerRef.current = new AbortController();

    try {
      const chatHistory = [...messages, userMessage].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatHistory,
          category: category.id,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate');
      }

      const data = await response.json();

      // 検索が実行された場合、ログを表示
      if (data.searchQuery) {
        setActivityLog(`🔍 検索しました: ${data.searchQuery}`);
        // 3秒後にログをクリア
        setTimeout(() => setActivityLog(null), 5000);
      } else {
        setActivityLog(null);
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // User cancelled - don't show error
        return;
      }
      console.error('Error:', error);
      setActivityLog(null);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `エラーが発生しました: ${error instanceof Error ? error.message : '不明なエラー'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // 再生成機能
  const regenerateLastMessage = async () => {
    if (isLoading || messages.length < 2) return;

    // 最後のアシスタントメッセージを削除
    const newMessages = messages.slice(0, -1);
    setMessages(newMessages);
    setIsLoading(true);
    setActivityLog('再生成中...');

    try {
      const chatHistory = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: chatHistory,
          category: category.id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate');
      }

      const data = await response.json();

      if (data.searchQuery) {
        setActivityLog(`🔍 検索しました: ${data.searchQuery}`);
        setTimeout(() => setActivityLog(null), 5000);
      } else {
        setActivityLog(null);
      }

      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: data.content,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      setActivityLog(null);
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: `エラーが発生しました: ${error instanceof Error ? error.message : '不明なエラー'}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="flex items-center gap-4 p-4 border-b border-zinc-200 dark:border-zinc-800">
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>
        <div className="flex items-center gap-2 flex-1">
          <span className="text-2xl">{category.icon}</span>
          <h1 className="font-semibold">{category.name}</h1>
          <span
            className={`text-xs px-2 py-0.5 rounded-full ${
              category.model === 'claude'
                ? 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300'
                : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
            }`}
          >
            {category.model === 'claude' ? 'Claude' : 'Gemini'}
          </span>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        {messages.filter(m => !m.hidden).map((message) => {
          const isAssistant = message.role === 'assistant';
          const isUserMessage = message.role === 'user';
          // 元のindexを取得（編集・再生成時に必要）
          const originalIndex = messages.findIndex(m => m.id === message.id);

          // 任意のアシスタントメッセージから再生成する関数
          const regenerateFromThis = async () => {
            if (isLoading) return;
            // このメッセージとそれ以降を削除して再生成
            const newMessages = messages.slice(0, originalIndex);
            setMessages(newMessages);
            setIsLoading(true);
            setActivityLog('再生成中...');

            try {
              const chatHistory = newMessages.map((m) => ({
                role: m.role,
                content: m.content,
              }));

              const response = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  messages: chatHistory,
                  category: category.id,
                }),
              });

              const data = await response.json();

              if (data.searchQuery) {
                setActivityLog(`検索: ${data.searchQuery}`);
                await new Promise(resolve => setTimeout(resolve, 1500));
                setActivityLog(null);
              }

              const assistantMessage: Message = {
                id: Date.now().toString(),
                role: 'assistant',
                content: data.content,
                timestamp: new Date(),
              };

              setMessages((prev) => [...prev, assistantMessage]);
            } catch (error) {
              console.error('Error:', error);
              setActivityLog(null);
            } finally {
              setIsLoading(false);
            }
          };

          return (
            <ChatMessage
              key={message.id}
              message={message}
              showActions={isAssistant && !isLoading}
              onRegenerate={isAssistant ? regenerateFromThis : undefined}
              canEdit={isUserMessage && !isLoading}
              onEdit={isUserMessage ? async (newContent: string) => {
                // メッセージを編集して、それ以降のメッセージを削除し、再送信
                const newMessages = messages.slice(0, originalIndex);
                const editedMessage: Message = {
                  ...message,
                  content: newContent,
                };
                setMessages([...newMessages, editedMessage]);

                // 編集したメッセージで再生成
                setIsLoading(true);
                setActivityLog('生成中...');
                abortControllerRef.current = new AbortController();

                try {
                  const chatHistory = [...newMessages, editedMessage].map((m) => ({
                    role: m.role,
                    content: m.content,
                  }));

                  const response = await fetch('/api/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      messages: chatHistory,
                      category: category.id,
                    }),
                    signal: abortControllerRef.current.signal,
                  });

                  if (!response.ok) {
                    const error = await response.json();
                    throw new Error(error.error || 'Failed to generate');
                  }

                  const data = await response.json();

                  if (data.searchQuery) {
                    setActivityLog(`🔍 検索しました: ${data.searchQuery}`);
                    setTimeout(() => setActivityLog(null), 5000);
                  } else {
                    setActivityLog(null);
                  }

                  const assistantMessage: Message = {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: data.content,
                    timestamp: new Date(),
                  };

                  setMessages((prev) => [...prev, assistantMessage]);
                } catch (error) {
                  if (error instanceof Error && error.name === 'AbortError') {
                    return;
                  }
                  console.error('Error:', error);
                  setActivityLog(null);
                } finally {
                  setIsLoading(false);
                  abortControllerRef.current = null;
                }
              } : undefined}
            />
          );
        })}
        {(isLoading || activityLog) && (
          <div className="flex justify-start mb-4">
            <div className="bg-zinc-100 dark:bg-zinc-800 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2">
                {isLoading && (
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" />
                    <span
                      className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.1s' }}
                    />
                    <span
                      className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0.2s' }}
                    />
                  </div>
                )}
                {activityLog && (
                  <span className="text-xs text-zinc-500">{activityLog}</span>
                )}
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-zinc-200 dark:border-zinc-800">
        <div className="relative">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              // テキスト量に応じて高さを調整
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
            onKeyDown={handleKeyDown}
            placeholder="メッセージを入力..."
            className="w-full resize-none rounded-3xl border border-zinc-200 dark:border-zinc-700 bg-transparent pl-4 pr-14 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600"
            rows={1}
            style={{ minHeight: '48px', maxHeight: '120px' }}
            disabled={isLoading}
          />
          <button
            onClick={isLoading ? stopGeneration : sendMessage}
            disabled={!isLoading && !input.trim()}
            className="absolute right-2 bottom-2 w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
          >
            {isLoading ? (
              // Stop icon
              <svg
                className="w-4 h-4 text-zinc-600 dark:text-zinc-300"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              // Send icon (up arrow)
              <svg
                className="w-5 h-5 text-zinc-600 dark:text-zinc-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 10l7-7m0 0l7 7m-7-7v18"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

    </div>
  );
}

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null
  );

  const categoryInfo = selectedCategory
    ? CATEGORIES.find((c) => c.id === selectedCategory)
    : null;

  if (!selectedCategory || !categoryInfo) {
    return <CategorySelector onSelect={setSelectedCategory} />;
  }

  return (
    <ChatInterface
      category={categoryInfo}
      onBack={() => setSelectedCategory(null)}
    />
  );
}
