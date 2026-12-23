#!/bin/sh
# Rebuild the 3D pizza textures and data from the source photo (Python 3 with numpy, scipy, Pillow).
set -e
cd "$(dirname "$0")"
for s in s1_trace s2_straighten s3_complete s4_crust_face s5_maps s6_data; do
  echo "== $s"; python3 $s.py
done
