"""Check the exported deliverable set, glTF bounds, and rendered image content."""
import json,struct,math
from pathlib import Path
from PIL import Image,ImageStat
ROOT=Path(__file__).resolve().parents[2]
models=ROOT/'public/models/variations'
records=json.loads((models/'manifest.json').read_text())
assert len(records)==54
assert len({r['id'] for r in records})==54
counts={}
for r in records:
    counts[r['category']]=counts.get(r['category'],0)+1
    raw=(models/r['model']).read_bytes()
    assert raw[:4]==b'glTF' and struct.unpack_from('<I',raw,4)[0]==2
    assert struct.unpack_from('<I',raw,8)[0]==len(raw)
    length,kind=struct.unpack_from('<II',raw,12);assert kind==0x4E4F534A
    data=json.loads(raw[20:20+length]);assert data['meshes'] and data['materials']
    for accessor in data['accessors']:
        for v in accessor.get('min',[])+accessor.get('max',[]):assert math.isfinite(v)
    path=ROOT/'blender/projects/variations'/r['project'];assert path.stat().st_size>1000
    image=Image.open(ROOT/'blender/renders/variations'/r['render']).convert('RGB')
    assert image.size==(640,600)
    assert max(ImageStat.Stat(image).stddev)>10
    assert (ROOT/'public/previews'/r['render']).is_file()
assert counts=={'settings':15,'layouts':17,'accents':8,'bands':14}
print('Validated 54 GLBs, Blender projects, renders, and website previews:',counts)
