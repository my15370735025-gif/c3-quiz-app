import fs from 'node:fs';
import path from 'node:path';

const questionsPath = path.resolve(process.cwd(), 'src/data/questions.json');
if (!fs.existsSync(questionsPath)) {
  console.error(`错误：找不到题库文件 ${questionsPath}`);
  process.exit(1);
}

const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf-8'));

if (!Array.isArray(questions)) {
  console.error('错误：questions.json 必须是数组');
  process.exit(1);
}

const counts = { single: 0, multiple: 0, judge: 0 };
const errors = [];
const noticeList = [];
const seenIds = new Set();

for (let i = 0; i < questions.length; i += 1) {
  const q = questions[i];
  if (typeof q.id !== 'number' || seenIds.has(q.id)) {
    errors.push(`索引 ${i}: 非法或重复 id=${q.id}`);
  }
  seenIds.add(q.id);

  if (!['single', 'multiple', 'judge'].includes(q.type)) {
    errors.push(`题 #${q.id}: 未知题型 ${q.type}`);
  } else {
    counts[q.type] += 1;
  }

  if (!q.stem || typeof q.stem !== 'string' || q.stem.trim().length === 0) {
    errors.push(`题 #${q.id} (${q.type} 第${q.sectionIndex}题): 题干为空`);
  }

  if (!Array.isArray(q.options) || q.options.length < 1) {
    errors.push(`题 #${q.id} (${q.type} 第${q.sectionIndex}题): 缺少选项`);
  }

  if (!Array.isArray(q.answer) || q.answer.length < 1) {
    errors.push(`题 #${q.id} (${q.type} 第${q.sectionIndex}题): 缺少答案`);
  } else {
    const optionKeys = new Set((q.options || []).map((o) => o.key));
    for (const ans of q.answer) {
      if (!optionKeys.has(ans)) {
        errors.push(`题 #${q.id} (${q.type} 第${q.sectionIndex}题): 答案 ${ans} 不在选项 [${[...optionKeys].join(',')}] 中`);
      }
    }
  }

  if (q.notice) {
    noticeList.push({ id: q.id, type: q.type, sectionIndex: q.sectionIndex, notice: q.notice });
  }
}

console.log(`解析校验汇总: total=${questions.length} (single=${counts.single}, multiple=${counts.multiple}, judge=${counts.judge})`);
console.log(`带温和提示的特殊题目数量: ${noticeList.length}`);

const expectedTotal = 2965;
if (questions.length !== expectedTotal) {
  errors.push(`总题数不符：期望 ${expectedTotal}，实际 ${questions.length}`);
}
if (counts.single !== 1852) {
  errors.push(`单选题数不符：期望 1852，实际 ${counts.single}`);
}
if (counts.multiple !== 616) {
  errors.push(`多选题数不符：期望 616，实际 ${counts.multiple}`);
}
if (counts.judge !== 497) {
  errors.push(`判断题数不符：期望 497，实际 ${counts.judge}`);
}

if (errors.length > 0) {
  console.error(`\n校验失败，共 ${errors.length} 个错误:`);
  for (const err of errors.slice(0, 30)) {
    console.error(`  - ${err}`);
  }
  if (errors.length > 30) {
    console.error(`  ... 以及其余 ${errors.length - 30} 个错误`);
  }
  process.exit(1);
}

console.log('校验全部通过：0 错误！');
