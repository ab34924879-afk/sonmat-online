#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
mkdir -p art/town
pack(){
  convert rights/arena/source.png -crop "$2" +repage -channel A -level 9%,96% +channel -filter Lanczos -resize "$3!" -modulate 94,78,102 -unsharp 0x0.65+0.55+0.02 -define webp:method=6 -quality 94 "art/town/acover_$1.webp"
}
pack p 373x558+439+22 181x321
pack w1 1204x278+24+624 734x207
pack w2 1205x275+25+960 731x207
