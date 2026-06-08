import { useState, useRef, useEffect, useCallback } from 'react';
import Head from 'next/head';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  image?: string;
  timestamp: Date;
};

type Tab = 'chat' | 'plan' | 'photo' | 'prompts';

const QUICK_ACTIONS = [
  { label: '📅 План на 7 дней', prompt: 'Создай контент-план на 7 дней. Учитывай мои темы: материнство, ИИ, аптечная сеть, NISA DECOR. Для каждого дня: тема, формат, хук, текст, CTA, хэштеги.' },
  { label: '✍️ Пост на сегодня', prompt: 'Создай готовый пост для Instagram на сегодня. Выбери актуальную тему из моих направлений, напиши живой цепляющий текст.' },
  { label: '🎬 Reels-сценарий', prompt: 'Напиши сценарий для Reels 30–45 секунд. Тема на твой выбор из моих направлений. Включи: хук первые 3 сек, действия в кадре, текст на экране, финальный CTA.' },
  { label: '📱 Идеи сторис', prompt: 'Придумай 5 идей для сторис на эту неделю. Разные форматы: опрос, за кадром, советы, личное, продукт.' },
  { label: '🧵 Threads пост', prompt: 'Напиши 3 варианта поста для Threads: короткий вирусный, экспертный и личный.' },
  { label: '🎯 Промпты Midjourney', prompt: 'Создай 3 промпта для Midjourney для моего Instagram. Стиль: soft luxury, warm cinematic, natural light. Для сторис формата 9:16.' },
];

const PHOTO_TEXTS = [
  'этот момент навсегда',
  'утро, которое я люблю',
  'медленно. осознанно.',
  'жизнь без фильтров',
  'здесь и сейчас',
  'моя сила — в тишине',
  'строю своё каждый день',
  'мама. директор. человек.',
];

const FONT_OPTIONS = [
  { name: 'Cormorant', family: "'Cormorant Garamond', serif" },
  { name: 'DM Sans', family: "'DM Sans', sans-serif" },
  { name: 'Georgia', family: 'Georgia, serif' },
];

const COLOR_OPTIONS = ['#FFFFFF', '#F7F4EF', '#3D2B1F', '#2A7B6F', '#C9A84C', '#000000'];

export default function Home() {
  const [tab, setTab] = useState<Tab>('chat');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: 'Привет, Акбала! 👋\n\nЯ MUSE — твой персональный контент-агент. Помогаю создавать контент для Instagram, Threads и TikTok.\n\nЧто сделаем сегодня?',
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [overlayImage, setOverlayImage] = useState<string | null>(null);
  const [overlayText, setOverlayText] = useState('моя сила — в тишине');
  const [overlayFont, setOverlayFont] = useState(FONT_OPTIONS[0]);
  const [overlayColor, setOverlayColor] = useState('#FFFFFF');
  const [overlaySize, setOverlaySize] = useState(28);
  const [overlayY, setOverlayY] = useState(75);
  const [overlayAlign, setOverlayAlign] = useState<'left' | 'center' | 'right'>('center');
  const [photoAnalysis, setPhotoAnalysis] = useState('');
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const overlayFileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (text?: string, img?: string) => {
    const msgText = text || input.trim();
    if (!msgText && !img) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: msgText,
      image: img || uploadedImage || undefined,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setUploadedImage(null);
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          image: img || userMsg.image || null,
        }),
      });

      const data = await res.json();
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.text || 'Произошла ошибка. Попробуй ещё раз.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Ошибка соединения. Проверь интернет и попробуй снова.',
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setUploadedImage(result);
      setTab('chat');
    };
    reader.readAsDataURL(file);
  };

  const handleOverlayUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setOverlayImage(ev.target?.result as string);
      setPhotoAnalysis('');
    };
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async () => {
    if (!overlayImage) return;
    setAnalyzingPhoto(true);
    setTab('chat');
    await sendMessage('Посмотри на это фото и предложи тексты для сторис и подписи для поста. Опиши атмосферу кадра.', overlayImage);
    setAnalyzingPhoto(false);
    setTab('photo');
  };

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !overlayImage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      // 9:16 portrait
      const targetW = canvas.width;
      const targetH = canvas.height;

      ctx.clearRect(0, 0, targetW, targetH);
      
      // Draw image cover
      const imgRatio = img.width / img.height;
      const canvasRatio = targetW / targetH;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (imgRatio > canvasRatio) {
        sw = img.height * canvasRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / canvasRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

      // Subtle gradient overlay for text readability
      const grad = ctx.createLinearGradient(0, targetH * 0.5, 0, targetH);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, targetW, targetH);

      // Draw text
      const yPos = targetH * (overlayY / 100);
      ctx.font = `300 ${overlaySize}px ${overlayFont.family}`;
      ctx.fillStyle = overlayColor;
      ctx.textAlign = overlayAlign;
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowBlur = 8;

      const xPos = overlayAlign === 'left' ? 32 : overlayAlign === 'right' ? targetW - 32 : targetW / 2;
      
      // Word wrap
      const words = overlayText.split(' ');
      const maxWidth = targetW - 64;
      let line = '';
      const lines: string[] = [];
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      lines.push(line);
      
      const lineH = overlaySize * 1.3;
      const totalH = lines.length * lineH;
      const startY = yPos - totalH / 2;
      lines.forEach((l, i) => {
        ctx.fillText(l, xPos, startY + i * lineH);
      });
    };
    img.src = overlayImage;
  }, [overlayImage, overlayText, overlayFont, overlayColor, overlaySize, overlayY, overlayAlign]);

  useEffect(() => { drawCanvas(); }, [drawCanvas]);

  const downloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'stories.jpg';
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.click();
  };

  const formatMessage = (text: string) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs font-mono overflow-x-auto my-2 whitespace-pre-wrap">$1</pre>')
      .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1 rounded text-xs font-mono">$1</code>')
      .replace(/\n/g, '<br>');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const adjustTextarea = () => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
    }
  };

  return (
    <>
      <Head>
        <title>MUSE — Контент-агент</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content="Твой персональный AI контент-агент для Instagram" />
      </Head>

      <div style={{ maxWidth: 480, margin: '0 auto', height: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--cream)' }}>
        
        {/* Header */}
        <div style={{ 
          padding: '14px 20px 10px', 
          background: 'var(--cream)',
          borderBottom: '1px solid var(--sand)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 10,
        }}>
          <div>
            <div className="font-display" style={{ fontSize: 22, fontWeight: 400, letterSpacing: '-0.02em', color: 'var(--espresso)' }}>
              MUSE
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              контент-агент
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              onClick={() => fileInputRef.current?.click()}
              style={{ width: 38, height: 38, borderRadius: '50%', border: '1px solid var(--sand)', background: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 16 }}
              title="Прикрепить фото"
            >📎</button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--sand)', background: 'var(--cream)', padding: '0 4px' }}>
          {([
            { id: 'chat', label: '💬 Чат' },
            { id: 'plan', label: '📅 Быстро' },
            { id: 'photo', label: '🖼 Фото' },
            { id: 'prompts', label: '✨ Промпты' },
          ] as { id: Tab; label: string }[]).map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                flex: 1, padding: '10px 4px', border: 'none', background: 'transparent',
                fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
                color: tab === t.id ? 'var(--espresso)' : 'var(--text-muted)',
                borderBottom: tab === t.id ? '2px solid var(--espresso)' : '2px solid transparent',
                fontWeight: tab === t.id ? 500 : 400,
                transition: 'all 0.15s',
              }}
            >{t.label}</button>
          ))}
        </div>

        {/* Chat Tab */}
        {tab === 'chat' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px 8px' }}>
              {messages.map(m => (
                <div key={m.id} className="fade-up" style={{ marginBottom: 16, display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  {m.image && (
                    <img src={m.image} alt="" style={{ width: 160, height: 200, objectFit: 'cover', borderRadius: 12, marginBottom: 6, alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start' }} />
                  )}
                  <div 
                    className={m.role === 'user' ? 'bubble-user' : 'bubble-agent'}
                    style={{ maxWidth: '85%', padding: '10px 14px', fontSize: 14, lineHeight: 1.6 }}
                    dangerouslySetInnerHTML={{ __html: formatMessage(m.content) }}
                  />
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, padding: '0 4px' }}>
                    {m.timestamp.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}

              {loading && (
                <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div className="bubble-agent" style={{ padding: '12px 16px' }}>
                    <span className="dot" /><span className="dot" /><span className="dot" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Upload preview */}
            {uploadedImage && (
              <div style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <img src={uploadedImage} alt="" style={{ width: 48, height: 60, objectFit: 'cover', borderRadius: 8 }} />
                <span style={{ fontSize: 12, color: 'var(--text-muted)', flex: 1 }}>Фото прикреплено</span>
                <button onClick={() => setUploadedImage(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--text-muted)' }}>✕</button>
              </div>
            )}

            {/* Input */}
            <div className="safe-bottom" style={{ padding: '8px 12px 12px', background: 'var(--cream)', borderTop: '1px solid var(--sand)' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', background: 'white', borderRadius: 24, border: '1px solid var(--sand)', padding: '6px 6px 6px 14px' }}>
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={e => { setInput(e.target.value); adjustTextarea(); }}
                  onKeyDown={handleKeyDown}
                  placeholder="Написать агенту..."
                  rows={1}
                  style={{ 
                    flex: 1, border: 'none', outline: 'none', resize: 'none', 
                    fontSize: 15, background: 'transparent', fontFamily: 'inherit',
                    color: 'var(--text)', lineHeight: 1.5, padding: '2px 0',
                    minHeight: 24,
                  }}
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={loading || (!input.trim() && !uploadedImage)}
                  style={{
                    width: 36, height: 36, borderRadius: '50%', border: 'none',
                    background: loading || (!input.trim() && !uploadedImage) ? 'var(--sand)' : 'var(--espresso)',
                    color: 'white', cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 16, flexShrink: 0, transition: 'background 0.15s',
                  }}
                >↑</button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions Tab */}
        {tab === 'plan' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.5 }}>
              Нажми — и агент сразу создаст контент. Результат появится во вкладке Чат.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {QUICK_ACTIONS.map((a, i) => (
                <button
                  key={i}
                  onClick={() => { setTab('chat'); sendMessage(a.prompt); }}
                  style={{
                    textAlign: 'left', padding: '14px 16px',
                    background: 'white', border: '1px solid var(--sand)',
                    borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit',
                    fontSize: 14, color: 'var(--text)', lineHeight: 1.4,
                    transition: 'all 0.15s',
                  }}
                  onMouseDown={e => (e.currentTarget.style.background = 'var(--teal-light)')}
                  onMouseUp={e => (e.currentTarget.style.background = 'white')}
                >
                  {a.label}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Быстрые тексты для сторис
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {PHOTO_TEXTS.map((t, i) => (
                  <button
                    key={i}
                    onClick={() => { setTab('chat'); sendMessage(`Разверни эту фразу в текст для сторис: "${t}". Дай 3 варианта.`); }}
                    style={{
                      padding: '8px 14px', border: '1px solid var(--clay)',
                      borderRadius: 20, background: 'white', cursor: 'pointer',
                      fontSize: 13, color: 'var(--terra)', fontFamily: 'inherit',
                    }}
                  >{t}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Photo Overlay Tab */}
        {tab === 'photo' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {!overlayImage ? (
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                  Загрузи фото — добавлю текст и проанализирую для постов
                </div>
                <button
                  onClick={() => overlayFileRef.current?.click()}
                  style={{
                    width: '100%', aspectRatio: '4/5', border: '2px dashed var(--sand)',
                    borderRadius: 16, background: 'white', cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    gap: 12, color: 'var(--text-muted)', fontSize: 14,
                  }}
                >
                  <span style={{ fontSize: 40 }}>🖼</span>
                  <span>Нажми, чтобы выбрать фото</span>
                  <span style={{ fontSize: 12 }}>JPG, PNG до 10 МБ</span>
                </button>
                <input ref={overlayFileRef} type="file" accept="image/*" onChange={handleOverlayUpload} style={{ display: 'none' }} />
              </div>
            ) : (
              <div>
                {/* Canvas preview */}
                <div style={{ position: 'relative', marginBottom: 16, borderRadius: 16, overflow: 'hidden', background: '#000' }}>
                  <canvas
                    ref={canvasRef}
                    width={540}
                    height={960}
                    style={{ width: '100%', display: 'block', borderRadius: 16 }}
                  />
                </div>

                {/* Controls */}
                <div style={{ background: 'white', borderRadius: 16, padding: 16, border: '1px solid var(--sand)', marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Текст на фото</div>
                  
                  <textarea
                    value={overlayText}
                    onChange={e => setOverlayText(e.target.value)}
                    rows={2}
                    style={{ width: '100%', border: '1px solid var(--sand)', borderRadius: 10, padding: '10px 12px', fontSize: 14, fontFamily: 'inherit', resize: 'none', outline: 'none', marginBottom: 12, background: 'var(--cream)' }}
                  />

                  <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
                    {PHOTO_TEXTS.slice(0, 5).map((t, i) => (
                      <button key={i} onClick={() => setOverlayText(t)} style={{ padding: '5px 10px', border: '1px solid var(--sand)', borderRadius: 12, background: 'transparent', fontSize: 11, cursor: 'pointer', color: 'var(--terra)', fontFamily: 'inherit' }}>{t}</button>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Шрифт</div>
                      <select
                        value={overlayFont.name}
                        onChange={e => setOverlayFont(FONT_OPTIONS.find(f => f.name === e.target.value) || FONT_OPTIONS[0])}
                        style={{ width: '100%', padding: '8px 10px', border: '1px solid var(--sand)', borderRadius: 8, fontSize: 13, background: 'var(--cream)', fontFamily: 'inherit', outline: 'none' }}
                      >
                        {FONT_OPTIONS.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Выравнивание</div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {(['left', 'center', 'right'] as const).map(a => (
                          <button key={a} onClick={() => setOverlayAlign(a)} style={{ flex: 1, padding: '8px 0', border: '1px solid var(--sand)', borderRadius: 8, background: overlayAlign === a ? 'var(--espresso)' : 'var(--cream)', color: overlayAlign === a ? 'white' : 'var(--text-muted)', fontSize: 14, cursor: 'pointer' }}>
                            {a === 'left' ? '⬅' : a === 'center' ? '⬛' : '➡'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Цвет текста</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {COLOR_OPTIONS.map(c => (
                        <button key={c} onClick={() => setOverlayColor(c)} style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: overlayColor === c ? '3px solid var(--teal)' : '1px solid var(--sand)', cursor: 'pointer' }} />
                      ))}
                    </div>
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Размер: {overlaySize}px</div>
                    <input type="range" min={16} max={60} value={overlaySize} onChange={e => setOverlaySize(+e.target.value)} style={{ width: '100%' }} />
                  </div>

                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Позиция: {overlayY}%</div>
                    <input type="range" min={20} max={90} value={overlayY} onChange={e => setOverlayY(+e.target.value)} style={{ width: '100%' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <button
                    onClick={analyzePhoto}
                    disabled={analyzingPhoto}
                    style={{ flex: 1, padding: '12px 0', background: 'var(--teal)', color: 'white', border: 'none', borderRadius: 12, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    {analyzingPhoto ? '...' : '🤖 Анализ AI'}
                  </button>
                  <button
                    onClick={downloadCanvas}
                    style={{ flex: 1, padding: '12px 0', background: 'var(--espresso)', color: 'white', border: 'none', borderRadius: 12, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    ⬇️ Скачать
                  </button>
                </div>

                <button
                  onClick={() => { setOverlayImage(null); setPhotoAnalysis(''); }}
                  style={{ width: '100%', padding: '10px 0', background: 'transparent', border: '1px solid var(--sand)', borderRadius: 12, fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Загрузить другое фото
                </button>
              </div>
            )}
            <input ref={overlayFileRef} type="file" accept="image/*" onChange={handleOverlayUpload} style={{ display: 'none' }} />
          </div>
        )}

        {/* Prompts Tab */}
        {tab === 'prompts' && (
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Готовые промпты для генерации изображений в твоём стиле
            </div>
            
            {[
              {
                title: '📸 Сторис — утро руководителя',
                tool: 'Midjourney',
                prompt: 'Cinematic morning scene, Kazakh woman in her late 30s, dark hair, natural face, sitting at minimal desk, warm golden light from window, steam from coffee cup, film grain, 9:16 ratio, soft luxury, editorial lifestyle photography, muted warm tones --ar 9:16 --style raw --v 6'
              },
              {
                title: '🌿 Пост — NISA DECOR',
                tool: 'Midjourney',
                prompt: 'Minimal flat lay, handmade ceramic vase with dried pampas grass, warm cream background, golden hour side light, Kazakhstan home interior, natural textures, editorial product photography, film grain --ar 4:5 --style raw'
              },
              {
                title: '💻 Пост — ИИ и работа',
                tool: 'Ideogram',
                prompt: 'Clean minimal desk flatlay, laptop with glowing screen, notebook with pen, coffee cup, soft teal and cream tones. No people. Editorial lifestyle. Soft shadows. Film grain texture. Text space at top.'
              },
              {
                title: '👶 Сторис — мама и дети',
                tool: 'Flux',
                prompt: 'Soft lifestyle photography, mother and children in cozy home interior, warm morning light, natural textures, genuine candid moment, not posed, warm earthy tones, depth of field, film look, Kazakhstan aesthetic'
              },
              {
                title: '🌅 Пост — лайфстайл',
                tool: 'Midjourney',
                prompt: 'Soft luxury lifestyle, female hands holding ceramic mug, sunlight through sheer curtains, warm morning atmosphere, slow living aesthetic, natural home interior, Kazakh cultural elements, film grain, 4:5 --ar 4:5 --style raw'
              },
              {
                title: '💼 Сторис — бизнес',
                tool: 'Recraft',
                prompt: 'Professional yet warm workspace, minimal desk setup, documents and laptop, teal accent color, soft natural light from window, clean modern interior, Kazakhstan professional aesthetic, 9:16 portrait format'
              },
            ].map((p, i) => (
              <div key={i} style={{ background: 'white', border: '1px solid var(--sand)', borderRadius: 14, padding: 14, marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--espresso)' }}>{p.title}</div>
                  <span style={{ fontSize: 11, padding: '3px 8px', background: 'var(--teal-light)', color: 'var(--teal)', borderRadius: 8, fontWeight: 500 }}>{p.tool}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6, fontFamily: 'monospace', background: 'var(--cream)', padding: '10px 12px', borderRadius: 8, marginBottom: 10 }}>
                  {p.prompt}
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(p.prompt);
                    const btn = document.getElementById(`copy-${i}`);
                    if (btn) { btn.textContent = '✓ Скопировано'; setTimeout(() => { btn.textContent = 'Копировать'; }, 2000); }
                  }}
                  id={`copy-${i}`}
                  style={{ width: '100%', padding: '9px 0', background: 'var(--cream)', border: '1px solid var(--sand)', borderRadius: 10, fontSize: 13, color: 'var(--terra)', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Копировать
                </button>
              </div>
            ))}

            <button
              onClick={() => { setTab('chat'); sendMessage('Создай 5 новых промптов для Midjourney в моём стиле soft luxury, warm cinematic. Разные сюжеты для Instagram.'); }}
              style={{ width: '100%', padding: '13px 0', background: 'var(--espresso)', color: 'white', border: 'none', borderRadius: 14, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', marginTop: 4 }}
            >
              ✨ Сгенерировать новые промпты
            </button>
          </div>
        )}

      </div>
    </>
  );
}
