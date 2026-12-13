#!/usr/bin/env bash
set -euo pipefail
zip=$(mktemp)
trap 'rm -f "$zip"' EXIT
cat .hero-transfer/part-* > "$zip"
echo "a96f507d83739ada80600fb2f812e1223700b0704d690b11c008bdbd659c8b70  $zip" | sha256sum -c -
unzip -o "$zip" 'BluePeak_Verity_Water_Hero.mp4' 'BluePeak_Verity_Water_Mobile.mp4' 'BluePeak_Verity_Water_Poster.webp' -d assets
echo '06a7656f583ebfc55e47d4462acf37d16c64b3d2e05e271de50f385d01519ad0  assets/BluePeak_Verity_Water_Hero.mp4' | sha256sum -c -
echo '0a3ff1110f0753c2c99b3f1c05390a554e3e48fcecd6111ca2be744d8d503d40  assets/BluePeak_Verity_Water_Mobile.mp4' | sha256sum -c -
echo 'd455d21bfd5612727558fd775a637fc204c0f0743d8e1476450ea527ffb3233a  assets/BluePeak_Verity_Water_Poster.webp' | sha256sum -c -
