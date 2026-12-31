// Tự kiểm Bài 5 (review hai PR của agent, bài phản biện mã AI) trên repo laundry-api và tệp review-sheet.md.
// Dùng (đứng trong thư mục ex5):  node check-exercise.mjs laundry-api
// Công cụ kiểm hình thức phiếu và đối chiếu File:dòng với bản của PR trong repo. Góp ý có đúng lỗi không, mức có hợp lý không:
// giảng viên chấm.
import fs from 'node:fs';
import path from 'node:path';
import {
  Report, isRepo, listCommits, BASE_TITLES, MAIN_ANCHOR, PR_BRANCHES, readFileAt, readReviewSheet, bulletValue, hasCommand, isFilled,
  git, normalize,
} from './check.mjs';

const repo = path.resolve(process.argv[2] || 'laundry-api');
const sheetFile = path.join(path.dirname(repo), 'review-sheet.md');
const short = s => s.slice(0, 7);
const CHECKLIST = ['phạm vi', 'xử lý lỗi', 'bảo mật', 'trùng lặp', 'quy ước'];
const BRANCH_OF = { 1: 'pr-1-find-customer', 2: 'pr-2-notify-return' };
const rep = new Report(`Tự kiểm Bài 5 (review hai PR của agent): ${repo}`);
const shaOf = name => { try { return git(repo, ['rev-parse', '--verify', '-q', `${name}^{commit}`]).trim(); } catch { return null; } };

function run() {
  if (!rep.check(isRepo(repo), 'Thư mục là một repo git', `Không thấy repo ở ${repo}. Dựng bằng: node starter/setup-repo.js`)) return;
  const commits = listCommits(repo, 'main');
  rep.check(commits.length === 2 && commits[0].title === BASE_TITLES[0] && short(commits[1].sha) === MAIN_ANCHOR,
    `main còn đúng hai commit do setup-repo.js dựng (mốc ${MAIN_ANCHOR}): review không commit gì lên main, không merge`,
    `main hiện có ${commits.length} commit: ${commits.map(c => short(c.sha)).join(', ')}`);
  const intact = Object.entries(PR_BRANCHES).map(([n, s]) => [n, (shaOf(n) || '').startsWith(s)]);
  rep.check(intact.every(([, ok]) => ok), 'Hai nhánh pr-1-find-customer, pr-2-notify-return còn nguyên (chưa sửa, chưa xóa)',
    `Nhánh đã đổi hoặc mất: ${intact.filter(([, ok]) => !ok).map(([n]) => n).join(', ')}. Trả lại: git switch <nhánh>, git reset --hard <mã gốc>, git switch main.`);
  const branch = git(repo, ['branch', '--show-current']).trim();
  const st = git(repo, ['status', '--porcelain']).trim();
  rep.check(branch === 'main' && st === '', 'Đã quay về main (git switch main) và thư mục sạch, không sửa mã của PR',
    `Đang ở nhánh "${branch}"${st ? `; còn thay đổi: ${st.split('\n').slice(0, 3).join('; ')}` : ''}`);

  const md = fs.existsSync(sheetFile) ? normalize(fs.readFileSync(sheetFile, 'utf8')) : null;
  if (!rep.check(md !== null, 'Có review-sheet.md cạnh thư mục laundry-api', `Không thấy ${sheetFile}.`)) return;
  const sheet = readReviewSheet(md);
  const prs = new Set(sheet.map(h => h.pr));
  rep.check(sheet.length >= 4 && prs.has('1') && prs.has('2'), `Phiếu có ít nhất 4 góp ý đã điền đủ 8 cột, có cả PR 1 và PR 2 (đang có ${sheet.length})`);
  const badForm = sheet.filter(h => !h.pr || !CHECKLIST.some(m => h.itemLower.startsWith(m)) || !/^(critical|important|minor)\b/i.test(h.severity.replace(/[*`]/g, '')));
  rep.check(sheet.length > 0 && badForm.length === 0, 'Mỗi góp ý ghi PR 1 hoặc 2, một mục của checklist, mức Critical / Important / Minor',
    `Dòng chưa đúng: ${badForm.slice(0, 3).map(h => `${h.pr} | ${h.item} | ${h.severity}`).join('; ')}`);
  // File:dòng phải là một dòng có thật trong bản của PR đó.
  const badLoc = [];
  for (const h of sheet) {
    const m = /([\w./-]+\.(?:c|m)?js):(\d+)/.exec(h.fileLine);
    const branchName = BRANCH_OF[h.pr];
    if (!m || !branchName) { badLoc.push(`${h.fileLine} (chưa có dạng tệp:dòng)`); continue; }
    const text = readFileAt(repo, branchName, m[1]);
    const n = text === null ? 0 : text.replace(/\n$/, '').split('\n').length;
    if (text === null) badLoc.push(`${m[1]} không có trên nhánh ${branchName}`);
    else if (Number(m[2]) < 1 || Number(m[2]) > n) badLoc.push(`${m[1]}:${m[2]} (tệp chỉ có ${n} dòng trên ${branchName})`);
  }
  rep.check(sheet.length > 0 && badLoc.length === 0, 'Mỗi File:dòng chỉ vào một dòng có thật của tệp trên nhánh PR tương ứng', badLoc.slice(0, 4).join('; '));
  rep.check(sheet.length > 0 && sheet.every(h => hasCommand(h.evidence)), 'Mỗi góp ý có bằng chứng là lệnh đã chạy (trong dấu backtick) và kết quả');
  rep.check(['1', '2'].every(k => sheet.some(h => h.pr === k && h.itemLower.startsWith('bảo mật'))),
    'Có góp ý mục Bảo mật cho cả PR 1 và PR 2 (soát SQL injection, lộ secret ở cả hai PR)');
  rep.check(sheet.some(h => h.itemLower.startsWith('xử lý lỗi')), 'Có góp ý mục Xử lý lỗi (soát lỗi bị nuốt)');
  rep.check(sheet.some(h => /\bmain\b/i.test(h.evidence) && /\bPR\b|nhánh/i.test(h.evidence)),
    'Có ít nhất một góp ý so cùng một lệnh trên main và trên nhánh PR (đổi hành vi mà npm test không bắt)');
  const verdicts = [1, 2].map(k => bulletValue(md, `PR ${k}, Ready to merge`).replace(/[*`]/g, ''));
  rep.check(verdicts.every(x => /^(yes|no|with fixes)\b/i.test(x)), 'Kết luận Ready to merge (Yes / No / With fixes) cho cả PR 1 và PR 2', `Đang ghi: "${verdicts.join('", "')}"`);
  const clash = [1, 2].filter((k, i) => /^yes\b/i.test(verdicts[i]) && sheet.some(h => h.pr === String(k) && /^critical/i.test(h.severity.replace(/[*`]/g, ''))));
  rep.check(clash.length === 0, 'Kết luận khớp góp ý: PR còn góp ý Critical thì không thể là Yes', `PR ${clash.join(', ')} ghi Yes mà còn Critical.`);
  rep.check(isFilled(bulletValue(md, 'PR 1, nhánh')) && isFilled(bulletValue(md, 'PR 2, nhánh')), 'Đã ghi mã commit của hai PR ở đầu phiếu');
}

run();
process.exit(rep.print());
