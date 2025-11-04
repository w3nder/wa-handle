import { WhatsAppMessageNormalizer } from '../src/index';
import * as fs from 'fs';
import * as path from 'path';

const messagesPath = path.join(__dirname, 'messages-test.json');
const messages = JSON.parse(fs.readFileSync(messagesPath, 'utf-8'));

console.log(`📊 Loaded ${messages.length} messages from CSV\n`);

let successCount = 0;
let errorCount = 0;
const typeStats: Record<string, number> = {};

// Process first 10 messages as examples
const samplesToShow = 5;
let samplesShown = 0;

for (let i = 0; i < messages.length; i++) {
  const msg = messages[i];
  
  // Skip empty or malformed messages
  if (!msg || !msg.key || !msg.message) {
    errorCount++;
    continue;
  }

  try {
    const normalized = WhatsAppMessageNormalizer.normalize(msg);
    
    // Track message types
    typeStats[normalized.type] = (typeStats[normalized.type] || 0) + 1;
    successCount++;

    // Show first few examples
    if (samplesShown < samplesToShow) {
      console.log(`--- Message ${i + 1}: ${normalized.type.toUpperCase()} ---`);
      console.log(`From: ${normalized.remoteJid} (${normalized.fromMe ? 'me' : 'them'})`);
      console.log(`Group: ${normalized.isGroup ? 'Yes' : 'No'}`);
      
      if (normalized.body) {
        const preview = normalized.body.length > 100 
          ? normalized.body.substring(0, 100) + '...' 
          : normalized.body;
        console.log(`Body: ${preview}`);
      }
      
      if (normalized.media) {
        console.log(`Media: ${normalized.media.mimetype || 'unknown'}`);
      }
      
      if (normalized.quoted) {
        console.log(`Quoted: ${normalized.quoted.type} from ${normalized.quoted.participant || 'unknown'}`);
      }
      
      console.log('');
      samplesShown++;
    }

  } catch (error: any) {
    errorCount++;
    if (errorCount <= 3) {
      console.error(`❌ Error processing message ${i + 1}:`, error.message);
    }
  }
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('📈 PROCESSING SUMMARY');
console.log('='.repeat(60));
console.log(`✅ Successfully processed: ${successCount}`);
console.log(`❌ Errors: ${errorCount}`);
console.log(`📊 Total messages: ${messages.length}\n`);

console.log('📋 Message Type Distribution:');
Object.entries(typeStats)
  .sort((a, b) => b[1] - a[1])
  .forEach(([type, count]) => {
    const percentage = ((count / successCount) * 100).toFixed(1);
    console.log(`  ${type.padEnd(15)} ${count.toString().padStart(4)} (${percentage}%)`);
  });

console.log('\n✨ Done!\n');
