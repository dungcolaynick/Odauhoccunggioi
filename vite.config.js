import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const VIRTUAL_EXAM_STATS_ID = 'virtual:exam-stats';
const RESOLVED_VIRTUAL_EXAM_STATS_ID = `\0${VIRTUAL_EXAM_STATS_ID}`;

function detectMetaFromPath(filePath, exam) {
  const lowerPath = filePath.replace(/\\/g, '/').toLowerCase();
  let subjectId = exam?.subject_id || null;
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
  let termId = exam?.term_id || null;
  if (!termId) {
    termId = lowerPath.includes('giua_ky') || lowerPath.includes('gk') ? 'giua_ky' : 'cuoi_ky';
  }
  return { subjectId, termId };
}

function collectExamStats(rootDir) {
  const dataDir = path.join(rootDir, 'data');
  const bySubject = {};

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && /^de_[^/\\]+\.json$/i.test(entry.name)) {
        try {
          const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
          const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
          for (const exam of list) {
            const { subjectId, termId } = detectMetaFromPath(fullPath, exam);
            if (!bySubject[subjectId]) {
              bySubject[subjectId] = {
                examCount: 0,
                questionCount: 0,
                terms: { giua_ky: 0, cuoi_ky: 0 },
              };
            }
            const qCount = Array.isArray(exam?.questions) ? exam.questions.length : 0;
            bySubject[subjectId].examCount += 1;
            bySubject[subjectId].questionCount += qCount;
            bySubject[subjectId].terms[termId] = (bySubject[subjectId].terms[termId] || 0) + 1;
          }
        } catch {
          // Ignore invalid json during stats scan
        }
      }
    }
  }

  walk(dataDir);
  return { bySubject };
}

function examStatsPlugin() {
  let rootDir = process.cwd();
  return {
    name: 'exam-stats-plugin',
    configResolved(config) {
      rootDir = config.root;
    },
    resolveId(id) {
      if (id === VIRTUAL_EXAM_STATS_ID) return RESOLVED_VIRTUAL_EXAM_STATS_ID;
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_EXAM_STATS_ID) {
        const stats = collectExamStats(rootDir);
        return `export default ${JSON.stringify(stats)};`;
      }
      return null;
    },
    configureServer(server) {
      const dataDir = path.join(rootDir, 'data');
      const onChange = (changedFile) => {
        if (changedFile.startsWith(dataDir) && changedFile.endsWith('.json')) {
          const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_EXAM_STATS_ID);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
          }
        }
      };
      server.watcher.on('add', onChange);
      server.watcher.on('change', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), examStatsPlugin()],
  server: {
    port: 5173,
    strictPort: false,
    watch: {
      usePolling: true,
      interval: 1000,
    },
  },
  build: {
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (normalized.includes('/data/')) {
            const match = normalized.match(/\/data\/([^/]+)\//);
            if (match?.[1]) return `exam-${match[1]}`;
            return 'exam-data';
          }
          if (normalized.includes('node_modules')) {
            if (normalized.includes('firebase')) return 'vendor-firebase';
            if (normalized.includes('katex')) return 'vendor-katex';
            if (normalized.includes('lucide-react')) return 'vendor-icons';
            if (normalized.includes('react-dom') || normalized.includes('/react/')) return 'vendor-react';
          }
        },
      },
    },
  },
  esbuild:
    mode === 'production'
      ? {
          drop: ['console', 'debugger'],
        }
      : undefined,
}));
