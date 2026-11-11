from pathlib import Path
import json
import shutil
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[2]
records=json.loads((ROOT/'public/models/variations/manifest.json').read_text())
renders=ROOT/'blender/renders/variations'
previews=ROOT/'public/previews';previews.mkdir(parents=True,exist_ok=True)
for record in records:shutil.copy2(renders/record['render'],previews/record['render'])
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',23)
title=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',32)
for category in ['settings','layouts','accents','bands']:
    items=[r for r in records if r['category']==category]
    for page in range((len(items)+7)//8):
        batch=items[page*8:page*8+8];rows=(len(batch)+3)//4
        sheet=Image.new('RGB',(1600,70+rows*430),'#faf8f4');draw=ImageDraw.Draw(sheet)
        draw.text((24,18),f'{category.title()} — {page+1}',font=title,fill='#292820')
        for i,item in enumerate(batch):
            x=(i%4)*400;y=70+(i//4)*430
            im=Image.open(renders/item['render']).convert('RGB');im.thumbnail((390,375));sheet.paste(im,(x+(400-im.width)//2,y))
            draw.text((x+15,y+385),item['name'],font=font,fill='#292820')
        sheet.save(renders/f'final-{category}-sheet-{page+1}.jpg',quality=94)
print('Contact sheets complete:',len(records),'variations')
