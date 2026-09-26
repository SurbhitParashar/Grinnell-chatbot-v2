import { writeFile } from 'node:fs/promises';
import { allTopics } from '../knowledge.js';
import { answerFor, campuses } from '../data.js';

const categories = [...new Set(allTopics.map(topic => topic.category))];
let doc = '# Campus student question bank\n\n';
doc += `${allTopics.length} topics · ${allTopics.reduce((n, t) => n + t.questions.length, 0)} example questions. Generated from the same knowledge base used by the app.\n\n`;
doc += 'All locations, prices, dates, schedules, and policies below are fictional MVP examples. This is a broad starting set, not an exhaustive list of every possible student question. The app has no live college database or personal student records.\n\n';
for (const category of categories) {
  doc += `## ${category}\n\n`;
  for (const topic of allTopics.filter(t => t.category === category)) {
    const answer = answerFor(topic.questions[0], campuses[0], 'Student');
    doc += `### ${topic.id}\n\nExample questions:\n\n${topic.questions.map(q => `- ${q}`).join('\n')}\n\n`;
    doc += `**${answer.title}**\n\n${answer.text}\n\n`;
    if (answer.details) doc += answer.details.map(([k,v]) => `- **${k}:** ${v}`).join('\n') + '\n\n';
    if (answer.events) doc += answer.events.map(e => `- **${e.title}:** ${e.time}; ${e.place}; ${e.price}. The in-app Register action opens a simulated registration form.`).join('\n') + '\n\n';
    if (answer.direction) doc += `Directions: ${answer.direction}\n\n`;
  }
}
await writeFile(new URL('../QUESTION_BANK.md', import.meta.url), doc);
console.log(`Prepared ${allTopics.length} topics in QUESTION_BANK.md.`);
