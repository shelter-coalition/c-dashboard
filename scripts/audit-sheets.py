"""Download the site's source sheets for a reproducible, read-only data audit."""
import argparse
import csv
import io
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen

SHEET_ID = '1m_63cNCPGooBCYKtfwWZI7RCaF9vcQT2UBLP4EjIVqc'
SOURCES = {
    'header': '0', 'numbers': '1381687234', 'chart': '375242369',
    'partnersUA': 'partnerMarkersUA', 'partnersEN': 'partnerMarkersENG',
    'projectsUA': '75945093', 'projectsEN': '785826882',
    'pmuUA': 'pmuMarkersUA', 'pmuEN': 'pmuMarkersENG',
    'regionsUA': '2123194705', 'regionsEN': '110046354',
    'contributions': 'contributions', 'countriesCoalitionMembers': 'countriesCoalitionMembers',
    'members': '208691322', 'organizations': '1785694154',
    'timelineUA': '558290384', 'timelineEN': '1135787459',
    'pillarUA': '803221577', 'pillarEN': '1065979115',
    'implementationUA': '538852348', 'implementationEN': '1485895566',
}

def download(item):
    name, gid = item
    selector = f"gid={gid}" if gid.isdecimal() else f"sheet={gid}"
    url = f'https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&{selector}'
    with urlopen(url, timeout=30) as response:
        content = response.read().decode('utf-8-sig')
    if content.lstrip().startswith('<'):
        raise ValueError(f'{name}: expected CSV, received HTML')
    reader = csv.DictReader(io.StringIO(content))
    rows = [{k.strip(): (v or '').strip() for k, v in row.items()} for row in reader]
    rows = [row for row in rows if any(row.values())]
    return name, {'gid': gid, 'headers': reader.fieldnames, 'rows': rows}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path,
                        default=Path(__file__).resolve().parents[1] / '.audit' / 'sheets.json')
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=4) as pool:
        sheets = dict(pool.map(download, SOURCES.items()))
    audit = {'fetchedAt': datetime.now(timezone.utc).isoformat(), 'spreadsheetId': SHEET_ID, 'sheets': sheets}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(audit, ensure_ascii=False, indent=2), encoding='utf-8')
    for name, sheet in sheets.items():
        print(json.dumps({'sheet': name, 'rows': len(sheet['rows']), 'headers': sheet['headers']}, ensure_ascii=True))
