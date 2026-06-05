const express = require('express');
const { spawnSync } = require('child_process');
const path = require('path');
const app = express();

app.use(express.json());

app.post('/v1/audio/speech', (req, res) => {
  const {
    input,
    model,
    response_format = 'wav',
    speed = 1.0,
    noise_scale,
    noise_scale_w,
    sentence_silence,
  } = req.body;

  if (!model || typeof model !== 'string' || path.basename(model) !== model) {
    return res.status(400).json({ error: 'model is required and must be a model name' });
  }

  if (!input || typeof input !== 'string') {
    return res.status(400).json({ error: 'input is required and must be a string' });
  }

  if (response_format !== 'wav') {
    return res.status(400).json({ error: 'only wav response_format is supported' });
  }

  const piperArgs = [
    '--model', `models/${model}.onnx`,
    '--output_file', '-'
  ];

  const numericSpeed = Number(speed);
  if (Number.isFinite(numericSpeed) && numericSpeed > 0) {
    piperArgs.push('--length_scale', String(1 / numericSpeed));
  }

  const numericNoiseScale = Number(noise_scale);
  if (Number.isFinite(numericNoiseScale)) {
    piperArgs.push('--noise_scale', String(numericNoiseScale));
  }

  const numericNoiseScaleW = Number(noise_scale_w);
  if (Number.isFinite(numericNoiseScaleW)) {
    piperArgs.push('--noise_w', String(numericNoiseScaleW));
  }

  const numericSentenceSilence = Number(sentence_silence);
  if (Number.isFinite(numericSentenceSilence) && numericSentenceSilence >= 0) {
    piperArgs.push('--sentence-silence', String(numericSentenceSilence));
  }

  const piper = spawnSync('./piper/piper', piperArgs, {
    input,
    stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 100 * 1024 * 1024
  });

  if (piper.error || piper.status !== 0) {
    const stderr = piper.stderr ? piper.stderr.toString('utf8') : '';
    console.error('Piper failed:', piper.error || stderr);
    return res.status(500).json({
      error: 'piper failed to synthesize audio',
      detail: stderr.trim() || String(piper.error || `exit status ${piper.status}`)
    });
  }

  res.set('Content-Type', 'audio/wav');
  res.set('Content-Length', String(piper.stdout.length));
  res.send(piper.stdout);
});

app.listen(8000, () => console.log('Listening on 8000...'));
