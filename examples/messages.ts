import { WhatsAppMessageNormalizer } from '../src/index';
import * as fs from 'fs';
import * as path from 'path';

// Load messages from the converted JSON file
const messagesPath = path.join(__dirname, 'messages-test.json');
const allMessages = JSON.parse(fs.readFileSync(messagesPath, 'utf-8'));

const runExamples = () => {
  console.log(`\n📊 Total messages loaded: ${allMessages.length}\n`);
  
  // Process first 10 valid messages
  let processed = 0;
  let errors = 0;
  const normalizedMessages: any[] = [];
  
  for (let i = 0; i < allMessages.length ; i++) {
    const msg = allMessages[i];
    
    // Skip empty or invalid messages
    if (!msg || !msg.key || !msg.message) {
      continue;
    }
    
    try {
      console.log(`\n--- Message ${processed + 1} ---`);
      console.log(`ID: ${msg.key.id}`);
      console.log(`From: ${msg.key.remoteJid}`);
      console.log(`FromMe: ${msg.key.fromMe}`);
      
      const normalized = WhatsAppMessageNormalizer.normalize(msg);
      normalizedMessages.push(normalized);
      
      console.log(`Type: ${normalized.type}`);
      if (normalized.body) {
        console.log(`Body: ${normalized.body.substring(0, 100)}${normalized.body.length > 100 ? '...' : ''}`);
      }
      if (normalized.media) {
        console.log(`Media: ${normalized.media.mimetype || 'unknown'}`);
      }
      
      processed++;
    } catch (error: any) {
      errors++;
      console.error(`Error processing message ${i}:`, error.message);
    }
  }
  
  // Save normalized messages to JSON file for audit
  const outputPath = path.join(__dirname, 'normalized-messages.json');
  fs.writeFileSync(outputPath, JSON.stringify(normalizedMessages, null, 2), 'utf-8');
  
  console.log(`\n\n✅ Successfully processed: ${processed} messages`);
  console.log(`❌ Errors: ${errors}`);
  console.log(`💾 Normalized messages saved to: ${outputPath}`);
};

runExamples();
