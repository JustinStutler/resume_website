// Which skills were used where. The Skills page, the project rows and the project pages
// all read from here, so a skill and its projects always agree.
// `used` lists wiki page ids: projects, a job, or this website. Only add a link the
// matching page supports. `also` holds skills with no page here to point to.
import { projects } from './projects-data.js';

const ALBUM = 'deep-learning-capstone';
const CONNECT4 = 'transformer-rl-agent';
const FACES = 'facial-recognition';
const ROBOT = 'robot-localization';
const HOUSES = 'house-prices';
const DOMINOES = 'uninformed-informed-search';
const WEBAPP = 'senior-capstone';
const MAGMUTUAL = 'magmutual-insurance';
const SITE = 'about-this-website';

export const places = [
    ...projects.map(({ id, title, context, image }) => ({ id, title, context, isProject: true, picture: 'assets/projects/' + image })),
    { id: SITE, title: 'This website', context: 'Self-hosted AI assistant · 2026', icon: SITE },
    { id: MAGMUTUAL, title: 'MagMutual Insurance', context: 'Software developer · 2020', picture: 'assets/home/magmutual-mark.svg' }
];

export const skillGroups = [
    { id: 'llm', title: 'LLM Applications', skills: [
        { name: 'Retrieval (RAG)', used: [SITE] },
        { name: 'Ollama', used: [SITE] },
        { name: 'Prompt design', used: [SITE] },
        { name: 'Grounded answers', used: [SITE] },
        { name: 'Hybrid search', used: [SITE] },
        { name: 'Embeddings', used: [SITE] }
    ], also: ['Natural language processing'] },
    { id: 'deep-learning', title: 'Deep Learning & Vision', skills: [
        { name: 'PyTorch', used: [CONNECT4, ALBUM] },
        { name: 'TensorFlow/Keras', used: [FACES] },
        { name: 'Transformers', used: [CONNECT4, ALBUM] },
        { name: 'Reinforcement learning', used: [CONNECT4] },
        { name: 'Computer vision', used: [ALBUM, FACES] },
        { name: 'CNNs', used: [ALBUM, FACES] },
        { name: 'ResNets', used: [ALBUM] },
        { name: 'Transfer learning', used: [ALBUM] },
        { name: 'Hugging Face', used: [ALBUM] },
        { name: 'Ablation studies', used: [ALBUM] }
    ], also: ['OpenCV', 'YOLO'] },
    { id: 'machine-learning', title: 'Machine Learning & Statistics', skills: [
        { name: 'scikit-learn', used: [HOUSES, FACES, ALBUM] },
        { name: 'XGBoost', used: [HOUSES] },
        { name: 'LightGBM', used: [HOUSES] },
        { name: 'CatBoost', used: [HOUSES] },
        { name: 'Optuna', used: [HOUSES] },
        { name: 'Ensembles', used: [HOUSES] },
        { name: 'Regression', used: [HOUSES] },
        { name: 'Feature engineering', used: [HOUSES] },
        { name: 'Cross-validation', used: [HOUSES] },
        { name: 'Support vector machines', used: [FACES, HOUSES] },
        { name: 'PCA', used: [FACES, HOUSES] }
    ], also: ['Hypothesis testing'] },
    { id: 'search', title: 'Search & Probabilistic AI', skills: [
        { name: 'A* search', used: [DOMINOES] },
        { name: 'Iterative deepening', used: [DOMINOES] },
        { name: 'Heuristic design', used: [DOMINOES] },
        { name: 'Particle filtering', used: [ROBOT] },
        { name: 'Bayesian inference', used: [ROBOT] },
        { name: 'Monte Carlo methods', used: [ROBOT] }
    ], also: [] },
    { id: 'languages', title: 'Languages & Data', skills: [
        { name: 'Python', used: [CONNECT4, ALBUM, HOUSES, FACES, ROBOT, DOMINOES, SITE, MAGMUTUAL] },
        { name: 'JavaScript', used: [SITE, WEBAPP] },
        { name: 'SQL', used: [WEBAPP] },
        { name: 'Go', used: [MAGMUTUAL] },
        { name: 'PHP', used: [WEBAPP] },
        { name: 'NumPy', used: [ALBUM, HOUSES, FACES, ROBOT] },
        { name: 'Pandas', used: [HOUSES] },
        { name: 'Matplotlib', used: [ALBUM, HOUSES, FACES] },
        { name: 'Seaborn', used: [ALBUM, HOUSES] }
    ], also: [] },
    { id: 'software', title: 'Web & Software', skills: [
        { name: 'Full-stack development', used: [SITE, MAGMUTUAL, WEBAPP] },
        { name: 'Flask', used: [SITE] },
        { name: 'REST APIs', used: [SITE] },
        { name: 'HTML/CSS', used: [SITE, WEBAPP] },
        { name: 'MySQL', used: [WEBAPP] },
        { name: 'Git', used: [SITE] },
        { name: 'Agile', used: [MAGMUTUAL] }
    ], also: ['React', 'Django', 'Node.js', 'MongoDB', 'JIRA', 'Confluence'] }
];

const allSkills = skillGroups.flatMap(group => group.skills);
const matches = (text, query) => text.toLowerCase().includes(query);

export const findSkill = name => allSkills.find(skill => skill.name.toLowerCase() === String(name).toLowerCase());
export const findPlace = id => places.find(place => place.id === id);
export const skillsUsedIn = id => allSkills.filter(skill => skill.used.includes(id)).map(skill => skill.name);
export const skillHref = name => '#/wiki/skills?skill=' + encodeURIComponent(name);

/**
 * Skill groups narrowed to a search and/or one place. A search matches a skill by its own
 * name, or by the title of somewhere it was used, so "connect" finds the Connect 4 skills.
 * Empty groups are dropped.
 */
export function filterSkills({ query = '', place = null } = {}) {
    const q = query.trim().toLowerCase();
    const hits = skill => !q || matches(skill.name, q)
        || skill.used.some(id => matches(findPlace(id).title, q));
    return skillGroups.map(group => ({
        ...group,
        skills: group.skills.filter(skill => (!place || skill.used.includes(place)) && hits(skill)),
        also: place ? [] : group.also.filter(name => !q || matches(name, q))
    })).filter(group => group.skills.length || group.also.length);
}
