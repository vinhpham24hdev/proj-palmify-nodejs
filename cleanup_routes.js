import fs from 'fs';

// Read the routes file
const content = fs.readFileSync('server/routes.ts', 'utf8');
const lines = content.split('\n');

// Find all comment markers indicating moved endpoints
const movedComments = [];
lines.forEach((line, index) => {
  if (line.includes('moved to server/api/orders.ts')) {
    movedComments.push({ 
      line: index, 
      text: line.trim(),
      type: 'orders'
    });
  }
});

console.log('Found moved endpoint comments:', movedComments.length);

// Find orphaned code blocks that follow "moved" comments
const blocksToRemove = [];
movedComments.forEach(comment => {
  let startLine = comment.line + 1;
  let endLine = startLine;
  let braceCount = 0;
  let inBlock = false;
  
  // Look for code that follows the comment (skip empty lines)
  while (endLine < lines.length && lines[endLine].trim() === '') {
    endLine++;
  }
  
  if (endLine >= lines.length) return;
  
  // Check if this looks like orphaned code (starts with whitespace and has content)
  const firstContentLine = lines[endLine];
  if (firstContentLine.trim().length === 0) return;
  
  // Start scanning for a complete block
  let scanLine = endLine;
  while (scanLine < lines.length) {
    const line = lines[scanLine];
    
    // Count braces to find block boundaries
    for (let char of line) {
      if (char === '{') braceCount++;
      if (char === '}') braceCount--;
    }
    
    // If we hit another comment marker or a new endpoint definition, stop
    if (line.includes('moved to server/api') || 
        line.includes('app.get(') || 
        line.includes('app.post(') || 
        line.includes('app.patch(') || 
        line.includes('app.delete(') ||
        line.includes('app.put(')) {
      if (scanLine > endLine) {
        break;
      }
    }
    
    // If we find a catch block without a try, this is likely orphaned
    if (line.includes('} catch (') && braceCount < 0) {
      // Find the end of this catch block
      while (scanLine < lines.length && !lines[scanLine].includes('});')) {
        scanLine++;
      }
      scanLine++; // Include the closing });
      break;
    }
    
    scanLine++;
    
    // Safety limit
    if (scanLine - endLine > 500) break;
  }
  
  if (scanLine > endLine + 5) { // Only remove substantial blocks
    blocksToRemove.push({
      start: startLine,
      end: scanLine - 1,
      comment: comment.text
    });
  }
});

console.log('Found blocks to remove:', blocksToRemove.length);

// Sort blocks by start line (descending) to remove from bottom up
blocksToRemove.sort((a, b) => b.start - a.start);

// Remove the blocks
let modifiedLines = [...lines];
blocksToRemove.forEach(block => {
  console.log(`Removing lines ${block.start + 1}-${block.end + 1} (${block.comment})`);
  modifiedLines.splice(block.start, block.end - block.start + 1);
});

// Write the cleaned file
const cleanedContent = modifiedLines.join('\n');
fs.writeFileSync('server/routes.ts', cleanedContent);

console.log(`Cleanup complete. Removed ${blocksToRemove.length} orphaned blocks.`);
console.log(`File size: ${lines.length} -> ${modifiedLines.length} lines`);