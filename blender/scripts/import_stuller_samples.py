"""Read the user-supplied SQLite snapshot; export a small dimensioned sample catalog."""
from pathlib import Path
import sqlite3,json,re
ROOT=Path(__file__).resolve().parents[2]
db=ROOT.parent/'site/stuller.stones.db'
c=sqlite3.connect(db.as_uri()+'?mode=ro',uri=True);c.row_factory=sqlite3.Row
records=[]
for source,shape in [('ROUND','Round'),('OVAL','Oval'),('EMERALD','Emerald'),('SQUARE','Princess'),('CUSHION','Cushion'),('PEAR','Pear'),('MARQUISE','Marquise'),('RADIANT','Radiant'),('ASSCHER','Asscher'),('HEART','Heart')]:
 for row in c.execute("SELECT * FROM stones WHERE shape=? AND kind='Lab-Grown Diamond' AND color NOT IN ('Fa') ORDER BY ABS(caratWeight-1.5),id",(source,)):
  if shape=='Princess' and 'princess' not in (row['cut'] or '').lower():continue
  dims=[float(x) for x in re.findall(r'\d+(?:\.\d+)?',row['measurements'] or '')]
  if len(dims)!=3 or not all(0<x<15 for x in dims):continue
  # Preserve source order for the heart; orient other shapes with their longer axis north/south.
  length,width,depth=dims
  if shape!='Heart':length,width=max(length,width),min(length,width)
  records.append(dict(id='stuller-'+row['id'].lower().replace(':','-'),shape=shape,carat=row['caratWeight'],lengthMm=length,widthMm=width,depthMm=depth,price=0,sourcePrice=row['price'],currency=None,source='Stuller database snapshot',sourceId=row['id'],sourceShape=row['shape'],sourceMeasurements=row['measurements'],kind=row['kind'],stoneType=row['stoneType'],color=row['color'],clarity=row['clarity'],cut=row['cut'],updatedAt=row['updatedAt'],geometryApproximate=True,certification=row['certification'],certificationNumber=row['certificationNumber'],certificationAvailable=bool(row['certificationNumber']),availability='Not verified'))
  break
 else:raise ValueError('No valid sample for '+shape)
c.close()
(ROOT/'src/stullerSamples.js').write_text('// Selected records from the supplied local database; no live inventory claims.\nexport const stullerSamples = '+json.dumps(records,indent=2)+';\n')
(ROOT/'blender/stuller-samples.json').write_text(json.dumps(records,indent=2))
print('IMPORTED',len(records),'DIMENSIONED_SAMPLES')
