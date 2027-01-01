#!/usr/bin/env bash
# Clip factory, step 2: turn each filmed demo (growth/scripts/clips/record.mjs) into a post-ready vertical clip.
#
#   growth/scripts/clips/finish.sh <out-dir>            every <out-dir>/<clip>/raw.mp4
#   growth/scripts/clips/finish.sh <out-dir> <clip-id>  one clip
#
# For each clip:
#   - gameplay trimmed to 15-20 s, keeping the end so it finishes on the win (a short run holds its last frame to 15 s);
#   - the hook line (hook.png) over the top for the first 2.5 s, fading in and out;
#   - a 2 s end card (<out-dir>/endcard.png: the cookie mark and "Play free at networktycoongames.com");
#   - H.264 MP4 (-preset veryfast, CRF 23, yuv420p, faststart) with a silent AAC track, as clip.mp4;
#   - a 1080x1920 JPG thumbnail (mid-play, with the hook line) as thumb.jpg.
# Needs ffmpeg and ffprobe.
set -euo pipefail

OUT=${1:?usage: finish.sh <out-dir> [clip-id]}
ONLY=${2:-}
MIN=15 MAX=20 HOOK=2.5 END=2 FPS=30

finish() {
  local dir=$1 raw=$1/raw.mp4 hook=$1/hook.png card=$OUT/endcard.png
  [[ -f $raw && -f $hook && -f $card ]] || { echo "skip $dir: needs raw.mp4, hook.png and ../endcard.png" >&2; return 1; }
  local len
  len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$raw")
  # Keep the last MAX seconds; pad a run shorter than MIN by holding the last frame.
  local start pad
  start=$(awk -v l="$len" -v m="$MAX" 'BEGIN{s=l-m; print (s>0?s:0)}')
  pad=$(awk -v l="$len" -v m="$MIN" 'BEGIN{p=m-l; print (p>0?p:0)}')
  local game total
  game=$(awk -v l="$len" -v s="$start" -v p="$pad" 'BEGIN{printf "%.3f", l-s+p}')
  total=$(awk -v g="$game" -v e="$END" 'BEGIN{printf "%.3f", g+e}')
  ffmpeg -y -loglevel error \
    -ss "$start" -i "$raw" \
    -loop 1 -framerate $FPS -t "$HOOK" -i "$hook" \
    -loop 1 -framerate $FPS -t "$END" -i "$card" \
    -f lavfi -t "$total" -i "anullsrc=channel_layout=stereo:sample_rate=48000" \
    -filter_complex "
      [0:v]fps=$FPS,scale=1080:1920:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=$pad,trim=duration=$game,setpts=PTS-STARTPTS,format=yuv420p[g];
      [1:v]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st=$(awk -v h=$HOOK 'BEGIN{print h-0.35}'):d=0.35:alpha=1,setpts=PTS-STARTPTS[h];
      [g][h]overlay=x=0:y=0:eof_action=pass:format=auto,format=yuv420p[gh];
      [2:v]scale=1080:1920,setsar=1,fps=$FPS,format=yuv420p,fade=in:st=0:d=0.3[e];
      [gh][e]concat=n=2:v=1:a=0[v]" \
    -map "[v]" -map 3:a -c:v libx264 -preset veryfast -crf 23 -pix_fmt yuv420p -profile:v high -r $FPS \
    -c:a aac -b:a 96k -shortest -movflags +faststart "$dir/clip.mp4"
  # Thumbnail: a frame about 60% into the play (mid-solve, mid-maze, most pairs found), with the hook line on top.
  local at
  at=$(awk -v s="$start" -v g="$game" -v l="$len" 'BEGIN{t=s+g*0.6; if(t>l-0.1)t=l-0.1; printf "%.2f", t}')
  ffmpeg -y -loglevel error -ss "$at" -i "$raw" -i "$hook" \
    -filter_complex "[0:v]scale=1080:1920,setsar=1[b];[b][1:v]overlay=0:0" -frames:v 1 -q:v 3 "$dir/thumb.jpg"
  echo "$(basename "$dir"): $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$dir/clip.mp4" | cut -c1-5)s clip.mp4, thumb.jpg (play ${game}s from ${start}s)"
}

if [[ -n $ONLY ]]; then finish "$OUT/$ONLY"; else
  for dir in "$OUT"/*/; do if [[ -f $dir/raw.mp4 ]]; then finish "${dir%/}"; fi; done
fi
