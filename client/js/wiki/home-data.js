// Home overview 1.2.0. Facts follow the public wiki records; full detail stays on the linked pages.
// Timeline thumbnails: school logos and a picture for each job (see assets/schools/CREDITS.md
// and assets/home/CREDITS.md). Entries without one fall back to the career glyph tile.
import { logos } from './academics-data.js';

const LOGOS = Object.fromEntries(Object.entries(logos).map(([key, value]) => [key, { ...value, fit: 'contain' }]));

export const profile = {
    name: 'Justin Stutler',
    role: 'AI Engineer & Information Scientist',
    tagline: 'Interested in making your information accessible and useful',
    place: 'Tampa, FL or remote',
    portrait: { src: 'assets/home/portrait.jpg', alt: 'Justin Stutler smiling on a balcony above the New York City skyline at dusk' },
    links: [
        { kind: 'resume', text: 'Resume', label: 'Resume (PDF)', href: 'pdfs/Justin-Stutler-Resume.pdf' },
        { kind: 'github', text: 'GitHub', label: 'GitHub', href: 'https://github.com/JustinStutler' },
        { kind: 'linkedin', text: 'LinkedIn', label: 'LinkedIn', href: 'https://www.linkedin.com/in/justinstutler' },
        { kind: 'email', text: 'Email', label: 'Copy email address', href: 'mailto:StutlerJustin@gmail.com', copy: 'StutlerJustin@gmail.com' }
    ]
};

// Shown as cards on the home page, in this order.
export const featured = ['transformer-rl-agent', 'deep-learning-capstone', 'house-prices'];

// Newest first by start year. `kind` picks the thumbnail: school photo or a career glyph tile.
export const background = [
    { id: 'education-usf-graduate', kind: 'school', years: '2025 - 2026', photo: LOGOS.usf,
      text: 'I earned an M.S. in Data Intelligence and a Graduate Certificate in Artificial Intelligence at the [University of South Florida](#/wiki/education-usf-graduate). My graduate [projects](#/wiki/projects) covered computer vision, robotics, statistics, and agents.' },
    { id: 'education-usf-undergraduate', kind: 'school', years: '2022 - 2024', photo: LOGOS.usf,
      text: 'I earned a Bachelor of Information Science with a Web Development concentration at the [University of South Florida](#/wiki/education-usf-undergraduate), graduating Cum Laude. My capstone was a full-stack web application with PHP and MySQL.' },
    { id: 'magmutual-insurance', kind: 'work', years: '2020', photo: { src: 'assets/home/magmutual-mark.svg', alt: 'MagMutual logo', fit: 'cover' },
      text: 'I joined [MagMutual Insurance](#/wiki/magmutual-insurance) as a Software Developer Intern and stayed on as a Contractor, building Python/Go backend services with a team of four engineers in an Agile environment.' },
    { id: 'education-kennesaw-state-university', kind: 'school', years: '2019 - 2021', photo: LOGOS.ksu,
      text: 'I studied Computer Science with an Artificial Intelligence focus at [Kennesaw State University](#/wiki/education-kennesaw-state-university) and made the Honor Roll.' },
    { id: 'education-university-of-north-georgia', kind: 'school', years: '2019', photo: LOGOS.ung,
      text: 'I completed general education coursework at the [University of North Georgia](#/wiki/education-university-of-north-georgia).' },
    { id: 'piehole', kind: 'work', years: '2016 - 2018', photo: { src: 'assets/home/piehole-pie.jpg', alt: 'A slice of pie', fit: 'cover' },
      text: 'I was Operations Manager at [PieHole](#/wiki/piehole), running daily operations, inventory, and a team for a high-volume food service business.' },
    { id: 'education-milton-high-school', kind: 'school', years: '2014 - 2018', photo: LOGOS.milton,
      text: 'I completed the Computer Science and Game Design & Animation pathways at [Milton High School](#/wiki/education-milton-high-school), graduating with honors and 23 hours of AP credit.' }
];

export const bio = 'I hold an M.S. in Data Intelligence and a Graduate Certificate in Artificial Intelligence from the University of South Florida in Tampa, where I also earned my Bachelor of Information Science. My work covers computer vision, statistical modeling, search and agents, and full-stack web development, and I have professional software experience from MagMutual Insurance.';
