// Career: what I'm looking for, then each job on a timeline. Facts follow the wiki pages of the same id.
import { node, buildSkillChips } from './project-parts.js';
import { buildLinkButton } from './link-button.js';
import { skillsUsedIn } from './skills-data.js';

export const jobs = [
    { id: 'magmutual-insurance', title: 'MagMutual Insurance', years: '2020', note: 'Software Developer Intern, then Contractor · May - Dec 2020',
      points: [
          'Built Python and Go backend services on a team of 4 engineers.',
          'Worked across the full stack on a large web application, in an Agile team.',
          'Started as a summer intern and stayed on as a contractor.'
      ],
      took: 'It taught me how real software gets built, and it’s why I chose the web development concentration at USF.' },
    { id: 'piehole', title: 'PieHole', years: '2016 - 2018', note: 'Operations Manager · May 2016 - Jul 2018',
      points: [
          'Ran daily operations and inventory for a high-volume food service business.',
          'Led a team and kept quality consistent.'
      ],
      took: 'The management and organizing skills carry into my technical work.' }
];

const ACTIONS = [
    { kind: 'resume', text: 'Resume', href: 'pdfs/Justin-Stutler-Resume.pdf' },
    { kind: 'linkedin', text: 'LinkedIn', href: 'https://www.linkedin.com/in/justinstutler' },
    { text: 'See my projects', href: '#/wiki/projects' }
];

function buildGoal() {
    const body = node('div', 'career-goal');
    body.append(node('p', '', 'I’m looking for an AI Engineer role in Tampa or remote. I finished my graduate AI studies at USF in 2026 and want to build AI systems end to end, from the model to the software around it.'));
    const actions = node('div', 'career-actions');
    actions.append(...ACTIONS.map(buildLinkButton));
    body.append(actions);
    return body;
}

function buildJob({ id, points, took }) {
    const body = node('div', 'career-job');
    const list = node('ul');
    for (const point of points) list.append(node('li', '', point));
    body.append(list, node('p', 'career-took', took));
    const skills = skillsUsedIn(id);
    if (skills.length) body.append(buildSkillChips(skills));
    return body;
}

/** @returns {{ meta: { id: string, title: string }, note: string, body: HTMLElement }[]} */
export function buildCareer() {
    return [
        { meta: { id: 'career-direction', title: 'Next: AI Engineer' }, contents: { note: 'Next', label: 'AI Engineer' }, note: 'Tampa, FL or remote', body: buildGoal() },
        ...jobs.map(job => ({ meta: { id: job.id, title: job.title }, contents: { note: job.years }, note: job.note, body: buildJob(job) }))
    ];
}
