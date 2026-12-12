"""Build the studio sample in an isolated Maya process. Run with mayapy."""

import argparse
import sys
import os
from pathlib import Path

sys.dont_write_bytecode = True
os.environ.setdefault("MAYA_SKIP_USERSETUP_PY", "1")
parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("--actor", choices=["L", "X", "C"])
parser.add_argument(
    "--session", choices=["single", "cast", "record", "fast"], default="cast"
)
args = parser.parse_args()
if args.actor and args.session != "single":
    parser.error("--actor applies only to single mode")
out = args.output.resolve()
out.mkdir(parents=True, exist_ok=False)
from maya import standalone

standalone.initialize(name="python")
from maya import cmds
from dcc_buddy import production as p

try:
    cmds.workspace(str(out), newWorkspace=True)
    cmds.workspace(str(out), openWorkspace=True)
    cmds.workspace(fileRule=["images", "raw"])
    cmds.workspace(saveWorkspace=True)
    if args.session == "single":
        for k in args.actor or "LXC":
            cmds.file(new=True, force=True)
            print(p.full_build(out / k, k, "Xiao" + k), flush=True)
    elif args.session == "cast":
        print(p.full_build(out), flush=True)
    else:
        fast = args.session == "fast"
        shot = p.Production(
            out,
            movie=True,
            size=(960, 540) if fast else (1920, 1080),
            fps=4 if fast else 15,
        )
        print(p.review_movie(shot), flush=True)
finally:
    standalone.uninitialize()
