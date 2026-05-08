import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import { interact, launch, reset, extractText, extractChoices } from './src/voiceflow.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
  const { userId, message } = req.body;
  if (!userId || !message) {
    return res.status(400).json({ error: 'userId and message are required' });
  }
  try {
    const traces = await interact(userId, { type: 'text', payload: message });
    res.json({
      text: extractText(traces),
      choices: extractChoices(traces),
      ended: traces.some((t) => t.type === 'end'),
      traces,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/launch', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  try {
    const traces = await launch(userId);
    res.json({
      text: extractText(traces),
      choices: extractChoices(traces),
      ended: traces.some((t) => t.type === 'end'),
      traces,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reset', async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  try {
    await reset(userId);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Voiceflow web chatbot running at http://localhost:${PORT}`);
});
