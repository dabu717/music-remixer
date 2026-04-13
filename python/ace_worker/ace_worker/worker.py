def build_health_payload(has_audio_deps: bool) -> dict:
    return {
        "status": "ready" if has_audio_deps else "degraded",
        "has_audio_deps": has_audio_deps,
    }


if __name__ == "__main__":
    print(build_health_payload(has_audio_deps=True))
