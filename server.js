const http = require('http');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..');
const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.mp4': 'video/mp4',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.eot': 'application/vnd.ms-fontobject',
    '.otf': 'font/otf',
    '.wasm': 'application/wasm'
};

const server = http.createServer((request, response) => {
    // Basic routing
    let urlPath = request.url;
    if (urlPath.includes('?')) {
        urlPath = urlPath.split('?')[0];
    }

    let filePath = path.join(dir, decodeURIComponent(urlPath === '/' ? '/The Wedding of Aisyah Faiz.html' : urlPath));
    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                response.writeHead(404, { 'Content-Type': 'text/plain' });
                response.end('404 Not Found: ' + filePath, 'utf-8');
            } else {
                response.writeHead(500);
                response.end('Sorry, check with the site admin for error: ' + error.code + ' ..\n');
            }
        } else {
            response.writeHead(200, { 'Content-Type': contentType });
            response.end(content, 'utf-8');
        }
    });
});

const PORT = 8123;
server.listen(PORT, () => {
    console.log(`Server running at http://127.0.0.1:${PORT}/`);
});
