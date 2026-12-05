import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const DEFAULT_PDF_PATH = 'C:\\Users\\Legion\\Desktop\\C3类题库.pdf';
const FALLBACK_PDF_PATH =
  'C:\\Users\\Legion\\.gemini\\antigravity\\brain\\88eef659-0321-4c83-959e-6b8c19f7bd3a\\.user_uploaded\\media_1796461216687_90d60711.pdf';

function resolvePdfPath() {
  const cliArg = process.argv[2];
  if (cliArg && fs.existsSync(cliArg)) return cliArg;
  if (fs.existsSync(DEFAULT_PDF_PATH)) return DEFAULT_PDF_PATH;
  if (fs.existsSync(FALLBACK_PDF_PATH)) return FALLBACK_PDF_PATH;
  throw new Error(`找不到 PDF 文件: ${cliArg || DEFAULT_PDF_PATH}`);
}

function joinWrappedLines(lines) {
  let out = '';
  for (const raw of lines) {
    const part = raw.trim();
    if (!part) continue;
    if (!out) {
      out = part;
      continue;
    }
    const prevLast = out[out.length - 1];
    const nextFirst = part[0];
    if (/[A-Za-z0-9]/.test(prevLast) && /[A-Za-z0-9]/.test(nextFirst)) {
      out += ' ' + part;
    } else {
      out += part;
    }
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

function extractLinesFromItems(items) {
  const valid = items
    .filter((item) => typeof item.str === 'string' && item.str.length > 0)
    .map((item) => ({
      str: item.str,
      x: item.transform[4],
      y: item.transform[5],
      width: item.width || 0
    }));

  // 按 y 坐标从上到下排序
  valid.sort((a, b) => b.y - a.y || a.x - b.x);

  const rowGroups = [];
  const Y_TOLERANCE = 3;

  for (const item of valid) {
    const lastGroup = rowGroups[rowGroups.length - 1];
    if (lastGroup && Math.abs(lastGroup.y - item.y) <= Y_TOLERANCE) {
      lastGroup.items.push(item);
    } else {
      rowGroups.push({ y: item.y, items: [item] });
    }
  }

  const lines = [];
  for (const group of rowGroups) {
    group.items.sort((a, b) => a.x - b.x);
    let line = '';
    let prev = null;
    for (const item of group.items) {
      if (!prev) {
        line += item.str;
      } else {
        const gap = item.x - (prev.x + prev.width);
        if (gap > 3 && !line.endsWith(' ') && !item.str.startsWith(' ')) {
          line += ' ' + item.str;
        } else {
          line += item.str;
        }
      }
      prev = item;
    }
    const trimmed = line.replace(/\u00a0/g, ' ').trim();
    if (trimmed) {
      lines.push(trimmed);
    }
  }
  return lines;
}

function normalizeQuestion(raw, globalId, anomalies) {
  const stem = joinWrappedLines(raw.stemLines);
  const options = raw.options.map((opt) => ({
    key: opt.key,
    text: joinWrappedLines(opt.textLines)
  }));
  const rawAnswer = joinWrappedLines(raw.answerLines).replace(/\s+/g, ' ').trim();

  const notices = [];
  let answer = [];

  // 检查是否标准字母答案（如 "A", "ABDE", "A、B"）
  const compactAnswer = rawAnswer.replace(/[\s,，、.。;；]+/g, '').toUpperCase();
  if (/^[A-E]+$/.test(compactAnswer)) {
    answer = [...new Set(compactAnswer.split(''))];
  } else if (raw.type === 'judge' && /^(正确|对|√)$/.test(rawAnswer)) {
    answer = ['A'];
  } else if (raw.type === 'judge' && /^(错误|错|×)$/.test(rawAnswer)) {
    answer = ['B'];
  } else if (rawAnswer.length > 0) {
    // 非字母文字答案处理
    const existingMatch = options.find((o) => o.text === rawAnswer);
    if (existingMatch) {
      answer = [existingMatch.key];
      notices.push(`原题库答案以文字给出，已匹配为选项 ${existingMatch.key}`);
    } else {
      const usedKeys = new Set(options.map((o) => o.key));
      const candidateKeys = ['A', 'B', 'C', 'D', 'E', 'F'];
      const nextKey = candidateKeys.find((k) => !usedKeys.has(k)) || 'B';
      options.push({ key: nextKey, text: rawAnswer });
      answer = [nextKey];
      notices.push(`原题库缺选项，已将文字答案自动补全为选项 ${nextKey}`);
    }
    anomalies.push({
      id: globalId,
      type: raw.type,
      sectionIndex: raw.sectionIndex,
      reason: 'non_letter_answer',
      rawAnswer
    });
  }

  // 检查是否存在答案字母不在选项中的情况
  const optionKeySet = new Set(options.map((o) => o.key));
  const missingKeys = answer.filter((a) => !optionKeySet.has(a));
  if (missingKeys.length > 0) {
    anomalies.push({
      id: globalId,
      type: raw.type,
      sectionIndex: raw.sectionIndex,
      reason: 'answer_key_missing_in_options',
      missingKeys,
      rawAnswer
    });
  }

  if (options.length === 1) {
    notices.push('原题库仅提供单个选项');
    anomalies.push({
      id: globalId,
      type: raw.type,
      sectionIndex: raw.sectionIndex,
      reason: 'single_option_only'
    });
  }

  if (/(下图|如图所示|图中所示|图中)/.test(stem)) {
    notices.push('原题库未附配图，请结合文字作答');
  }

  const question = {
    id: globalId,
    type: raw.type,
    sectionIndex: raw.sectionIndex,
    stem,
    options,
    answer
  };

  if (notices.length > 0) {
    question.notice = [...new Set(notices)].join('；');
  }

  return question;
}

async function main() {
  const pdfPath = resolvePdfPath();
  console.log(`正在读取 PDF: ${pdfPath}`);

  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const standardFontsDir = path.resolve(process.cwd(), 'node_modules/pdfjs-dist/standard_fonts');
  const standardFontDataUrl = fs.existsSync(standardFontsDir)
    ? pathToFileURL(standardFontsDir + path.sep).href
    : undefined;

  const loadingTask = pdfjsLib.getDocument({
    data,
    standardFontDataUrl,
    verbosity: 0
  });
  const pdf = await loadingTask.promise;
  console.log(`PDF 总页数: ${pdf.numPages}`);

  const allLines = [];
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageLines = extractLinesFromItems(content.items);
    for (const line of pageLines) {
      if (/^第\s*\d+\s*页$/.test(line)) continue;
      allLines.push(line);
    }
  }

  let currentType = null;
  let currentRaw = null;
  let parseMode = null; // 'stem' | 'option' | 'answer'
  const rawQuestions = [];

  const flushCurrent = () => {
    if (currentRaw && currentRaw.type && currentRaw.stemLines.length > 0) {
      rawQuestions.push(currentRaw);
    }
    currentRaw = null;
    parseMode = null;
  };

  for (let i = 0; i < allLines.length; i += 1) {
    const line = allLines[i];

    // 匹配区块标题（排除带页码省略号的目录行）
    if (/^单选题[（(]共\s*\d+\s*题[)）]$/.test(line)) {
      flushCurrent();
      currentType = 'single';
      continue;
    }
    if (/^多选题[（(]共\s*\d+\s*题[)）]$/.test(line)) {
      flushCurrent();
      currentType = 'multiple';
      continue;
    }
    if (/^判断题[（(]共\s*\d+\s*题[)）]$/.test(line)) {
      flushCurrent();
      currentType = 'judge';
      continue;
    }

    // 匹配题号开始 "第 N 题"
    const qMatch = line.match(/^第\s*(\d+)\s*题$/);
    if (qMatch && currentType) {
      flushCurrent();
      currentRaw = {
        type: currentType,
        sectionIndex: Number(qMatch[1]),
        stemLines: [],
        options: [],
        answerLines: []
      };
      parseMode = 'stem';
      continue;
    }

    if (!currentRaw) {
      continue;
    }

    // 匹配答案行 "【答案】..."
    const ansMatch = line.match(/^【答案】\s*(.*)$/);
    if (ansMatch) {
      parseMode = 'answer';
      if (ansMatch[1] && ansMatch[1].trim()) {
        currentRaw.answerLines.push(ansMatch[1].trim());
      }
      continue;
    }

    // 仅在进入【答案】前匹配选项起始 "A. ..." / "A．..."
    if (parseMode !== 'answer') {
      const optMatch = line.match(/^([A-E])\s*[.．、]\s*(.*)$/);
      if (optMatch) {
        parseMode = 'option';
        currentRaw.options.push({
          key: optMatch[1],
          textLines: optMatch[2] && optMatch[2].trim() ? [optMatch[2].trim()] : []
        });
        continue;
      }
    }

    // 续行内容拼接
    if (parseMode === 'stem') {
      currentRaw.stemLines.push(line);
    } else if (parseMode === 'option' && currentRaw.options.length > 0) {
      currentRaw.options[currentRaw.options.length - 1].textLines.push(line);
    } else if (parseMode === 'answer') {
      currentRaw.answerLines.push(line);
    }
  }
  flushCurrent();

  const anomalies = [];
  const questions = rawQuestions.map((raw, idx) => normalizeQuestion(raw, idx + 1, anomalies));

  const counts = {
    single: questions.filter((q) => q.type === 'single').length,
    multiple: questions.filter((q) => q.type === 'multiple').length,
    judge: questions.filter((q) => q.type === 'judge').length
  };

  const outDataDir = path.resolve(process.cwd(), 'src/data');
  fs.mkdirSync(outDataDir, { recursive: true });
  const outQuestionsPath = path.join(outDataDir, 'questions.json');
  fs.writeFileSync(outQuestionsPath, JSON.stringify(questions), 'utf-8');

  const report = {
    generatedAt: new Date().toISOString(),
    sourcePdf: pdfPath,
    totalPages: pdf.numPages,
    totalQuestions: questions.length,
    counts,
    noticeQuestionsCount: questions.filter((q) => Boolean(q.notice)).length,
    anomalies
  };
  const outReportPath = path.resolve(process.cwd(), 'scripts/parse-report.json');
  fs.writeFileSync(outReportPath, JSON.stringify(report, null, 2), 'utf-8');

  console.log(`解析完成: 共 ${questions.length} 题 (单选 ${counts.single}, 多选 ${counts.multiple}, 判断 ${counts.judge})`);
  console.log(`已写入 ${outQuestionsPath}`);
  console.log(`已写入报告 ${outReportPath}`);
}

main().catch((err) => {
  console.error('PDF 解析失败:', err);
  process.exit(1);
});
