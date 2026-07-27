/* 构建辅助：把 src/ui/web 静态资源拷贝到 dist/ui/web（tsc 只编译 .ts，不会带静态文件） */
const fs = require('fs-extra');
const path = require('path');

const src = path.join(__dirname, '..', 'src', 'ui', 'web');
const dst = path.join(__dirname, '..', 'dist', 'ui', 'web');

fs.copySync(src, dst);
console.log(`已拷贝 web 静态资源: ${src} -> ${dst}`);
