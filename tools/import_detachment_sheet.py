#!/usr/bin/env python3
"""Rebuild data/enhancements.js and data/stratagems.js from the detachment reference spreadsheet.

Usage:  python3 tools/import_detachment_sheet.py Tyranid_Detachments_Reference.xlsx
Needs:  pip install openpyxl
The 'Restrictions / Eligible Models' text is turned into a machine-readable `req` (see REQ below).
Add a line to REQ if a new restriction wording appears.
"""
import json, re, sys, openpyxl

DET = {'Invasion Fleet': 'invasion-fleet', 'Crusher Stampede': 'crusher-stampede', 'Unending Swarm': 'unending-swarm',
       'Assimilation Swarm': 'assimilation-swarm', 'Vanguard Onslaught': 'vanguard-onslaught', 'Synaptic Nexus': 'synaptic-nexus',
       'Subterranean Assault': 'subterranean-assault', 'Ambush Predators': 'ambush-predators',
       'Talons of the Norn Queen': 'talons-of-the-norn-queen', 'Warrior Bioform Onslaught': 'warrior-bioform-onslaught'}
# kw = unit must have all these keywords; notKw = must have none; name = regex on unit name; noChar = ignores the Character rule
REQ = {'TYRANIDS only': {}, 'MONSTER only': {'kw': ['Monster']}, 'Non-MONSTER only': {'notKw': ['Monster']},
       'VANGUARD INVADER only': {'kw': ['Vanguard Invader']}, 'PSYKER only': {'kw': ['Psyker']}, 'SYNAPSE only': {'kw': ['Synapse']},
       'Deep Strike model only': {'kw': ['Deep Strike']},
       'TRYGON only': {'name': 'Trygon', 'noChar': True},
       'NORN EMISSARY only': {'name': 'Norn Emissary', 'noChar': True},
       'NORN ASSIMILATOR only': {'name': 'Norn Assimilator', 'noChar': True},
       "NEUROLICTOR, LICTOR, or VON RYAN'S LEAPERS only": {'name': "Neurolictor|Lictor|Von Ryan"},
       "VON RYAN'S LEAPERS only": {'name': "Von Ryan"},
       'WINGED TYRANID PRIME or TYRANID PRIME WITH LASH WHIP only': {'name': '^(Winged Tyranid Prime|Tyranid Prime with Lash Whip)'}}
js = lambda v: json.dumps(v, ensure_ascii=False)
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
num = lambda v: int(v) if float(v).is_integer() else float(v)

def rows(ws):
    for r in ws.iter_rows(min_row=4, values_only=True):
        if r[0] in DET and r[1]: yield r

wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
enh = []
for r in rows(wb['Enhancements']):
    req = REQ[r[3].strip()]          # KeyError = a restriction wording this script doesn't know yet
    enh.append({'id': slug(r[1].replace('(Aura)', '')), 'det': DET[r[0]], 'n': r[1].replace(' (Aura)', ''), 'aura': '(Aura)' in r[1],
                'pts': num(r[2]), 'restr': r[3], 'fx': r[4], 'req': req})
st = [{'det': DET[r[0]], 'n': r[1], 'cp': num(r[2]), 'phase': r[3], 'target': r[4], 'fx': r[5], 'cat': r[6]} for r in rows(wb['Stratagems'])]
assert len({e['id'] for e in enh}) == len(enh), 'duplicate enhancement ids'

def fmt(e): return '  ' + ', '.join(f'{k}: {js(v)}' for k, v in e.items())
open('data/enhancements.js', 'w', encoding='utf-8').write(
    '/* ENHANCEMENTS: generated from the detachment spreadsheet (tools/import_detachment_sheet.py); safe to edit by hand.\n'
    '   req: kw = needs all these keywords, notKw = needs none, name = regex on the unit name,\n'
    '        noChar = true means the bearer does NOT need the Character keyword. Epic Heroes can never take one. */\n'
    'const ENH = [\n' + '\n'.join('{' + fmt(e).strip() + '},' for e in enh) + '\n];\n')
open('data/stratagems.js', 'w', encoding='utf-8').write(
    '/* STRATAGEMS per detachment: generated from the detachment spreadsheet; safe to edit by hand. */\n'
    'const STRATS = [\n' + '\n'.join('{' + fmt(s).strip() + '},' for s in st) + '\n];\n')
print(len(enh), 'enhancements,', len(st), 'stratagems')
