#!/usr/bin/env bash
set -euo pipefail
command -v ffmpeg >/dev/null || { sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg; }
input=assets/BluePeak_Verity_Water_Hero.mp4
ffmpeg -hide_banner -loglevel error -y -i "$input" -vf 'fps=24,scale=1280:720:flags=lanczos' -an -c:v libx264 -preset fast -crf 25 -maxrate 850k -bufsize 1700k -pix_fmt yuv420p -profile:v main -level:v 3.1 -g 48 -movflags +faststart -threads 4 assets/BluePeak_Verity_Water_Lite_Desktop.mp4
ffmpeg -hide_banner -loglevel error -y -i "$input" -vf 'fps=24,scale=640:360:flags=lanczos' -an -c:v libx264 -preset fast -crf 27 -maxrate 320k -bufsize 640k -pix_fmt yuv420p -profile:v main -level:v 3.0 -g 48 -movflags +faststart -threads 4 assets/BluePeak_Verity_Water_Lite_Mobile.mp4
test "$(stat -c %s assets/BluePeak_Verity_Water_Lite_Desktop.mp4)" -lt 2100000
test "$(stat -c %s assets/BluePeak_Verity_Water_Lite_Mobile.mp4)" -lt 800000
ls -lh assets/BluePeak_Verity_Water_Lite_*.mp4
