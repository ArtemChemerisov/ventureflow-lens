from pathlib import Path
import json
p=Path(__file__).parent
html=(p/'template.html').read_text()
engine=(p/'engine.mjs').read_text().replace('export const ','const ').replace('export function ','function ')
data='const DATA='+json.dumps(json.loads((p/'data.json').read_text()),ensure_ascii=False)+';'
(p/'index.html').write_text(html.replace('/* ENGINE */',engine).replace('/* DATA */',data))
