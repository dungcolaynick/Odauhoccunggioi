const GEMINI_KEY_STORAGE = 'odauhoccunggioi_gemini_api_key_v1';

export function getSavedGeminiKey() {
  const envKey = String(import.meta.env.VITE_GEMINI_API_KEY || '').trim();
  if (envKey) return envKey;
  try {
    return String(localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  } catch {
    return '';
  }
}

export function saveLocalGeminiKey(key) {
  try {
    const clean = String(key || '').trim();
    if (!clean) {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    } else {
      localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    }
  } catch {
    // Ignore
  }
}

export function hasEnvGeminiKey() {
  return Boolean(String(import.meta.env.VITE_GEMINI_API_KEY || '').trim());
}

// Kho kiến thức & công thức nhanh Bách Khoa dùng cho chế độ Gia sư cục bộ (khi chưa gắn API Key)
const BUILTIN_TOPICS = [
  {
    keywords: ['vi phân', 'ptvp', 'cấp 2', 'đặc trưng', 'nghiệm riêng', 'y\'\''],
    title: 'Phương trình vi phân tuyến tính cấp 2',
    answer: `Meow~ Mèo tóm tắt cách giải **PTVP tuyến tính cấp 2 hệ số hằng** $y'' + py' + qy = f(x)$ nhé:

1. **Bước 1 — Giải phương trình thuần nhất** $k^2 + pk + q = 0$:
   - Nếu $\\Delta > 0$ (2 nghiệm thực $k_1, k_2$): $y_0 = C_1 e^{k_1 x} + C_2 e^{k_2 x}$
   - Nếu $\\Delta = 0$ (nghiệm kép $k$): $y_0 = (C_1 + C_2 x)e^{kx}$
   - Nếu $\\Delta < 0$ ($k = \\alpha \\pm \\beta i$): $y_0 = e^{\\alpha x}(C_1 \\cos \\beta x + C_2 \\sin \\beta x)$
2. **Bước 2 — Tìm nghiệm riêng $y_r$** theo dạng của $f(x)$ (nhớ nhân thêm $x^s$ nếu $\\alpha$ hoặc $\\alpha \\pm \\beta i$ trùng nghiệm đặc trưng!).
3. **Bước 3 — Nghiệm tổng quát**: $y = y_0 + y_r$.`,
  },
  {
    keywords: ['tích phân', 'nguyên hàm', 'diện tích', 'thể tích', 'độ dài cung', 'riemann'],
    title: 'Tích phân & Ứng dụng hình học',
    answer: `Meow~ Các công thức **Tích phân** hay ra thi Giải tích 1 Bách Khoa:

- **Tích phân từng phần**: $\\int u\\,dv = uv - \\int v\\,du$ (ưu tiên đặt $u$ theo thứ tự: **Logarit → Đa thức → Lượng giác → Mũ**).
- **Diện tích hình phẳng**: $S = \\int_a^b |f(x) - g(x)|\\,dx$
- **Thể tích vật thể tròn xoay quanh $Ox$**: $V_x = \\pi \\int_a^b [f(x)]^2\\,dx$
- **Thể tích quay quanh $Oy$ (phương pháp ống trụ)**: $V_y = 2\\pi \\int_a^b x |f(x)|\\,dx$
- **Độ dài cung**: $L = \\int_a^b \\sqrt{1 + [y'(x)]^2}\\,dx$
- **Tổng Riemann trái** với $n$ đoạn trên $[a,b]$: $\\Delta x = \\frac{b-a}{n},\\; L_n = \\Delta x \\sum_{i=0}^{n-1} f(a + i\\Delta x)$.`,
  },
  {
    keywords: ['taylor', 'maclaurin', 'giới hạn', 'l\'hopital', 'vô cùng bé', 'đạo hàm'],
    title: 'Giới hạn, Đạo hàm & Khai triển Taylor',
    answer: `Meow~ Mẹo xử lý nhanh **Giới hạn & Khai triển Maclaurin** khi $x \\to 0$:

- $e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + o(x^3)$
- $\\sin x = x - \\frac{x^3}{3!} + o(x^3),\\quad \\cos x = 1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} + o(x^4)$
- $\\ln(1+x) = x - \\frac{x^2}{2} + \\frac{x^3}{3} + o(x^3)$
- $(1+x)^\\alpha = 1 + \\alpha x + \\frac{\\alpha(\\alpha-1)}{2!}x^2 + o(x^2)$
- **Lưu ý bẫy**: Khi dùng vô cùng bé tương đương, chỉ thay trong **tích/thương**, KHÔNG thay tùy tiện trong **tổng/hiệu** dễ bị triệt tiêu bậc!`,
  },
  {
    keywords: ['trị riêng', 'vecto riêng', 'véc-tơ riêng', 'chéo hóa', 'ma trận', 'định thức', 'ánh xạ', 'hạng'],
    title: 'Đại số tuyến tính — Ma trận, Trị riêng & Ánh xạ',
    answer: `Meow~ Bộ khung giải nhanh **Đại số tuyến tính** Bách Khoa:

1. **Tìm trị riêng $\\lambda$**: Giải phương trình đặc trưng $\\det(A - \\lambda I) = 0$.
   - Mẹo kiểm tra nhanh: $\\sum \\lambda_i = \\text{tr}(A)$ (tổng đường chéo chính) và $\\prod \\lambda_i = \\det(A)$.
2. **Tìm véc-tơ riêng** ứng với $\\lambda$: Giải hệ thuần nhất $(A - \\lambda I)X = 0$ (lấy nghiệm $X \\neq 0$).
3. **Điều kiện chéo hóa**: Ma trận $A_{n\\times n}$ chéo hóa được khi và chỉ khi có đủ $n$ véc-tơ riêng độc lập tuyến tính (bội hình học = bội đại số với mọi $\\lambda$). Khi đó $A = P D P^{-1}$.
4. **Ánh xạ tuyến tính** $f: V \\to W$: $\\dim(\\ker f) + \\dim(\\text{Im } f) = \\dim V$.`,
  },
  {
    keywords: ['vật lý', 'cơ học', 'nhiệt', 'điện', 'từ trường', 'quang', 'mô men', 'quán tính', 'carnot', 'gauss'],
    title: 'Công thức trọng tâm Vật lý 1',
    answer: `Meow~ Tổng hợp nhanh công thức hay dùng ở **Vật lý 1**:

- **Cơ học vật rắn**: $M = I\\beta$, động năng quay $W_q = \\frac{1}{2}I\\omega^2$, định lý Steiner–Huygens: $I = I_G + md^2$.
- **Nhiệt động lực học**:
  - Nguyên lý I: $Q = \\Delta U + A$, với $\\Delta U = \\frac{i}{2}\\nu R \\Delta T$.
  - Hiệu suất chu trình Carnot: $H = 1 - \\frac{T_2}{T_1}$ (nhớ đổi sang độ Kelvin $K = ^\\circ C + 273$).
- **Điện – Từ trường**:
  - Định lý Gauss: $\\Phi_E = \\oint \\vec{E}\\,d\\vec{S} = \\frac{\\sum q_{\\text{trong}}}{\\varepsilon_0}$.
  - Lực Lorentz: $\\vec{F} = q(\\vec{E} + \\vec{v} \\times \\vec{B})$.`,
  },
  {
    keywords: ['anh văn', 'tiếng anh', 'grammar', 'từ vựng', 'thì', 'trọng âm', 'phát âm'],
    title: 'Mẹo làm bài Anh văn 1',
    answer: `Meow~ Mẹo ăn điểm nhanh môn **Anh văn 1**:

1. **Ngữ pháp**: Nhìn dấu hiệu thời gian trước (*since/for* → Hiện tại hoàn thành; *yesterday/ago* → Quá khứ đơn; câu điều kiện loại 1/2/3; mệnh đề quan hệ *who/which/that/whose*).
2. **Từ loại (Word form)**: Xem vị trí chỗ trống đứng sau *a/an/the* + danh từ → cần **tính từ**; đứng trước/sau động từ thường → cần **trạng từ (-ly)**.
3. **Đọc hiểu**: Đọc câu hỏi & gạch từ khóa trước rồi scan đoạn văn, không cần dịch từng chữ.`,
  },
];

function buildLocalTutorReply({ prompt, questionContext, subjectName, isExamLocked }) {
  const lower = String(prompt || '').toLowerCase();

  // Nếu đang trong chế độ Thi thử chưa nộp bài -> không lộ đáp án
  if (isExamLocked && questionContext) {
    return `Meow~ Bạn đang ở giữa chế độ **Thi thử** (chưa nộp bài), nên Mèo không được bật mí đáp án Câu ${questionContext.number} đâu nhé! 🐾

Bạn có thể hỏi Mèo **công thức tổng quát** (VD: *"nhắc công thức tích phân từng phần"*, *"cách tìm trị riêng"*, *"công thức Carnot"*), hoặc bấm **Nộp bài** xong quay lại Mèo sẽ giải thích từng bước chi tiết cho bạn!`;
  }

  // Nếu có ngữ cảnh câu hỏi đang mở
  if (questionContext) {
    const qNum = questionContext.number || '';
    const hasHint = Boolean(questionContext.hint);
    const hasSol = Boolean(questionContext.solution);
    const ans = questionContext.answer ? `**${questionContext.answer}**` : '';

    if (lower.includes('gợi ý') || lower.includes('hướng')) {
      if (hasHint) {
        return `Meow~ Gợi ý hướng tư duy cho **Câu ${qNum}** (${subjectName || 'Đại cương'}):

${questionContext.hint}

Bạn thử nháp theo hướng này xem ra kết quả nào nhé! Nếu vẫn bí, bấm **"Giải thích từng bước"** để Mèo phân tích chi tiết luôn.`;
      }
    }

    if (lower.includes('lỗi') || lower.includes('bẫy') || lower.includes('nhầm')) {
      return `Meow~ Khi làm **Câu ${qNum}**${questionContext.chapter ? ` (chuyên đề *${questionContext.chapter}*)` : ''}, sinh viên rất hay vướng các lỗi sau:

1. **Nhầm dấu / đổi cận**: Kiểm tra kỹ dấu trừ khi đạo hàm/tích phân, đổi biến hoặc nhân hàng ma trận.
2. **Đơn vị & điều kiện**: Đổi đúng đơn vị chuẩn SI (độ K, rad, m/s...) hoặc kiểm tra điều kiện xác định trước khi kết luận.
3. **Đọc sót yêu cầu đề**: Chú ý đề hỏi *đúng* hay *sai*, *giá trị lớn nhất* hay *số nghiệm*.

${hasSol ? `📌 **Đối chiếu lời giải chuẩn**${ans ? ` (Đáp án ${ans})` : ''}:\n\n${questionContext.solution}` : ''}`;
    }

    // Mặc định giải thích câu đang xem
    const parts = [];
    parts.push(
      `Meow~ Mèo phân tích **Câu ${qNum}**${subjectName ? ` (${subjectName})` : ''} cho bạn dễ hiểu nè:`
    );
    if (questionContext.chapter) {
      parts.push(`- **Dạng bài / Chương**: ${questionContext.chapter}`);
    }
    if (ans) {
      parts.push(`- **Đáp án đúng**: ${ans}`);
    }
    if (hasHint) {
      parts.push(`- **Ý tưởng cốt lõi**: ${questionContext.hint}`);
    }
    if (hasSol) {
      parts.push(`**Các bước giải chi tiết:**\n\n${questionContext.solution}`);
    } else {
      parts.push(
        'Câu này chưa có lời giải chi tiết sẵn trong kho đề. Bạn hãy bấm nút **🔑 Cài Gemini Key (miễn phí)** ở góc trên để Mèo AI giải trực tiếp từng bước nhé!'
      );
    }
    parts.push(
      '*(Mẹo: Bạn có thể gắn **Gemini API Key** miễn phí tại nút 🔑 góc trên để Mèo AI trò chuyện sâu hơn và giải thích lại theo đúng chỗ bạn đang thắc mắc!)*'
    );
    return parts.join('\n\n');
  }

  // Tra cứu kho kiến thức cục bộ theo từ khóa
  for (const topic of BUILTIN_TOPICS) {
    if (topic.keywords.some((kw) => lower.includes(kw))) {
      return `${topic.answer}\n\n*(Muốn Mèo giải chi tiết một bài cụ thể ngoài đề? Mở một câu hỏi trong môn học rồi bấm Mèo, hoặc gắn **Gemini API Key** ở nút 🔑 góc trên nha!)*`;
    }
  }

  return `Meow~ Mèo Cây Thông Nô Ân đây! 🎄🐾

Mèo có thể giúp bạn theo 2 cách cực nhanh:
1. **Mở một câu hỏi bất kỳ** trong *Giải tích 1, Đại số tuyến tính, Vật lý 1, Anh văn 1* rồi bấm vào Mèo → Mèo sẽ tự nhận đề bài và giải thích từng bước!
2. **Hỏi công thức nhanh** ngay tại đây (VD: *"công thức PTVP cấp 2"*, *"công thức tích phân"*, *"cách tìm trị riêng"*, *"công thức Vật lý 1"*).

💡 Để Mèo AI trả lời tự do mọi bài tập khó bằng trí tuệ nhân tạo **Gemini 2.5 Flash**, bạn chỉ cần bấm biểu tượng **🔑 Cài Key** ở góc trên và dán API Key miễn phí từ Google AI Studio!`;
}

export async function askNoelCatAi({
  prompt,
  history = [],
  questionContext = null,
  subjectName = '',
  isExamLocked = false,
  apiKey = '',
}) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) {
    return { ok: false, text: 'Bạn hãy nhập câu hỏi cho Mèo nhé!' };
  }

  const key = String(apiKey || getSavedGeminiKey() || '').trim();

  // Nếu chưa có API Key -> dùng Gia sư cục bộ thông minh (không bao giờ báo lỗi trắng)
  if (!key) {
    return {
      ok: true,
      mode: 'local',
      text: buildLocalTutorReply({ prompt: cleanPrompt, questionContext, subjectName, isExamLocked }),
    };
  }

  // Xây dựng system prompt chuẩn Gia sư Bách Khoa + KaTeX
  const systemLines = [
    'Bạn là "Mèo Cây Thông Nô Ân AI" — gia sư ôn thi đại cương Bách Khoa TP.HCM thân thiện, thông minh, giải thích ngắn gọn, dễ hiểu và chính xác tuyệt đối.',
    'Luôn trả lời bằng tiếng Việt. Mọi công thức toán/lý PHẢI viết bằng LaTeX chuẩn KaTeX: inline dùng $...$, công thức riêng dòng dùng $$...$$.',
    'Trình bày từng bước đánh số rõ ràng, chỉ ra mẹo nhớ nhanh hoặc lỗi sinh viên hay nhầm.',
  ];

  if (isExamLocked) {
    systemLines.push(
      'QUAN TRỌNG: Sinh viên đang ở chế độ THI THỬ chưa nộp bài. TUYỆT ĐỐI KHÔNG tiết lộ đáp án đúng (A/B/C/D) hay kết quả cuối cùng của câu hỏi đang làm; chỉ gợi ý công thức hoặc hướng tư duy chung.'
    );
  }

  if (questionContext) {
    const ctxParts = [
      `\n[NGỮ CẢNH BÀI ĐANG XEM — Môn: ${subjectName || 'Đại cương'}, Câu ${questionContext.number || ''}]`,
      `Đề bài: ${questionContext.question || ''}`,
    ];
    if (Array.isArray(questionContext.options) && questionContext.options.length > 0) {
      ctxParts.push(`Các lựa chọn:\n${questionContext.options.join('\n')}`);
    }
    if (!isExamLocked) {
      if (questionContext.answer) ctxParts.push(`Đáp án chuẩn: ${questionContext.answer}`);
      if (questionContext.hint) ctxParts.push(`Gợi ý gốc: ${questionContext.hint}`);
      if (questionContext.solution) ctxParts.push(`Lời giải gốc: ${questionContext.solution}`);
    }
    systemLines.push(ctxParts.join('\n'));
  }

  const contents = [
    ...history.slice(-8).map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: String(msg.text || '') }],
    })),
    {
      role: 'user',
      parts: [{ text: cleanPrompt }],
    },
  ];

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemLines.join('\n') }],
        },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
        },
      }),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const errMsg = data?.error?.message || `HTTP ${resp.status}`;
      // Nếu key sai hoặc hết quota -> fallback mượt sang gia sư cục bộ kèm thông báo rõ
      const fallback = buildLocalTutorReply({ prompt: cleanPrompt, questionContext, subjectName, isExamLocked });
      return {
        ok: true,
        mode: 'local_fallback',
        warning: `Gemini API báo lỗi (${errMsg}) — Mèo tạm chuyển sang chế độ Gia sư cục bộ.`,
        text: fallback,
      };
    }

    const aiText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim() || '';

    if (!aiText) {
      return {
        ok: true,
        mode: 'local_fallback',
        text: buildLocalTutorReply({ prompt: cleanPrompt, questionContext, subjectName, isExamLocked }),
      };
    }

    return { ok: true, mode: 'gemini', text: aiText };
  } catch (err) {
    const fallback = buildLocalTutorReply({ prompt: cleanPrompt, questionContext, subjectName, isExamLocked });
    return {
      ok: true,
      mode: 'local_fallback',
      warning: `Không kết nối được Gemini API (${err?.message || 'lỗi mạng'}) — Mèo tạm dùng Gia sư cục bộ.`,
      text: fallback,
    };
  }
}
