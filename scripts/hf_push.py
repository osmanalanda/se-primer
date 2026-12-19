#!/usr/bin/env python
"""Publish model/ to a public Hugging Face model repo and print the COMMIT-PINNED URL.

    hf auth login                                   # once, you do this with your own account/token
    python scripts/hf_push.py <user>/<repo>

Consumers must use the printed URL (…/resolve/<commit>/model.onnx), never `main`.
The commit id is also written to RELEASE_COMMIT.txt so that RELEASE.md and docs/js/config.js can be filled in.
"""
import pathlib
import sys

from huggingface_hub import HfApi

ROOT = pathlib.Path(__file__).resolve().parents[1]


def main():
    if len(sys.argv) != 2 or "/" not in sys.argv[1]:
        print("usage: python scripts/hf_push.py <user>/<repo>", file=sys.stderr)
        return 2
    repo_id = sys.argv[1]
    api = HfApi()  # uses the token saved by `hf auth login`
    api.create_repo(repo_id, repo_type="model", private=False, exist_ok=True)
    info = api.upload_folder(repo_id=repo_id, repo_type="model", folder_path=str(ROOT / "model"),
                             commit_message="Release 2.1.0: model.onnx, config.json, model card")
    commit = info.oid
    base = f"https://huggingface.co/{repo_id}/resolve/{commit}/"
    (ROOT / "RELEASE_COMMIT.txt").write_text(f"{repo_id}\n{commit}\n{base}model.onnx\n", encoding="utf-8")
    print("commit :", commit)
    print("model  :", base + "model.onnx")
    print("config :", base + "config.json")
    print("Now set docs/js/config.js -> modelBase:", repr(base), "and fill the table in RELEASE.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
