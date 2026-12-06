
import sys
import json
import time
from pathlib import Path
from faster_whisper import WhisperModel

sys.stdout.reconfigure(encoding="utf-8")


def transcribe_audio(audio_path):

    started_at = time.perf_counter()

    if not Path(audio_path).is_file():
        raise FileNotFoundError("Audio file not found.")

    model = WhisperModel(
        "small",
        device="cpu",
        compute_type="int8",
        local_files_only=True
    )

    segments, info = model.transcribe(
        audio_path,
        language=None,
        task="transcribe",
        beam_size=3,
        vad_filter=True,
        condition_on_previous_text=False
    )

    transcript_segments = []

    for index, segment in enumerate(segments, start=1):

        text = segment.text.strip()

        if not text:
            continue

        transcript_segments.append({
            "segment_order": index,
            "start_seconds": round(segment.start, 3),
            "end_seconds": round(segment.end, 3),
            "text": text
        })

    full_text = "\n".join(
        segment["text"]
        for segment in transcript_segments
    )

    processing_time = round(
        time.perf_counter() - started_at,
        2
    )

    return {
        "success": True,
        "language": info.language,
        "language_probability": round(
            info.language_probability, 4
        ),
        "duration_seconds": round(
            info.duration, 3
        ),
        "processing_time_seconds": processing_time,
        "transcript": full_text,
        "segments": transcript_segments
    }


if __name__ == "__main__":

    try:

        if len(sys.argv) != 2:
            raise ValueError(
                "Audio file path is required."
            )

        result = transcribe_audio(sys.argv[1])

        print(json.dumps(
            result,
            ensure_ascii=False,
            indent=2
        ))

    except Exception as error:

        print(json.dumps({
            "success": False,
            "error": str(error)
        }, ensure_ascii=False))

        sys.exit(1)
