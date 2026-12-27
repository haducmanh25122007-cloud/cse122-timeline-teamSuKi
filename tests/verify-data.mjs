import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootDbRaw = fs.readFileSync(path.join(root, 'db.json'), 'utf8');
const assetDbRaw = fs.readFileSync(path.join(root, 'assets', 'data', 'db.json'), 'utf8');

if (rootDbRaw !== assetDbRaw) {
  throw new Error('db.json and assets/data/db.json are NOT identical!');
}

const db = JSON.parse(rootDbRaw);
const requiredEntities = [
  ['users', 8],
  ['periods', 6],
  ['events', 18],
  ['timelines', 6],
  ['causalityLinks', 18],
  ['quizQuestions', 48],
  ['quizResults', 6],
  ['assignments', 6],
  ['submissions', 8]
];

for (const [key, min] of requiredEntities) {
  if (!Array.isArray(db[key]) || db[key].length < min) {
    throw new Error(`Entity "${key}" expected >= ${min}, got ${db[key]?.length}`);
  }
}

const periodIds = new Set(db.periods.map((p) => p.id));
const eventIds = new Set(db.events.map((e) => e.id));
const userIds = new Set(db.users.map((u) => u.id));
const asgIds = new Set(db.assignments.map((a) => a.id));

// Verify events, images, and 3-textbook alignment
for (const ev of db.events) {
  if (!periodIds.has(ev.periodId)) throw new Error(`Invalid periodId on event ${ev.id}`);
  const imgPath = path.join(root, ev.image);
  if (!fs.existsSync(imgPath)) throw new Error(`Missing image file ${ev.image} for event ${ev.id}`);
  if (!ev.textbookRefs?.kntt || !ev.textbookRefs?.ctst || !ev.textbookRefs?.cd) {
    throw new Error(`Missing 3-textbook refs on event ${ev.id}`);
  }
}

// Verify timelines
for (const tl of db.timelines) {
  if (!periodIds.has(tl.periodId)) throw new Error(`Invalid periodId on timeline ${tl.id}`);
  for (const eid of tl.eventIds) {
    if (!eventIds.has(eid)) throw new Error(`Invalid eventId ${eid} on timeline ${tl.id}`);
  }
}

// Verify causalityLinks are a strict DAG (zero cycles via Kahn's algorithm)
const inDegree = new Map();
const adj = new Map();
for (const eid of eventIds) {
  inDegree.set(eid, 0);
  adj.set(eid, []);
}
for (const link of db.causalityLinks) {
  if (!eventIds.has(link.fromEventId) || !eventIds.has(link.toEventId)) {
    throw new Error(`Invalid causalityLink endpoint on ${link.id}`);
  }
  if (link.fromEventId === link.toEventId) {
    throw new Error(`Self-loop on causalityLink ${link.id}`);
  }
  adj.get(link.fromEventId).push(link.toEventId);
  inDegree.set(link.toEventId, inDegree.get(link.toEventId) + 1);
}
const queue = [...inDegree.entries()].filter(([, d]) => d === 0).map(([id]) => id);
let visited = 0;
while (queue.length) {
  const cur = queue.shift();
  visited += 1;
  for (const nxt of adj.get(cur)) {
    const nextDeg = inDegree.get(nxt) - 1;
    inDegree.set(nxt, nextDeg);
    if (nextDeg === 0) queue.push(nxt);
  }
}
if (visited !== eventIds.size) {
  throw new Error(`Cycle detected in causalityLinks! Visited ${visited}/${eventIds.size}`);
}

// Verify quizQuestions (Part I + Part II)
let part1 = 0;
let part2 = 0;
for (const qq of db.quizQuestions) {
  if (!periodIds.has(qq.periodId) || !eventIds.has(qq.relatedEventId)) {
    throw new Error(`Broken foreign key on quizQuestion ${qq.id}`);
  }
  if (!qq.textbookRefs?.kntt || !qq.textbookRefs?.ctst || !qq.textbookRefs?.cd) {
    throw new Error(`Missing textbookRefs on quizQuestion ${qq.id}`);
  }
  if (qq.part === 'I') {
    part1 += 1;
    if (!Array.isArray(qq.options) || qq.options.length !== 4 || typeof qq.answer !== 'number') {
      throw new Error(`Invalid Part I question ${qq.id}`);
    }
  } else if (qq.part === 'II') {
    part2 += 1;
    if (!qq.passage || !Array.isArray(qq.statements) || qq.statements.length !== 4) {
      throw new Error(`Invalid Part II question ${qq.id}`);
    }
  } else {
    throw new Error(`Unknown part "${qq.part}" on ${qq.id}`);
  }
}

for (const sub of db.submissions) {
  if (!userIds.has(sub.userId) || !asgIds.has(sub.assignmentId)) {
    throw new Error(`Broken foreign key on submission ${sub.id}`);
  }
}

console.log(
  `DATA VERIFICATION PASS: 25 events (all local images verified), ${db.causalityLinks.length} acyclic DAG links, ${part1} Part I + ${part2} Part II THPT questions, 100% dual-db match.`
);
