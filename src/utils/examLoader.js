import examStats from 'virtual:exam-stats';

export const EXAM_STATS = examStats?.bySubject || {};

export const SUBJECTS = [
  {
    id: 'giai_tich_1',
    name: 'Giải tích 1',
    subtitle: 'Giới hạn, đạo hàm, tích phân & phương trình vi phân',
    symbol: '∫',
    accent: 'blue',
  },
  {
    id: 'vat_ly_1',
    name: 'Vật lý 1',
    subtitle: 'Cơ học, nhiệt học, điện từ trường & quang học',
    symbol: '⚛',
    accent: 'violet',
  },
  {
    id: 'dai_so_tuyen_tinh',
    name: 'Đại số tuyến tính',
    subtitle: 'Ma trận, định thức, hệ phương trình & không gian vectơ',
    symbol: '[A]',
    accent: 'emerald',
  },
  {
    id: 'hoa_dai_cuong',
    name: 'Hóa đại cương',
    subtitle: 'Cấu tạo chất, nhiệt động hóa học, động học & cân bằng',
    symbol: '⚗',
    accent: 'amber',
  },
  {
    id: 'anh_van_1',
    name: 'Anh văn 1',
    subtitle: 'Phát âm, trọng âm, ngữ pháp, từ vựng & đọc hiểu',
    symbol: 'Aa',
    accent: 'rose',
  },
];

export const TERMS = [
  { id: 'giua_ky', name: 'Giữa kỳ' },
  { id: 'cuoi_ky', name: 'Cuối kỳ' },
];

// Lazy-load theo môn: không nhồi 1.45 MB dữ liệu câu hỏi vào Trang chủ
const rawModuleLoaders = import.meta.glob('/data/**/*.json');

const allExamEntries = Object.entries(rawModuleLoaders)
  .filter(([filePath]) => /\/de_[^/]+\.json$/i.test(filePath))
  .sort(([pathA], [pathB]) => pathA.localeCompare(pathB, undefined, { numeric: true }));

function inferSubjectFromFilePath(filePath) {
  const lowerPath = filePath.toLowerCase();
  if (lowerPath.includes('dai_so_tuyen_tinh') || lowerPath.includes('dstt')) return 'dai_so_tuyen_tinh';
  if (lowerPath.includes('vat_ly_1') || lowerPath.includes('vl1')) return 'vat_ly_1';
  if (lowerPath.includes('hoa_dai_cuong') || lowerPath.includes('hdc')) return 'hoa_dai_cuong';
  if (lowerPath.includes('anh_van_1') || lowerPath.includes('av1')) return 'anh_van_1';
  return 'giai_tich_1';
}

export function countAnsweredForSubject(progress, subjectId) {
  if (!progress || !subjectId) return 0;
  const prefix = `${subjectId}__`;
  let count = 0;
  for (const [uid, rec] of Object.entries(progress)) {
    if (!uid.startsWith(prefix) || !rec) continue;
    if (rec.selected || rec.essayStatus) count += 1;
  }
  return count;
}

function formatFileGroupLabel(fileName) {
  const base = fileName.replace(/\.json$/i, '');
  const match = base.match(/^de_(\d+)_(\d+)$/i);
  if (match) {
    return `Đề ${match[1]}.${match[2]}`;
  }
  const chMatch = base.match(/^de_on_tap_chuong_(.+)$/i);
  if (chMatch) {
    return `Ôn tập Chương ${chMatch[1].replace(/_/g, ', ')}`;
  }
  if (/^de_on_tap_cuoi_ky$/i.test(base)) {
    return 'Ôn tập cuối kỳ';
  }
  if (/^de_phuong_trinh_vi_phan_cap_1$/i.test(base)) {
    return 'Bài Phương trình vi phân cấp 1';
  }
  if (/^de_ung_dung_phuong_trinh_vi_phan_cap_1$/i.test(base)) {
    return 'Bài Ứng dụng phương trình vi phân cấp 1';
  }
  if (/^de_phuong_trinh_vi_phan_cap_2$/i.test(base)) {
    return 'Bài Phương trình vi phân cấp 2';
  }
  if (/^de_ung_dung_tich_phan_hinh_hoc$/i.test(base)) {
    return 'Bài Ứng dụng tích phân trong hình học';
  }
  if (/^de_tri_rieng_vecto_rieng_cheo_hoa$/i.test(base)) {
    return 'Bài Trị riêng, véc-tơ riêng & Chéo hóa';
  }
  if (/^de_anh_xa_tuyen_tinh$/i.test(base)) {
    return 'Bài Ánh xạ tuyến tính';
  }
  const onTapSoMatch = base.match(/^de_so_(\d+)_on_tap_vl1$/i);
  if (onTapSoMatch) {
    return `Đề số ${onTapSoMatch[1]} ôn tập`;
  }
  const simple = base.replace(/^de_/i, '').replace(/_/g, ' ');
  return `Đề ${simple}`;
}

function detectSubjectAndTerm(filePath, exam) {
  const lowerPath = filePath.toLowerCase();

  let subjectId = exam.subject_id || null;
  if (!subjectId) {
    if (lowerPath.includes('dai_so_tuyen_tinh') || lowerPath.includes('dstt')) {
      subjectId = 'dai_so_tuyen_tinh';
    } else if (lowerPath.includes('vat_ly_1') || lowerPath.includes('vl1')) {
      subjectId = 'vat_ly_1';
    } else if (lowerPath.includes('hoa_dai_cuong') || lowerPath.includes('hdc')) {
      subjectId = 'hoa_dai_cuong';
    } else if (lowerPath.includes('anh_van_1') || lowerPath.includes('av1')) {
      subjectId = 'anh_van_1';
    } else {
      subjectId = 'giai_tich_1';
    }
  }

  let termId = exam.term_id || null;
  if (!termId) {
    if (lowerPath.includes('giua_ky') || lowerPath.includes('gk')) {
      termId = 'giua_ky';
    } else {
      termId = 'cuoi_ky';
    }
  }

  return { subjectId, termId };
}

function normalizeSvgMarkup(svgStr) {
  if (!svgStr || typeof svgStr !== 'string') return null;
  return svgStr.replace(/<svg\b([^>]*)>/i, (full, attrs) => {
    const hasWidth = /\bwidth\s*=/i.test(attrs);
    const hasHeight = /\bheight\s*=/i.test(attrs);
    if (hasWidth && hasHeight) return full;
    const vbMatch = attrs.match(/viewBox\s*=\s*['"]\s*[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)\s*['"]/i);
    const w = vbMatch ? Math.round(parseFloat(vbMatch[1])) : 320;
    const h = vbMatch ? Math.round(parseFloat(vbMatch[2])) : 200;
    const addW = hasWidth ? '' : ` width="${w}"`;
    const addH = hasHeight ? '' : ` height="${h}"`;
    return `<svg${attrs}${addW}${addH}>`;
  });
}

export function parseOption(optionText, index) {
  const str = String(optionText ?? '').trim();
  const match = str.match(/^([A-Z])\.\s*([\s\S]*)$/);
  if (match) {
    return { key: match[1], label: match[2] };
  }
  return {
    key: String.fromCharCode(65 + index),
    label: str,
  };
}

const loadedGroupByFile = new Map();
const subjectLoadPromises = new Map();
let allExamsPromise = null;

function normalizeExamFile(filePath, mod) {
  const fileName = filePath.split('/').pop() || filePath;
  const fileKey = filePath.replace(/^\/data\//, '').replace(/\.json$/i, '').replace(/\//g, '__');
  const fileLabel = formatFileGroupLabel(fileName);
  const payload = mod?.default ?? mod;
  const examList = Array.isArray(payload) ? payload : payload ? [payload] : [];

  const normalizedExams = examList.map((exam, idx) => {
    const { subjectId, termId } = detectSubjectAndTerm(filePath, exam);
    const examId = exam.exam_id || `DE_${idx + 1}`;
    const uid = `${fileKey}__${examId}`;
    const questions = Array.isArray(exam.questions)
      ? exam.questions.map((q, qIdx) => {
          const qId = q.id || `${examId}_Q${String(qIdx + 1).padStart(2, '0')}`;
          return {
            ...q,
            id: qId,
            uid: `${fileKey}__${qId}`,
            number: qIdx + 1,
            type: q.type || (Array.isArray(q.options) && q.options.length > 0 ? 'trac_nghiem' : 'tu_luan'),
            chapter: q.chapter || q.topic || q.category || null,
            hint: q.hint || null,
            image: q.image || null,
            imageCaption: q.imageCaption || null,
            svg: normalizeSvgMarkup(q.svg),
            table: q.table || null,
            searchHaystack: `câu ${qIdx + 1} ${q.question || ''} ${(q.options || []).join(' ')}`.toLowerCase(),
          };
        })
      : [];

    // Gắn hình/biểu đồ/bảng dùng chung cho các câu cùng nhóm (hữu ích khi xáo câu ở PK/PvP)
    for (let qIdx = 0; qIdx < questions.length; qIdx += 1) {
      const src = questions[qIdx];
      if (!src.image && !src.svg && !src.table) continue;
      const text = src.question || '';
      const rangeMatch = text.match(/dùng\s+cho\s+câu\s+(\d+)\s*(?:[–\-]|đến(?:\s+câu)?|và(?:\s+câu)?)\s*(\d+)/i);
      if (rangeMatch) {
        const startNum = parseInt(rangeMatch[1], 10);
        const endNum = parseInt(rangeMatch[2], 10);
        for (let n = startNum; n <= endNum; n += 1) {
          const target = questions[n - 1];
          if (!target || target === src) continue;
          if (!target.image && !target.svg && src.image) {
            target.sharedImage = src.image;
            target.sharedImageCaption = src.imageCaption || null;
          }
          if (!target.image && !target.svg && src.svg) {
            target.sharedSvg = src.svg;
            target.sharedImageCaption = target.sharedImageCaption || src.imageCaption || null;
          }
          if (!target.table && src.table) {
            target.sharedTable = src.table;
          }
        }
      }
    }

    for (let qIdx = 0; qIdx < questions.length; qIdx += 1) {
      const q = questions[qIdx];
      if (q.image || q.svg || q.table || q.sharedImage || q.sharedSvg || q.sharedTable) continue;
      const text = q.question || '';
      const refMatch = text.match(/(?:hình|đồ thị|biểu đồ|bảng|như|trong|ở|từ|\()\s*câu\s+(\d+)/i);
      if (refMatch) {
        const refNum = parseInt(refMatch[1], 10);
        const src = questions[refNum - 1];
        if (src && src !== q && (src.image || src.svg || src.table)) {
          if (src.image) {
            q.sharedImage = src.image;
            q.sharedImageCaption = src.imageCaption || null;
          } else if (src.svg) {
            q.sharedSvg = src.svg;
            q.sharedImageCaption = src.imageCaption || null;
          }
          if (src.table) {
            q.sharedTable = src.table;
          }
        }
      }
    }

    // Gắn trực tiếp dữ kiện đề bài chung cho các câu hỏi phụ (Đại số tuyến tính & Vật lý 1)
    // để người học không phải lướt ngược lên câu chính đọc lại đề!
    if (subjectId === 'dai_so_tuyen_tinh' || subjectId === 'vat_ly_1') {
      const cleanLeadStem = (rawText) => {
        let s = String(rawText || '')
          .replace(/^\s*(?:Mô hình\s*\d+\s*)?\(\s*(?:Sử dụng\s+[^)]*?|Dùng)\s+cho\s+(?:các\s+)?Câu\s+\d+[^)]*\)\s*:?\s*/i, '')
          .trim();

        // Nếu có tách đoạn rõ ràng (\n\n) và đoạn cuối là câu hỏi riêng của câu 1 -> bỏ đoạn hỏi riêng, chỉ giữ dữ kiện chung
        const paras = s.split(/\n{2,}/);
        if (paras.length >= 2) {
          const lastPara = paras[paras.length - 1].trim();
          const rest = paras.slice(0, -1).join('\n\n').trim();
          if (
            rest.length >= 30 &&
            /^(?:Tìm|Hãy\s+tìm|Tính|Hãy\s+tính|Hỏi|Xác\s+định|Khẳng\s+định|Ma\s+trận\s+của|Trị\s+riêng|Tích\s+vô\s+hướng|Với\s+m\s*=|Chéo\s+hóa)/i.test(
              lastPara
            )
          ) {
            return rest;
          }
        }

        // Tách câu hỏi riêng ở cuối đoạn (sau dấu chấm + khoảng trắng) để chỉ giữ lại phần ngữ liệu/giả thiết chung
        const trailingQRegex =
          /\.\s+((?:Tìm|Hãy\s+tìm|Tính|Hãy\s+tính|Hỏi|Xác\s+định|Khẳng\s+định\s+nào|Ma\s+trận\s+của\s+[^.]+là|Trị\s+riêng\s+[^.]+là|Tích\s+vô\s+hướng\s+của\s+[^.]+là|Véc[\s-]?tơ\s+nào|Chéo\s+hóa)[\s\S]*)$/i;
        const m = s.match(trailingQRegex);
        if (m && m.index >= 30) {
          return `${s.slice(0, m.index + 1).trim()}`;
        }
        return s;
      };

      const addContextToQuestion = (target, src) => {
        if (!target || !src || target === src) return;
        if (!Array.isArray(target.sharedContexts)) target.sharedContexts = [];
        if (target.sharedContexts.some((c) => c.fromNumber === src.number)) return;
        target.sharedContexts.push({
          fromNumber: src.number,
          text: cleanLeadStem(src.question),
          image: !target.image && !target.svg ? src.image || null : null,
          svg: !target.image && !target.svg ? src.svg || null : null,
          imageCaption: src.imageCaption || null,
          table: !target.table ? src.table || null : null,
        });
      };

      const rangeHeaderRegex = /(?:dùng|sử dụng\s+[^()]*?)\s+cho\s+(?:các\s+)?câu\s+(\d+)\s*(?:[–\-]|đến(?:\s+câu)?|và(?:\s+câu)?)\s*(\d+)/i;
      for (let qIdx = 0; qIdx < questions.length; qIdx += 1) {
        const src = questions[qIdx];
        const m = String(src.question || '').match(rangeHeaderRegex);
        if (!m) continue;
        const startNum = parseInt(m[1], 10);
        const endNum = parseInt(m[2], 10);
        if (Number.isNaN(startNum) || Number.isNaN(endNum) || endNum < startNum) continue;
        for (let n = startNum; n <= endNum; n += 1) {
          const target = questions[n - 1];
          if (target && target !== src) addContextToQuestion(target, src);
        }
      }

      const backRefRegex = /(?:ở|từ|của|theo|như|trong)\s+câu\s+(\d+)(?:\s*[–\-]\s*(\d+))?/gi;
      for (let qIdx = 0; qIdx < questions.length; qIdx += 1) {
        const q = questions[qIdx];
        const text = String(q.question || '');
        let match;
        backRefRegex.lastIndex = 0;
        while ((match = backRefRegex.exec(text)) !== null) {
          const refStart = parseInt(match[1], 10);
          const refEnd = match[2] ? parseInt(match[2], 10) : refStart;
          if (Number.isNaN(refStart) || Number.isNaN(refEnd)) continue;
          const lo = Math.min(refStart, refEnd);
          const hi = Math.max(refStart, refEnd);
          if (hi - lo > 5) continue;
          for (let n = lo; n <= hi; n += 1) {
            if (n >= 1 && n < q.number) addContextToQuestion(q, questions[n - 1]);
          }
        }
      }
    }

    const defaultDuration =
      subjectId === 'vat_ly_1' && termId === 'cuoi_ky'
        ? 90
        : (subjectId === 'giai_tich_1' || subjectId === 'dai_so_tuyen_tinh') && termId === 'cuoi_ky'
        ? 70
        : 60;

    return {
      uid,
      exam_id: examId,
      exam_title: exam.exam_title || `${fileLabel} - Đề ${idx + 1}`,
      duration: Number(exam.duration) || defaultDuration,
      subjectId,
      termId,
      fileKey,
      fileLabel,
      theory: exam.theory || null,
      questions,
    };
  });

  if (normalizedExams.length === 0) return null;

  return {
    fileKey,
    fileLabel,
    subjectId: normalizedExams[0].subjectId,
    termId: normalizedExams[0].termId,
    exams: normalizedExams,
    totalQuestions: normalizedExams.reduce((sum, e) => sum + e.questions.length, 0),
  };
}

export function getLoadedExamSnapshot() {
  const fileGroups = [];
  const exams = [];
  for (const [filePath] of allExamEntries) {
    const group = loadedGroupByFile.get(filePath);
    if (group) {
      fileGroups.push(group);
      exams.push(...group.exams);
    }
  }
  return { fileGroups, exams };
}

export async function loadSubjectExamData(subjectId) {
  if (!subjectId) return getLoadedExamSnapshot();
  if (!subjectLoadPromises.has(subjectId)) {
    const entries = allExamEntries.filter(([filePath]) => inferSubjectFromFilePath(filePath) === subjectId);
    const p = Promise.all(
      entries.map(async ([filePath, loader]) => {
        if (loadedGroupByFile.has(filePath)) return;
        const mod = await loader();
        const group = normalizeExamFile(filePath, mod);
        if (group) loadedGroupByFile.set(filePath, group);
      })
    )
      .then(() => getLoadedExamSnapshot())
      .catch((err) => {
        subjectLoadPromises.delete(subjectId);
        throw err;
      });
    subjectLoadPromises.set(subjectId, p);
  }
  return subjectLoadPromises.get(subjectId);
}

export function preloadSubjectExamData(subjectId) {
  if (!subjectId) return;
  loadSubjectExamData(subjectId).catch(() => {});
}

export async function loadAllExamDataAsync() {
  if (!allExamsPromise) {
    allExamsPromise = Promise.all(
      allExamEntries.map(async ([filePath, loader]) => {
        if (loadedGroupByFile.has(filePath)) return;
        const mod = await loader();
        const group = normalizeExamFile(filePath, mod);
        if (group) loadedGroupByFile.set(filePath, group);
      })
    )
      .then(() => getLoadedExamSnapshot())
      .catch((err) => {
        allExamsPromise = null;
        throw err;
      });
  }
  return allExamsPromise;
}

export function loadAllExamData() {
  return getLoadedExamSnapshot();
}
