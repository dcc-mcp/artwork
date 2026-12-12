# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "fonttools==4.69.1",
#   "brotli==1.2.1",
#   "pillow==13.0.0",
#   "skia-pathops==0.9.2",
# ]
# ///
"""uv run tools/font/run.py [--test-only]"""

import argparse
import sys
import unittest

from build import build, write_charset
from proof import atlas, code_proof, print_proof, proof
import test_font


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test-only", action="store_true", help="Check the files on disk without rebuilding")
    args = parser.parse_args()
    if not args.test_only:
        build()
        build(display=True)
        write_charset()
        proof()
        atlas()
        print_proof()
        code_proof()
    suite = unittest.defaultTestLoader.loadTestsFromModule(test_font)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    return 0 if result.wasSuccessful() else 1


if __name__ == "__main__":
    sys.exit(main())
