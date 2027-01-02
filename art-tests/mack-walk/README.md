# Mack walk test

An experiment: six painted poses of Mack turned into a walk loop. No game uses it, and it is only on preview links.

1. `mack-walk-sheet.png`: the art, 3 x 2 poses on magenta.
2. `frames/`: the poses cut apart with the magenta removed. Made with `generate2dsprite.py` from
   [agent-sprite-forge](https://github.com/0x0funky/agent-sprite-forge) (MIT, commit `5fec55e`), which runs offline:
   `python3 generate2dsprite.py process --input mack-walk-sheet.png --target asset --mode sheet --rows 2 --cols 3 --label-prefix mack-walk --output-dir OUT --scale-strategy registered --align center --cell-size 512 --fit-scale 1 --trim-border 0 --edge-clean-depth 0 --key-quality soft --strict-qc`,
   then copy `OUT/mack-walk-1..6.png` here.
3. `clean_edges.py`: takes the dark red rim off the tail and back.
4. `align_and_pack.py`: holds the body steady, puts the paws on one ground line, and writes `mack-walk.png` and `mack-walk.json`.
5. `index.html`: the test page. Run `python3 -m http.server -d art-tests/mack-walk` and open http://localhost:8000.
