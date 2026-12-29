"""Export short, level-matched reactions. Run with Python 3 and ffmpeg."""
from pathlib import Path
import subprocess
import re

root = Path(__file__).resolve().parents[1]
cuts = [
    ('curious', 'reactions.wav', .11, .71),
    ('soft', 'reactions.wav', 2.00, 2.54),
    ('startled', 'kitten.mp3', 6.40, 7.20),
    ('protest', 'reactions.wav', 6.05, 7.03),
    ('caught', 'reactions.wav', 8.02, 8.67),
    ('relief', 'reactions.wav', 9.98, 11.52),
]
for name, source, start, end in cuts:
    cmd = ['ffmpeg', '-hide_banner', '-nostdin', '-y', '-ss', str(start),
           '-i', str(root / 'art-source' / source), '-t', str(end - start), '-ac', '1']
    result = subprocess.run(cmd + ['-af', 'volumedetect', '-f', 'null', '-'],
                            capture_output=True, text=True, check=True)
    def level(metric):
        return float(re.search(metric + r'_volume: ([-.0-9]+) dB', result.stderr)[1])
    gain = min(-3 - level('max'), -21 - level('mean'))
    filters = f'volume={gain:.1f}dB,afade=t=in:d=0.012,afade=t=out:st={end-start-.09:.2f}:d=0.09'
    subprocess.run(cmd + ['-loglevel', 'error', '-af', filters, '-ar', '32000', '-b:a', '80k',
                          str(root / 'web' / 'assets' / (name + '.mp3'))], check=True)
