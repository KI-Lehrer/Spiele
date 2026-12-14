import fs from 'node:fs';
const D = '/tmp/claude-0/dl/mh/d/';
export function loadMH() {
  const V = [], F = []; let grp = '';
  for (const l of fs.readFileSync(D + 'base.obj', 'utf8').split('\n')) {
    if (l.startsWith('v ')) { const a = l.split(/\s+/); V.push([+a[1], +a[2], +a[3]]); }
    else if (l.startsWith('g ')) grp = l.slice(2).trim();
    else if (l.startsWith('f ') && grp === 'body') { const a = l.trim().split(/\s+/).slice(1).map(s => parseInt(s) - 1); for (let i = 1; i + 1 < a.length; i++) F.push(a[0], a[i], a[i + 1]); }
  }
  for (const r of ['caucasian', 'african', 'asian']) {
    for (const l of fs.readFileSync(D + r + '-female-young.target', 'utf8').split('\n')) {
      if (!l || l[0] === '#') continue; const a = l.trim().split(/\s+/); const i = +a[0]; V[i][0] += a[1] / 3; V[i][1] += a[2] / 3; V[i][2] += a[3] / 3;
    }
  }
  // etwas mehr Brust (Ziel «maxcup» zu 40 %), damit die Figur klar weiblich wirkt
  for (const l of fs.readFileSync(D + 'brust.target', 'utf8').split('\n')) { if (!l || l[0] === '#') continue; const a = l.trim().split(/\s+/), i = +a[0]; V[i][0] += a[1] * .4; V[i][1] += a[2] * .4; V[i][2] += a[3] * .4; }
  const sk = JSON.parse(fs.readFileSync(D + 'default.mhskel', 'utf8')), W = JSON.parse(fs.readFileSync(D + 'default_weights.mhw', 'utf8')).weights;
  const joint = n => { const ids = sk.joints[n]; const p = [0, 0, 0]; ids.forEach(i => { p[0] += V[i][0]; p[1] += V[i][1]; p[2] += V[i][2]; }); return p.map(x => x / ids.length); };
  const kids = {}; for (const [n, b] of Object.entries(sk.bones)) (kids[b.parent] = kids[b.parent] || []).push(n);
  const sub = n => [n, ...(kids[n] || []).flatMap(sub)];
  return { V, F, sk, W, joint: (b, e) => joint(b + '____' + e), sub };
}
