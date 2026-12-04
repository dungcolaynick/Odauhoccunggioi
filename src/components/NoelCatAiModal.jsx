import { memo, useEffect, useRef, useState } from 'react';
import { X, Send, Sparkles, KeyRound, Trash2, BookOpen, AlertCircle, Check } from 'lucide-react';
import MathText from './MathText';
import {
  askNoelCatAi,
  getSavedGeminiKey,
  saveLocalGeminiKey,
  hasEnvGeminiKey,
} from '../utils/catAiService';

function NoelCatAiModal({
  open,
  onClose,
  currentQuestion = null,
  subjectName = '',
  isExamLocked = false,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState(() => getSavedGeminiKey());
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [keyDraft, setKeyDraft] = useState(() => getSavedGeminiKey());
  const [keySavedToast, setKeySavedToast] = useState(false);
  const [warningMsg, setWarningMsg] = useState('');
  const scrollEndRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    if (messages.length === 0) {
      const greeting = currentQuestion
        ? `Meow~ Chào bạn! Mèo thấy bạn đang xem **Câu ${currentQuestion.number}**${subjectName ? ` (${subjectName})` : ''}. Bấm nhanh nút gợi ý bên dưới hoặc gõ chỗ bạn chưa hiểu để Mèo giải thích từng bước nhé! 🐾`
        : 'Meow~ Chào bạn! Mèo Cây Thông Nô Ân là gia sư AI đại cương Bách Khoa của bạn nè! Bạn đang bí bài Giải tích 1, Đại số tuyến tính, Vật lý 1 hay Anh văn 1 thì cứ hỏi Mèo nha! 🎄🐾';
      setMessages([{ id: 'welcome', role: 'assistant', text: greeting }]);
    }
  }, [open, currentQuestion?.uid]);

  useEffect(() => {
    if (scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  if (!open) return null;

  const isGeminiActive = Boolean(apiKey);

  const handleSend = async (customText = null) => {
    const textToSend = String(customText ?? input).trim();
    if (!textToSend || loading) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: textToSend };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (customText === null) setInput('');
    setLoading(true);
    setWarningMsg('');

    const res = await askNoelCatAi({
      prompt: textToSend,
      history: nextHistory,
      questionContext: currentQuestion,
      subjectName,
      isExamLocked,
      apiKey,
    });

    setLoading(false);
    if (res.warning) setWarningMsg(res.warning);
    setMessages((prev) => [
      ...prev,
      {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: res.text || 'Meow~ Mèo chưa nghe rõ, bạn hỏi lại giúp Mèo nhé!',
        mode: res.mode,
      },
    ]);
  };

  const handleSaveKey = (e) => {
    e.preventDefault();
    const clean = keyDraft.trim();
    saveLocalGeminiKey(clean);
    setApiKey(clean);
    setShowKeyBox(false);
    setKeySavedToast(true);
    setTimeout(() => setKeySavedToast(false), 2600);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: 'assistant',
        text: currentQuestion
          ? `Meow~ Đã làm mới cuộc trò chuyện! Bạn muốn Mèo giải thích phần nào của **Câu ${currentQuestion.number}** nè?`
          : 'Meow~ Đã làm mới cuộc trò chuyện! Hỏi Mèo bài tập hoặc công thức bạn đang cần nhé! 🐾',
      },
    ]);
    setWarningMsg('');
  };

  const quickPrompts = currentQuestion
    ? isExamLocked
      ? [
          'Nhắc mình công thức tổng quát liên quan dạng này',
          'Gợi ý hướng tư duy (không lộ đáp án)',
          'Các lỗi hay nhầm ở dạng bài này?',
        ]
      : [
          'Giải thích Câu này thật dễ hiểu từng bước',
          'Tại sao chọn đáp án này?',
          'Cho mình công thức cần nhớ của dạng này',
          'Chỉ ra lỗi hay nhầm ở bài này',
        ]
    : [
        'Tóm tắt công thức PTVP cấp 2',
        'Công thức tích phân & ứng dụng hình học',
        'Cách tìm trị riêng & chéo hóa ma trận',
        'Công thức trọng tâm Vật lý 1',
      ];

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center bg-[#142018]/75 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#F4EFE2] shadow-[8px_8px_0px_#1E3528]"
      >
        {/* Header phẳng Cộng Cà Phê */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#1E3528] bg-[#1E3528] px-4 py-3 text-[#FAF7F0] sm:px-5">
          <div className="flex items-center gap-3">
            <img
              src="/images/noel/cat-mascot.png"
              alt="Mèo Nô Ân AI"
              className="h-11 w-11 shrink-0 rounded-xl border-2 border-[#F6CE46] bg-[#FAF7F0] object-contain p-0.5"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold uppercase tracking-wider sm:text-lg">
                  Gia Sư Mèo Nô Ân AI
                </h2>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                    isGeminiActive
                      ? 'bg-[#F6CE46] text-[#1E3528]'
                      : 'bg-[#4A5D23] text-[#FAF7F0]'
                  }`}
                >
                  {isGeminiActive ? 'Gemini 2.5 AI' : 'Gia sư cục bộ'}
                </span>
              </div>
              <p className="text-[11px] text-[#D5C7A9]">
                Giải thích từng bước bài khó bằng công thức toán chuẩn KaTeX
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!hasEnvGeminiKey() && (
              <button
                type="button"
                onClick={() => setShowKeyBox((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                  showKeyBox || isGeminiActive
                    ? 'border-[#F6CE46] bg-[#F6CE46] text-[#1E3528]'
                    : 'border-[#4A5D23] bg-[#294636] text-[#FAF7F0] hover:bg-[#4A5D23]'
                }`}
                title="Gắn Gemini API Key miễn phí để AI giải tự do mọi bài tập"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isGeminiActive ? 'Đổi Key' : 'Cài Key AI'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClearChat}
              className="rounded-lg border border-[#4A5D23] bg-[#294636] p-1.5 text-[#FAF7F0] transition hover:bg-[#4A5D23]"
              title="Làm mới cuộc trò chuyện"
              aria-label="Làm mới cuộc trò chuyện"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#4A5D23] bg-[#294636] p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
              aria-label="Đóng Gia sư Mèo AI"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Thanh cài đặt Gemini API Key (ẩn/hiện khi bấm nút 🔑) */}
        {showKeyBox && (
          <form
            onSubmit={handleSaveKey}
            className="shrink-0 space-y-2 border-b-2 border-[#1E3528] bg-[#F6E7C1] px-4 py-3 text-xs text-[#1E3528]"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <strong className="uppercase tracking-wide">Gắn Gemini API Key (miễn phí từ Google AI Studio)</strong>
              <span className="text-[11px] text-[#5C6352]">Chỉ lưu cục bộ trên trình duyệt của bạn</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="Dán khóa AIza... (để trống rồi Lưu để gỡ)"
                className="min-w-[200px] flex-1 rounded-lg border-2 border-[#1E3528] bg-white px-3 py-1.5 text-xs font-mono text-[#1E3528] outline-none"
              />
              <button
                type="submit"
                className="rounded-lg border-2 border-[#1E3528] bg-[#2E5A36] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F0] hover:bg-[#1E3528]"
              >
                Lưu Key
              </button>
            </div>
          </form>
        )}

        {keySavedToast && (
          <div className="flex shrink-0 items-center gap-1.5 border-b border-[#B8C79C] bg-[#E5ECD8] px-4 py-1.5 text-xs font-bold text-[#2E5A36]">
            <Check className="h-3.5 w-3.5" />
            <span>{apiKey ? 'Đã kích hoạt chế độ Gemini 2.5 AI!' : 'Đã chuyển về chế độ Gia sư cục bộ.'}</span>
          </div>
        )}

        {/* Thanh ngữ cảnh câu hỏi đang xem */}
        {currentQuestion && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#D5C7A9] bg-[#EAE1CE] px-4 py-2 text-xs text-[#1E3528]">
            <div className="flex min-w-0 items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#A61C1C]" />
              <span className="truncate font-bold">
                Đang gắn ngữ cảnh: Câu {currentQuestion.number}
                {subjectName ? ` — ${subjectName}` : ''}
                {isExamLocked ? ' (Đang Thi thử — ẩn đáp án)' : ''}
              </span>
            </div>
          </div>
        )}

        {warningMsg && (
          <div className="flex shrink-0 items-center gap-1.5 border-b border-[#D9A3A3] bg-[#F8E2E2] px-4 py-1.5 text-[11px] font-bold text-[#A61C1C]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{warningMsg}</span>
          </div>
        )}

        {/* Khung tin nhắn chat */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <img
                    src="/images/noel/cat-mascot.png"
                    alt="Mèo AI"
                    className="mt-0.5 h-8 w-8 shrink-0 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] object-contain p-0.5"
                  />
                )}
                <div
                  className={`max-w-[85%] rounded-2xl border-2 px-3.5 py-2.5 text-xs leading-relaxed sm:text-[13.5px] ${
                    isUser
                      ? 'border-[#1E3528] bg-[#1E3528] font-semibold text-[#FAF7F0]'
                      : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1F241D] shadow-[3px_3px_0px_#D5C7A9]'
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <div className="overflow-x-auto overflow-y-hidden">
                      <MathText text={msg.text} multiline />
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex items-start gap-2.5">
              <img
                src="/images/noel/cat-mascot.png"
                alt="Mèo AI"
                className="h-8 w-8 shrink-0 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] object-contain p-0.5"
              />
              <div className="rounded-2xl border-2 border-[#C8B99B] bg-[#FAF7F0] px-3.5 py-2.5 text-xs font-bold text-[#5C6352]">
                Mèo đang suy nghĩ và nháp bài... 🐾
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Các câu hỏi gợi ý nhanh 1 chạm */}
        <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-[#D5C7A9] bg-[#EFE8D5] px-4 py-2">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              disabled={loading}
              onClick={() => handleSend(qp)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C8B99B] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-bold text-[#1E3528] transition hover:border-[#1E3528] hover:bg-[#EAE1CE] disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3 text-[#A61C1C]" />
              <span>{qp}</span>
            </button>
          ))}
        </div>

        {/* Ô nhập câu hỏi */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex shrink-0 items-center gap-2 border-t-2 border-[#1E3528] bg-[#FAF7F0] px-4 py-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Nhập bài toán hoặc chỗ bạn chưa hiểu để hỏi Mèo Nô Ân AI..."
            className="flex-1 rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2 text-xs font-medium text-[#1F241D] outline-none focus:border-[#1E3528] sm:text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#8E1616] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Hỏi Mèo</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default memo(NoelCatAiModal);
