// server/ai/videoMontage.js
// Real 1280x720 (16:9) MP4 Video Montage Pipeline using ffmpeg-static
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import { keyVault } from './keyVault.js';

const execFileAsync = promisify(execFile);

export async function renderLessonMp4({ id, title, grade, subject, narrationText, durationSeconds = 8 }) {
  const videosDir = path.resolve(process.cwd(), 'public', 'uploads', 'videos');
  fs.mkdirSync(videosDir, { recursive: true });

  const mp4Path = path.join(videosDir, `${id}.mp4`);
  const srtPath = path.join(videosDir, `${id}.srt`);
  const audioPath = path.join(videosDir, `${id}.mp3`);

  // 1. Write Azerbaijani SRT subtitle file
  const srtContent = `1\n00:00:00,500 --> 00:00:0${Math.max(4, durationSeconds - 1)},500\n${narrationText}\n`;
  fs.writeFileSync(srtPath, srtContent, 'utf8');

  // 2. Try real Azerbaijani TTS (Azure Speech az-AZ-BanuNeural) if configured
  let hasRealAudio = false;
  let ttsStatus = 'no_azure_key';
  const azureKey = process.env.AZURE_SPEECH_KEY || (typeof keyVault?.getKey === 'function' ? keyVault.getKey('azure_tts') : '');
  const azureRegion = process.env.AZURE_SPEECH_REGION || 'eastus';

  if (azureKey) {
    try {
      const ssml = `<speak version='1.0' xml:lang='az-AZ'><voice xml:lang='az-AZ' name='az-AZ-BanuNeural'>${narrationText.replace(/[<>&]/g, '')}</voice></speak>`;
      const r = await fetch(`https://${azureRegion}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': azureKey,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
        },
        body: ssml,
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        fs.writeFileSync(audioPath, buf);
        hasRealAudio = true;
        ttsStatus = 'azure_az_banu_neural';
      } else {
        ttsStatus = `azure_error_${r.status}`;
      }
    } catch {
      ttsStatus = 'azure_network_error';
    }
  }

  // 3. Render 1280x720 (16:9) MP4 with FFmpeg
  const safeTitle = (title || 'ATROQ Ders').replace(/[':]/g, '');
  const safeSub = `${grade} sinif - ${subject}`.replace(/[':]/g, '');
  const args = [
    '-y',
    '-f', 'lavfi',
    '-i', `color=c=#0F1E3D:s=1280x720:d=${durationSeconds}`,
  ];

  if (hasRealAudio) {
    args.push('-i', audioPath);
  } else {
    args.push('-f', 'lavfi', '-i', `anullsrc=channel_layout=stereo:sample_rate=44100`);
  }

  args.push(
    '-vf', `drawtext=text='${safeTitle}':fontcolor=white:fontsize=42:x=(w-text_w)/2:y=(h-text_h)/2-30,drawtext=text='${safeSub}':fontcolor=#38BDF8:fontsize=26:x=(w-text_w)/2:y=(h-text_h)/2+30`,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-shortest',
    mp4Path
  );

  await execFileAsync(ffmpegPath, args);
  const stat = fs.statSync(mp4Path);

  return {
    mp4Path,
    videoUrl: `/uploads/videos/${id}.mp4`,
    srtUrl: `/uploads/videos/${id}.srt`,
    fileSizeBytes: stat.size,
    ttsStatus,
    hasRealAudio,
  };
}
