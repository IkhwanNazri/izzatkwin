const fs = require('fs');
const path = require('path');

const filesDir = __dirname;
const htmlFile = path.join(filesDir, '../The Wedding of Aisyah Faiz.html');

// 1. Rename files
const files = fs.readdirSync(filesDir);
files.forEach(f => {
    if (f.endsWith('.js.download')) {
        const newName = f.replace('.js.download', '.js');
        fs.renameSync(path.join(filesDir, f), path.join(filesDir, newName));
        console.log(`Renamed ${f} to ${newName}`);
    }
});

// 2. Update HTML
let html = fs.readFileSync(htmlFile, 'utf8');
html = html.replace(/\.js\.download/g, '.js');
fs.writeFileSync(htmlFile, html, 'utf8');
console.log('HTML updated');
