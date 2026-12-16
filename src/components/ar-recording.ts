import { coverRect, MAX_RECORDING_MS, recordingMime } from '@/lib/ar-rules';
export function downloadRecording(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
/** Composite the camera and flowers, without browser or control chrome. */
export function recordAR(video: HTMLVideoElement, overlay: HTMLCanvasElement, onDone: (file: File) => void, onError: () => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1080;
  const context = canvas.getContext('2d');
  if (!context || !canvas.captureStream || typeof MediaRecorder === 'undefined') throw new Error('Recording is not supported in this browser.');
  const mimeType = recordingMime(mime => MediaRecorder.isTypeSupported(mime));
  const stream = canvas.captureStream(30);
  let recorder: MediaRecorder;
  try { recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 6_000_000 }); }
  catch (error) { stream.getTracks().forEach(track => track.stop()); throw error; }
  const chunks: Blob[] = [];
  let active = true;
  let timer = 0;
  const cleanup = () => { active = false; window.clearTimeout(timer); stream.getTracks().forEach(track => track.stop()); };
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  recorder.onerror = () => { cleanup(); onError(); };
  recorder.onstop = () => {
    cleanup();
    if (!chunks.length) { onError(); return; }
    const type = recorder.mimeType || chunks[0]?.type || 'video/webm';
    onDone(new File(chunks, `ingida-in-bloom-${Date.now()}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type }));
  };
  const draw = () => {
    if (!active) return;
    const rect = coverRect(video.videoWidth, video.videoHeight, 1080);
    context.clearRect(0, 0, 1080, 1080);
    context.drawImage(video, rect.x, rect.y, rect.width, rect.height);
    context.drawImage(overlay, 0, 0, 1080, 1080);
  };
  draw();
  recorder.start(250);
  const stop = () => { if (recorder.state !== 'inactive') recorder.stop(); };
  timer = window.setTimeout(stop, MAX_RECORDING_MS);
  return { draw, stop, dispose: () => { recorder.onstop = null; recorder.onerror = null; stop(); cleanup(); } };
}
