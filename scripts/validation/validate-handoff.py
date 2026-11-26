"""Validate cross-artifact consistency without contacting the reference site."""
import csv
import json
import re
from collections import Counter
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]


def read_json(name):
    return json.loads((ROOT/name).read_text(encoding='utf-8'))


def check_matrix():
    json_rows = read_json('data/feature-parity.json')
    csv_rows = list(csv.DictReader((ROOT/'data/feature-parity.csv').open(encoding='utf-8',newline='')))
    evidence = set(re.findall(r'^## (E\d\d)$',(ROOT/'docs/25_EVIDENCE_INDEX.md').read_text(encoding='utf-8'),re.M))
    md = (ROOT/'docs/21_FEATURE_PARITY_MATRIX.md').read_text(encoding='utf-8')
    ids = [item['featureId'] for item in json_rows]
    md_rows = [line.strip('|').strip().split(' | ') for line in md.splitlines()
               if re.match(r'^\| [A-Z]+-\d+ ',line)]
    assert len(ids) == len(set(ids)) == len(csv_rows) == 84
    json_fields = ('featureId','category','featureName','referenceAvailability','verificationStatus',
                   'evidenceReference','expectedBehavior','implementationComplexity','dependencies',
                   'priority','acceptanceCriteria','implementationStatus')
    for row, csv_row, md_row in zip(json_rows,csv_rows,md_rows,strict=True):
        fields = [row[name] for name in json_fields]
        assert fields == list(csv_row.values()) == md_row, row['featureId']
        assert row['implementationStatus'] == 'NOT STARTED'
        assert set(row['evidenceReference'].split(',')) <= evidence
    return dict(Counter(row['referenceAvailability'] for row in json_rows))


def check_fixture():
    schema = read_json('data/schemas/topology.schema.json')
    bundle = read_json('data/test-fixtures/multicamera.project.json')
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    validator.validate(bundle)
    signals = {s['id'] for s in bundle['signals']}
    templates = {(t['id'], t['revision']): t for t in bundle['templates']}
    assert len(signals) == len(bundle['signals'])
    assert len(templates) == len(bundle['templates'])
    page = bundle['project']['pages'][0]
    equipment = {d['id']: d for d in page['equipment']}
    assert len(equipment) == len(page['equipment']) == 6
    assert len(page['connections']) == 5
    for device in page['equipment']:
        assert (device['template']['id'], device['template']['revision']) in templates
        assert len({p['id'] for p in device['ports']}) == len(device['ports'])
        assert all(set(p['capabilityIds']) <= signals for p in device['ports'])
    for connection in page['connections']:
        for role, direction in [('from','output'),('to','input')]:
            endpoint = connection[role]
            device = equipment[endpoint['deviceId']]
            port = next(p for p in device['ports'] if p['id'] == endpoint['portId'])
            assert port['direction'] in (direction,'bidirectional')
            assert connection['signalId'] in port['capabilityIds']


def check_references():
    docs = sorted((ROOT/'docs').glob('*.md'))
    assert [file.name[:2] for file in docs] == [f'{number:02}' for number in range(27)]
    for doc in ROOT.rglob('*.md'):
        for reference in re.findall(r'\]\(([^():\s]+)(?:#[^)\s]+)?\)',doc.read_text(encoding='utf-8')):
            reference = reference.split('#',1)[0]
            if reference:
                assert (doc.parent/reference).exists(), (doc,reference)
    assert len(list((ROOT/'research/screenshots').glob('*.png'))) == 22
    geometries = read_json('research/experiments/routing-results.json')
    assert sum(len(case['results']) for case in geometries['cases']) == 23


if __name__ == '__main__':
    print('Parity formats agree:', check_matrix())
    check_fixture()
    print('Schema and six-device/five-cable fixture passed.')
    check_references()
    print('All 27 docs, local links, 22 screenshots and 23 geometry result records passed.')
