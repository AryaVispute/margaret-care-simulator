"""The demo video is served as a video, can be skipped through, and stays small."""
import urllib.request

from helpers import BASE_URL

request = urllib.request.Request(f"{BASE_URL}/demo/margaret-demo.mp4", headers={"Range": "bytes=0-99"})
with urllib.request.urlopen(request) as res:
    assert res.status == 206, res.status
    assert res.headers["Content-Type"] == "video/mp4", res.headers["Content-Type"]
    size = int(res.headers["Content-Range"].split("/")[1])
    assert 1_000_000 < size < 15_000_000, size
    assert res.read()[4:8] == b"ftyp"
print("PASS demo: the video is served")
