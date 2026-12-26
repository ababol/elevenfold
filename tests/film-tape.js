// Pictures to films, with ffmpeg: one tape for each player, then both side by side and one above the other.
'use strict';
const {spawn} = require('child_process'), path = require('path'), fs = require('fs');
/** put(jpeg) adds a picture, end() closes the film */
exports.tape = (file, FPS, size) => { const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', ...(size ? ['-vf', `scale=${size}`] : []), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p', file], {stdio: ['pipe', 'inherit', 'inherit']}), done = new Promise(d => p.on('close', d)); return {file, put: b => p.stdin.write(b), end: () => { p.stdin.end(); return done; }}; };
exports.both = async ([a, b], out, name) => {
  const join = (how, w, to) => new Promise(d => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', a, '-i', b, '-filter_complex', `[0:v]pad=${how === 'hstack' ? 'iw+4:ih' : 'iw:ih+4'}:0:0:color=0x0a1f4a[a];[a][1:v]${how}=inputs=2,scale=${w}:-2:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, `${name}-${to}.mp4`)], {stdio: 'inherit'}).on('close', d));
  await Promise.all([join('hstack', 1600, 'wide'), join('vstack', 720, 'tall')]); fs.unlinkSync(a); fs.unlinkSync(b);
};
