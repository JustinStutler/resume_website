// shared look for the readme pictures (make-diagram.mjs, make-runs-on.mjs)

// both transparent with colored borders and icons only; github shows the one that fits the
// viewer's theme, since near-white text would vanish on a light page
export const themes = {
    light: {
        ink: '#1f2328', soft: '#59636e', box: 'none', line: '#8c959f99', home: 'none',
        answer: '#2f9e5f', prepared: '#a8862a', refused: '#d9604f', unsure: '#c96f2a', offline: '#8c959f', main: '#2f9e5f'
    },
    // the website's own palette (wiki.css): usf green and gold highlights, warm grays
    dark: {
        ink: '#f5f4ee', soft: '#c9c6ba', box: 'none', line: '#9a968999', home: 'none',
        answer: '#4faa80', prepared: '#f3d9ab', refused: '#e8896b', unsure: '#e0a458', offline: '#9a9689', main: '#4faa80'
    }
};

export const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const font = `font-family="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif"`;
export const serif = `font-family="Georgia,'Times New Roman',serif"`;
