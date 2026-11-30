// Home overview 1.0.0. Facts follow docs/project-conventions.md and the public wiki
// records; full detail stays on the linked pages.
import { schools } from './academics-data.js';

const schoolPhoto = id => schools.find(s => s.id === id)?.photo || null;

export const profile = {
    name: 'Justin Stutler',
    tagline: 'Graduate student in data intelligence and AI at the University of South Florida.',
    portrait: { src: 'assets/home/portrait.jpg', alt: 'Justin Stutler smiling on a balcony above the New York City skyline at dusk' },
    links: [
        { kind: 'github', label: 'GitHub', href: 'https://github.com/JustinStutler' },
        { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/justin-stutler-a72b961a8' },
        { kind: 'email', label: 'Email', href: 'mailto:StutlerJustin@gmail.com' },
        { kind: 'resume', label: 'Resume (PDF)', href: 'pdfs/Resume-3-25-26.pdf' }
    ]
};

// Newest first by start year. `kind` picks the thumbnail: school photo or a career glyph tile.
export const background = [
    { id: 'education-usf-graduate', kind: 'school', years: '2025 - 2026', photo: schoolPhoto('education-usf-graduate'),
      text: 'I am pursuing an M.S. in Data Intelligence and a Graduate Certificate in Artificial Intelligence at the [University of South Florida](#/wiki/education-usf-graduate). My recent [projects](#/wiki/projects) cover computer vision, robotics, statistics, and agents.' },
    { id: 'education-usf-undergraduate', kind: 'school', years: '2022 - 2024', photo: schoolPhoto('education-usf-undergraduate'),
      text: 'I earned a Bachelor of Information Science with a Web Development concentration at the [University of South Florida](#/wiki/education-usf-undergraduate), graduating Cum Laude. My capstone was a full-stack web application with PHP and MySQL.' },
    { id: 'magmutual-insurance', kind: 'work', years: '2020',
      text: 'I joined [MagMutual Insurance](#/wiki/magmutual-insurance) as a Software Developer Intern and stayed on as a Contractor, building Python/Go backend services with a team of four engineers in an Agile environment.' },
    { id: 'education-kennesaw-state-university', kind: 'school', years: '2019 - 2021', photo: schoolPhoto('education-kennesaw-state-university'),
      text: 'I studied Computer Science with an Artificial Intelligence focus at [Kennesaw State University](#/wiki/education-kennesaw-state-university) and made the Honor Roll.' },
    { id: 'education-university-of-north-georgia', kind: 'school', years: '2019', photo: schoolPhoto('education-university-of-north-georgia'),
      text: 'I completed general education coursework at the [University of North Georgia](#/wiki/education-university-of-north-georgia).' },
    { id: 'piehole', kind: 'work', years: '2016 - 2018',
      text: 'I was Operations Manager at [PieHole](#/wiki/piehole), running daily operations, inventory, and a team for a high-volume food service business.' },
    { id: 'education-milton-high-school', kind: 'school', years: '2014 - 2018', photo: schoolPhoto('education-milton-high-school'),
      text: 'I completed the Computer Science and Game Design & Animation pathways at [Milton High School](#/wiki/education-milton-high-school), graduating with honors and 23 hours of AP credit.' }
];

export const bio = 'Justin Stutler is a graduate student in Data Intelligence and Artificial Intelligence at the University of South Florida in Tampa. His work spans computer vision, statistical modeling, search and agents, and full-stack web development, grounded in professional software development experience at MagMutual Insurance.';
