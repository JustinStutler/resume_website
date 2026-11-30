const commons = 'https://commons.wikimedia.org/wiki/File:';
const photo = (file, title, author, license, licenseUrl, alt) => ({
    src: 'assets/schools/' + file + '.jpg', source: commons + encodeURIComponent(title), author, license, licenseUrl, alt
});
const usf = photo('usf', 'Usf tampa overlook.jpg', 'FightingRaven531', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'Overlooking the University of South Florida Tampa campus');
export const schools = [
    { id: 'education-milton-high-school', label: 'Milton High School', stage: 'High school', years: '2014–2018', photo: photo('milton', 'Milton High School (Milton GA).JPG', 'Thomson200', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/', 'Milton High School in Milton, Georgia') },
    { id: 'education-university-of-north-georgia', label: 'University of North Georgia', stage: 'General education', years: '2018', photo: photo('ung', 'Price Memorial Hall 3.JPG', 'ZachJBeavers', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'Price Memorial Hall at the University of North Georgia, Dahlonega campus') },
    { id: 'education-kennesaw-state-university', label: 'Kennesaw State University', stage: 'Computer science', years: '2019–2021', photo: photo('kennesaw', 'Kennesaw State Burruss Building.jpg', 'Thejerm', 'CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/', 'Burruss Building viewed across the Kennesaw State campus green') },
    { id: 'education-usf-undergraduate', label: 'University of South Florida · Undergraduate', stage: 'Undergraduate', years: '2022–2024', photo: usf },
    { id: 'education-usf-graduate', label: 'University of South Florida · Graduate', stage: 'Graduate · Expected Dec 2026', years: '2025–2026', photo: usf }
].reverse();
