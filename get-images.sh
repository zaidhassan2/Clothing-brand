#!/usr/bin/env bash
# Downloads the website images into public/images
set -e
cd "$(dirname "$0")"
base="https://d2ol7oe51mr4n9.cloudfront.net/user_3NrajM38uiGSPMr9lvEMSJgtOb9"
mkdir -p public/images
for id in fc926a81-e4f2-4af8-b2b5-4019d4c430c1 f7e84974-0198-4aaf-bc1e-a643d959eaca; do
  tmp="$(mktemp)"
  curl -fL -o "$tmp" "$base/$id.zip"
  unzip -o "$tmp" -d public/images
  rm -f "$tmp"
done
echo "Done: $(ls public/images/*.png | wc -l) images in public/images"
