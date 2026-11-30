'use strict';
const fs = require('fs');
const shell = fs.readFileSync('assets/shell.js', 'utf8');
const hub = fs.readFileSync('assets/hub.js', 'utf8');
const idx = fs.readFileSync('index.html', 'utf8');
const topics = fs.readFileSync('topics.html', 'utf8');
const stackStart = hub.indexOf('var STACKS');
const stackBlock = hub.slice(stackStart, hub.indexOf('};', stackStart));
const report = {
  shellCatalogRows: (shell.match(/\['[^']+\.html', '[^']+'\]/g) || []).length,
  shellIconEntries: (shell.match(/^  "[^"]+\.html":/gm) || []).length,
  hubStackRows: (stackBlock.match(/^\s+(?:'[^']+'|[a-z]+): \[/gm) || []).length,
  indexCards: (idx.match(/class="am-card"/g) || []).length,
  indexStackChips: (idx.match(/class="am-chip am-stack-chip"/g) || []).length,
  topicGuideGroups: (topics.match(/<details class="am-tg"/g) || []).length,
  sitemapUrls: (fs.readFileSync('sitemap.xml', 'utf8').match(/<loc>/g) || []).length,
  searchDocuments: JSON.parse(fs.readFileSync('searchindex.json', 'utf8')).length,
  manifestDescription: JSON.parse(fs.readFileSync('manifest.json', 'utf8')).description,
};
console.log(JSON.stringify(report, null, 2));
