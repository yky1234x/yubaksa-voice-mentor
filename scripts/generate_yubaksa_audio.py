"""
유박사 가족 전용 AI 음성 멘토 — ElevenLabs 유박사님 목소리 MP3 일괄 생성기
사용법:
  set ELEVENLABS_API_KEY=...
  set ELEVENLABS_VOICE_ID=...
  python scripts/generate_yubaksa_audio.py
"""
import json
import os
from pathlib import Path
import urllib.request

BASE = Path(__file__).resolve().parent.parent
DATA_PATH = BASE / "data" / "knowledge_qa.json"
AUDIO_DIR = BASE / "audio"
AUDIO_DIR.mkdir(exist_ok=True)


def synthesize(text: str, out_path: Path, api_key: str, voice_id: str) -> None:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.55, "similarity_boost": 0.80}
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        out_path.write_bytes(resp.read())


def main() -> None:
    api_key = os.getenv("ELEVENLABS_API_KEY", "").strip()
    voice_id = os.getenv("ELEVENLABS_VOICE_ID", "").strip()
    if not api_key or not voice_id:
        print("ELEVENLABS_API_KEY 와 ELEVENLABS_VOICE_ID 환경변수를 설정한 뒤 실행해 주세요.")
        return

    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    for lec in data["lectures"]:
        out = BASE / lec["audio"].lstrip("./")
        print(f"생성 중: {out.name}")
        synthesize(lec["script"], out, api_key, voice_id)

    for qa in data["qa"]:
        out = BASE / qa["audio"].lstrip("./")
        print(f"생성 중: {out.name}")
        synthesize(qa["answer"], out, api_key, voice_id)

    print("완료: 모든 강의 및 Q&A 유박사님 목소리 MP3 생성 완료!")


if __name__ == "__main__":
    main()
