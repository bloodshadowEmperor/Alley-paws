import os
import wave
import numpy as np

SR = 44100
OUT_DIR = "/workspace/assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)


def save_wav(filename: str, samples: np.ndarray):
    samples = np.clip(samples, -1.0, 1.0)
    pcm = (samples * 32767.0).astype(np.int16)
    path = os.path.join(OUT_DIR, filename)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"Wrote {path} ({len(samples) / SR:.2f}s)")


def env_exp(t: np.ndarray, decay: float) -> np.ndarray:
    return np.exp(-t * decay)


def env_ad(t: np.ndarray, attack: float, decay: float) -> np.ndarray:
    a = np.clip(t / max(attack, 1e-5), 0.0, 1.0)
    d = np.exp(-np.maximum(t - attack, 0.0) * decay)
    return a * d


def make_nibble_sparkle():
    """Crisp nibble crunch + bright golden sparkle chime arpeggio."""
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(42)

    # Two quick crisp nibbles at t=0.0 and t=0.075
    nibble = np.zeros_like(t)
    for start in (0.0, 0.075):
        dt = t - start
        mask = (dt >= 0) & (dt < 0.06)
        local = dt[mask]
        noise = rng.standard_normal(local.shape)
        # Band-emphasize crunchy snap with high-freq click
        crunch = (noise * 0.45 + np.sin(2 * np.pi * 1600 * local) * 0.35) * np.exp(-local * 70.0)
        nibble[mask] += crunch * 0.7

    # Golden sparkle chime notes (C6, E6, G6, B6, C7)
    freqs = [1046.5, 1318.5, 1568.0, 1975.5, 2093.0]
    sparkle = np.zeros_like(t)
    for i, f in enumerate(freqs):
        start = 0.05 + i * 0.055
        dt = t - start
        mask = dt >= 0
        local = dt[mask]
        tone = (
            0.6 * np.sin(2 * np.pi * f * local)
            + 0.25 * np.sin(2 * np.pi * f * 2.0 * local)
            + 0.15 * np.sin(2 * np.pi * f * 3.0 * local)
        )
        sparkle[mask] += tone * env_ad(local, 0.004, 8.5) * 0.28

    save_wav("nibble_sparkle.wav", nibble + sparkle)


def make_jump():
    """Light springy cat paw hop."""
    dur = 0.24
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Upward pitch sweep 240 -> 580 Hz
    freq = 240 + 340 * (1 - np.exp(-t * 14.0))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = (0.7 * np.sin(phase) + 0.25 * np.sin(2 * phase)) * env_ad(t, 0.01, 14.0)
    rng = np.random.default_rng(7)
    whoosh = rng.standard_normal(t.shape) * env_ad(t, 0.005, 28.0) * 0.12
    save_wav("jump.wav", (tone + whoosh) * 0.65)


def make_land_loud():
    """Metallic/thud landing that alerts nearby dogs."""
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(13)
    # Low thump
    freq = 150 * np.exp(-t * 12.0) + 55
    phase = 2 * np.pi * np.cumsum(freq) / SR
    thump = np.sin(phase) * env_ad(t, 0.003, 16.0) * 0.75
    # Metallic rattle overtones
    clang = (
        0.3 * np.sin(2 * np.pi * 420 * t)
        + 0.22 * np.sin(2 * np.pi * 685 * t)
        + 0.15 * np.sin(2 * np.pi * 1120 * t)
    ) * env_exp(t, 18.0)
    grit = rng.standard_normal(t.shape) * env_exp(t, 35.0) * 0.25
    save_wav("land_loud.wav", (thump + clang + grit) * 0.7)


def make_land_soft():
    """Silent velvet Padded Paws landing tap."""
    dur = 0.14
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(19)
    puff = np.sin(2 * np.pi * 180 * t) * env_ad(t, 0.005, 32.0) * 0.22
    shimmer = np.sin(2 * np.pi * 880 * t) * env_ad(t, 0.005, 26.0) * 0.12
    velvet = rng.standard_normal(t.shape) * env_ad(t, 0.004, 48.0) * 0.06
    save_wav("land_soft.wav", puff + shimmer + velvet)


def make_dog_alert():
    """Sharp gruff guard dog bark + alert sting."""
    dur = 0.45
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(99)

    bark = np.zeros_like(t)
    for start, base_f, amp in ((0.0, 210.0, 0.85), (0.17, 235.0, 0.75)):
        dt = t - start
        mask = (dt >= 0) & (dt < 0.16)
        local = dt[mask]
        # Pitch rise then drop for a classic 'WOOF!'
        f = base_f * (1.0 + 0.35 * np.sin(np.pi * local / 0.12)) * np.exp(-local * 2.2)
        ph = 2 * np.pi * np.cumsum(f) / SR
        # Saw-like harsh harmonics
        voice = (
            0.55 * np.sin(ph)
            + 0.35 * np.sin(2 * ph)
            + 0.22 * np.sin(3 * ph)
            + 0.15 * np.sin(4.5 * ph)
        )
        rasp = rng.standard_normal(local.shape) * 0.22
        env = env_ad(local, 0.008, 18.0)
        bark[mask] += np.tanh((voice + rasp) * 1.8) * env * amp * 0.55

    # Crisp alert ping (!)
    ping = np.sin(2 * np.pi * 1320 * t) * env_ad(t, 0.003, 18.0) * 0.22
    save_wav("dog_alert.wav", bark + ping)


def make_dog_caught():
    """Playful busted growl + descending bass slide."""
    dur = 0.75
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(77)

    # Descending cartoon wah-wah / bass slide
    f = 280.0 * np.exp(-t * 1.9) + 70.0
    ph = 2 * np.pi * np.cumsum(f) / SR
    horn = (0.6 * np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * env_ad(t, 0.02, 2.8)

    # Short growl rumble at start
    growl_mask = t < 0.28
    gl = t[growl_mask]
    g_mod = 1.0 + 0.4 * np.sin(2 * np.pi * 32 * gl)
    growl = np.zeros_like(t)
    growl[growl_mask] = (
        np.tanh((np.sin(2 * np.pi * 115 * gl) * 0.7 + rng.standard_normal(gl.shape) * 0.3) * 1.6)
        * g_mod
        * env_ad(gl, 0.01, 7.0)
        * 0.35
    )

    save_wav("dog_caught.wav", (horn * 0.55 + growl) * 0.8)


def make_upgrade_paws():
    """Shimmering magical harp/bell chord for Padded Paws power-up."""
    dur = 0.95
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
    out = np.zeros_like(t)
    for i, f in enumerate(notes):
        start = i * 0.065
        dt = t - start
        mask = dt >= 0
        local = dt[mask]
        tone = 0.65 * np.sin(2 * np.pi * f * local) + 0.25 * np.sin(2 * np.pi * f * 2 * local)
        out[mask] += tone * env_ad(local, 0.008, 4.5) * 0.24
    save_wav("upgrade_paws.wav", out)


def make_victory():
    """Bright celebratory fanfare jingle with brassy warmth, arpeggio, and sparkling bells."""
    dur = 2.15
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    out = np.zeros_like(t)

    # Upbeat rising fanfare melody: C5 - E5 - G5 - C6 - G5 - C6 (triumphant held chord)
    # Plus warm harmony voices & sparkling glockenspiel flourishes
    lead_notes = [
        (0.00, 523.25, 0.14, 0.26),  # C5
        (0.11, 659.25, 0.14, 0.26),  # E5
        (0.22, 783.99, 0.16, 0.28),  # G5
        (0.36, 1046.50, 0.22, 0.30), # C6
        (0.55, 783.99, 0.14, 0.24),  # G5
        (0.68, 987.77, 0.14, 0.25),  # B5
        (0.82, 1046.50, 1.15, 0.32), # C6 (grand finale!)
    ]
    for start, f, length, amp in lead_notes:
        dt = t - start
        mask = (dt >= 0) & (dt < length + 0.35)
        local = dt[mask]
        # Warm brass-bell timbre with subtle vibrato on the held finale
        vib = 1.0 + (0.004 * np.sin(2 * np.pi * 5.5 * local) if length > 0.5 else 0.0)
        ph = 2 * np.pi * np.cumsum(np.full_like(local, f) * vib) / SR
        tone = (
            0.52 * np.sin(ph)
            + 0.28 * np.sin(2.0 * ph)
            + 0.14 * np.sin(3.0 * ph)
            + 0.06 * np.sin(4.0 * ph)
        )
        decay = 2.1 if length > 0.5 else 6.5
        out[mask] += tone * env_ad(local, 0.012, decay) * amp

    # Warm celebratory final chord (C4, G4, C5, E5, G5, D6) at t = 0.82
    finale_chord = [
        (0.82, 261.63, 0.18),  # C4 bass
        (0.82, 392.00, 0.16),  # G4
        (0.82, 523.25, 0.18),  # C5
        (0.82, 659.25, 0.18),  # E5
        (0.82, 783.99, 0.16),  # G5
        (0.88, 1174.66, 0.10), # D6 add9 sparkle
    ]
    for start, f, amp in finale_chord:
        dt = t - start
        mask = dt >= 0
        local = dt[mask]
        tone = 0.65 * np.sin(2 * np.pi * f * local) + 0.25 * np.sin(2 * np.pi * f * 2.0 * local)
        out[mask] += tone * env_ad(local, 0.02, 2.0) * amp

    # Sparkling glockenspiel cascade on the finale
    bells = [1567.98, 2093.00, 2637.02, 3135.96]
    for i, f in enumerate(bells):
        start = 0.90 + i * 0.075
        dt = t - start
        mask = dt >= 0
        local = dt[mask]
        bell = 0.7 * np.sin(2 * np.pi * f * local) + 0.3 * np.sin(2 * np.pi * f * 2.75 * local)
        out[mask] += bell * env_ad(local, 0.004, 6.5) * 0.11

    save_wav("victory.wav", out * 0.85)


def make_bounce():
    """Springy boing launch sound for bounce pads, trampolines & steam vents."""
    dur = 0.38
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    # Elastic upward pitch sweep 170 Hz -> 690 Hz with slight spring wobble
    wobble = 1.0 + 0.08 * np.sin(2 * np.pi * 24.0 * t) * np.exp(-t * 6.0)
    freq = (170.0 + 520.0 * (1.0 - np.exp(-t * 11.0))) * wobble
    phase = 2 * np.pi * np.cumsum(freq) / SR
    boing = (
        0.62 * np.sin(phase)
        + 0.26 * np.sin(2.0 * phase)
        + 0.12 * np.sin(3.0 * phase)
    ) * env_ad(t, 0.008, 7.5)
    # Crisp airy pop at launch
    pop = np.sin(2 * np.pi * 880.0 * t) * env_ad(t, 0.003, 28.0) * 0.22
    save_wav("bounce.wav", (boing + pop) * 0.75)


def make_ui_click():
    """Warm crisp wooden/marimba UI click."""
    dur = 0.10
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    tone = (0.7 * np.sin(2 * np.pi * 740 * t) + 0.3 * np.sin(2 * np.pi * 1480 * t)) * env_ad(t, 0.002, 42.0)
    save_wav("ui_click.wav", tone * 0.55)


if __name__ == "__main__":
    make_nibble_sparkle()
    make_jump()
    make_land_loud()
    make_land_soft()
    make_dog_alert()
    make_dog_caught()
    make_upgrade_paws()
    make_victory()
    make_bounce()
    make_ui_click()

