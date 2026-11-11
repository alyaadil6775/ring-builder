from pathlib import Path
f=Path(__file__).with_name('build_models.py')
exec(compile(f.read_text().split('# Save a clean editable assembly')[0],str(f),'exec'))
