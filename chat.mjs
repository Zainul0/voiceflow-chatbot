import 'dotenv/config';
import readline from 'readline';
import { v4 as uuidv4 } from 'uuid';
import { launch, interact, reset, extractText, extractChoices } from './src/voiceflow.mjs';

const userId = uuidv4();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function prompt(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

function printTraces(traces) {
  const text = extractText(traces);
  if (text) console.log(`\nAgent: ${text}`);

  const choices = extractChoices(traces);
  if (choices.length) {
    console.log('\nOptions:');
    choices.forEach((c, i) => console.log(`  [${i + 1}] ${c}`));
  }

  const ended = traces.some((t) => t.type === 'end');
  return ended;
}

async function main() {
  if (!process.env.VOICEFLOW_API_KEY || process.env.VOICEFLOW_API_KEY === 'VF.DM.your_key_here') {
    console.error('Error: VOICEFLOW_API_KEY is not set. Copy .env.example to .env and fill in your key.');
    process.exit(1);
  }

  console.log('Voiceflow CLI Chatbot');
  console.log('Session ID:', userId);
  console.log('Type your message and press Enter. Type "exit" to quit, "reset" to restart.\n');

  const openingTraces = await launch(userId);
  const ended = printTraces(openingTraces);
  if (ended) {
    console.log('\n[Conversation ended]');
    rl.close();
    return;
  }

  while (true) {
    const input = (await prompt('\nYou: ')).trim();

    if (!input) continue;

    if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
      console.log('Goodbye!');
      break;
    }

    if (input.toLowerCase() === 'reset') {
      await reset(userId);
      console.log('[Session reset — starting fresh]');
      const traces = await launch(userId);
      printTraces(traces);
      continue;
    }

    const traces = await interact(userId, { type: 'text', payload: input });
    const conversationEnded = printTraces(traces);

    if (conversationEnded) {
      console.log('\n[Conversation ended. Type "reset" to start again or "exit" to quit.]');
    }
  }

  rl.close();
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
