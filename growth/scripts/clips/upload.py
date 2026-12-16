"""Clip factory, step 3: upload finished clips to Firebase Storage and write growth/clips/<yyyy-ww>/manifest.json.

    python3 growth/scripts/clips/upload.py <out-dir>            upload, then write the manifest
    python3 growth/scripts/clips/upload.py <out-dir> --dry-run  print the manifest with local paths, upload nothing

Reads <out-dir>/clips.json (from record.mjs) and each <out-dir>/<id>/clip.mp4 and thumb.jpg (from finish.sh).
Files go to gs://<bucket>/clips/<yyyy-ww>/<id>.mp4 and .jpg with a Firebase download token, so each has a public
https link that Buffer can fetch, while the bucket itself stays private and its security rules don't change.

  CLIPS_STORAGE_SA_KEY  service account JSON key with "Storage Object Admin" on the bucket (GitHub secret)
  CLIPS_BUCKET          optional; default: <project_id>.firebasestorage.app, then <project_id>.appspot.com
Without CLIPS_STORAGE_SA_KEY it says so and exits 0 (the workflow still keeps the clips as a run artifact).
"""
import json
import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[3]
HASHTAGS = "#puzzlegame #cozygames #mackandpooch"


# The manifest entry for one clip: what Buffer (or a person) needs to post it.
def entry(clip, video_url, thumbnail_url):
    return {"id": clip["id"], "game": clip["game"], "name": clip["name"], "hook": clip["hook"],
            "suggested_caption": f"{clip['caption']} Play free at networktycoongames.com {HASHTAGS}",
            "video_url": video_url, "thumbnail_url": thumbnail_url, "landing_link": clip["landing_link"],
            "level": clip.get("level"), "theme": clip.get("theme"), "puzzle_date": clip.get("puzzle_date"),
            "note": "Today's Daily Pack puzzle: post it on " + clip["puzzle_date"] + " (US Eastern), or not at all, so it doesn't spoil another day." if clip.get("puzzle_date") else None}


def uploader(key_json, bucket_name):
    from google.cloud import storage
    from google.oauth2 import service_account
    info = json.loads(key_json)
    creds = service_account.Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/devstorage.read_write"])
    client = storage.Client(project=info.get("project_id"), credentials=creds)
    names = [bucket_name] if bucket_name else [f"{info['project_id']}.firebasestorage.app", f"{info['project_id']}.appspot.com"]
    state = {"bucket": None}

    def put(local, path, content_type):
        from google.api_core.exceptions import NotFound
        for name in ([state["bucket"]] if state["bucket"] else names):
            token = str(uuid.uuid4())
            blob = client.bucket(name).blob(path)
            blob.metadata = {"firebaseStorageDownloadTokens": token}
            blob.cache_control = "public, max-age=31536000"
            try:
                blob.upload_from_filename(str(local), content_type=content_type)
            except NotFound:
                continue
            state["bucket"] = name
            return f"https://firebasestorage.googleapis.com/v0/b/{name}/o/{quote(path, safe='')}?alt=media&token={token}"
        raise SystemExit(f"No bucket found among {', '.join(names)}: set CLIPS_BUCKET to the Firebase Storage bucket name.")
    return put


def main(argv):
    if not argv or argv[0].startswith("-"):
        raise SystemExit(__doc__)
    out, dry = Path(argv[0]), "--dry-run" in argv
    data = json.loads((out / "clips.json").read_text())
    week = data["week"]
    key = os.environ.get("CLIPS_STORAGE_SA_KEY", "").strip()
    if not key and not dry:
        print("Clip upload skipped: secret CLIPS_STORAGE_SA_KEY is not set (see growth/clips/README.md). The clips are in the run's artifact.")
        return 0
    put = None if dry else uploader(key, os.environ.get("CLIPS_BUCKET", "").strip())
    clips = []
    for clip in data["clips"]:
        mp4, jpg = out / clip["id"] / "clip.mp4", out / clip["id"] / "thumb.jpg"
        if not mp4.is_file() or not jpg.is_file():
            print(f"{clip['id']}: not finished (run finish.sh), left out")
            continue
        if dry:
            video, thumb = str(mp4), str(jpg)
        else:
            video = put(mp4, f"clips/{week}/{clip['id']}.mp4", "video/mp4")
            thumb = put(jpg, f"clips/{week}/{clip['id']}.jpg", "image/jpeg")
        clips.append(entry(clip, video, thumb))
        print(f"{clip['id']}: {'ready' if dry else 'uploaded'}")
    manifest = {"week": week, "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "clips": clips}
    if dry:
        print(json.dumps(manifest, indent=2, ensure_ascii=False))
        return 0
    target = ROOT / "growth" / "clips" / week / "manifest.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {target.relative_to(ROOT)} with {len(clips)} clips")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
