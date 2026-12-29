"""The numbers of src/cities/<city>.js for the Python tools: LAT0, LON0, KX, KZ, SOUTH, WEST, NORTH, EAST, SIDE. CITY=vilafranca chooses another city than Barcelona."""
import os, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CITY = os.environ.get('CITY') or 'barcelona'
DATA = ROOT / ('public/data' if CITY == 'barcelona' else 'cities/%s/data' % CITY)   # where the city's own files lie
globals().update({k: float(v) for k, v in re.findall(r'export const ([A-Z0-9]+) = (-?[\d.]+);', (ROOT / 'src/cities' / (CITY + '.js')).read_text())})


def project(lat, lon):
    """World metres (x east, z south) of a place on the map."""
    return (lon - LON0) * KX, -(lat - LAT0) * KZ
