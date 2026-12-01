const commons = 'https://commons.wikimedia.org/wiki/File:';
const photo = (file, title, author, license, licenseUrl, alt) => ({
    src: 'assets/schools/' + file + '.jpg', source: commons + encodeURIComponent(title), author, license, licenseUrl, alt
});
// School logos (school-photos 2.0.0): shown beside each school name and on the home timeline.
const logo = (file, school, title, author, license, licenseUrl) => ({
    src: 'assets/schools/' + file, alt: school + ' logo', source: commons + encodeURIComponent(title), author, license, licenseUrl
});
const PD = 'https://creativecommons.org/publicdomain/mark/1.0/';
export const logos = {
    usf: logo('usf-logo.png', 'University of South Florida', 'Official USF Bulls Athletic Logo.png', 'USF Athletics', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'),
    ksu: logo('ksu-logo.png', 'Kennesaw State University', 'Kennesaw State Owls logo.svg', 'Kennesaw State University', 'Public domain', PD),
    ung: logo('ung-logo.png', 'University of North Georgia', 'North georgia logo 2024.png', 'University of North Georgia', 'Public domain', PD),
    milton: logo('milton-logo.png', 'Milton High School', 'Milton High School (Georgia) logo.svg', 'Milton High School', 'Public domain', PD)
};
const usf = photo('usf', 'Usf tampa overlook.jpg', 'FightingRaven531', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'Overlooking the University of South Florida Tampa campus');
export const schools = [
    { id: 'education-milton-high-school', label: 'Milton High School', stage: 'High school', years: '2014 - 2018', logo: logos.milton, photo: photo('milton', 'Milton High School (Milton GA).JPG', 'Thomson200', 'CC0', 'https://creativecommons.org/publicdomain/zero/1.0/', 'Milton High School in Milton, Georgia') },
    { id: 'education-university-of-north-georgia', label: 'University of North Georgia', stage: 'General education', years: '2019', logo: logos.ung, photo: photo('ung', 'Price Memorial Hall 3.JPG', 'ZachJBeavers', 'CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/', 'Price Memorial Hall at the University of North Georgia, Dahlonega campus') },
    { id: 'education-kennesaw-state-university', label: 'Kennesaw State University', stage: 'Computer science', years: '2019 - 2021', logo: logos.ksu, photo: photo('kennesaw', 'Kennesaw State Burruss Building.jpg', 'Thejerm', 'CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/', 'Burruss Building viewed across the Kennesaw State campus green') },
    { id: 'education-usf-undergraduate', label: 'University of South Florida · Undergraduate', stage: 'Undergraduate', years: '2022 - 2024', logo: logos.usf, photo: usf },
    { id: 'education-usf-graduate', label: 'University of South Florida · Graduate', stage: 'Graduate', years: '2025 - 2026', logo: logos.usf, photo: usf }
].reverse();
