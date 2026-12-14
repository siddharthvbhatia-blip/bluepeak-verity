#!/usr/bin/env python3
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import sys
root=Path('.')
class Page(HTMLParser):
 def __init__(self):
  super().__init__(); self.ids=set(); self.links=[]; self.duplicates=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:
   if a['id'] in self.ids:self.duplicates.append(a['id'])
   self.ids.add(a['id'])
  for k in ('href','src'):
   if k in a:self.links.append(a[k])
pages={}
for path in root.glob('*.html'):
 p=Page();p.feed(path.read_text(encoding='utf-8'));pages[path.name]=p
errors=[]
for path,p in pages.items():
 for d in p.duplicates:errors.append(f'{path}: duplicate id {d}')
 for link in p.links:
  u=urlsplit(link)
  if u.scheme or u.netloc:continue
  target=u.path.lstrip('/') or path
  if not (root/target).exists():errors.append(f'{path}: missing {link}')
  elif target in pages and u.fragment and u.fragment not in pages[target].ids:errors.append(f'{path}: missing anchor {link}')
for path in ['index.html','services.html','pricing.html','about.html','singapore-accounting-firms.html','xero-certified.html','privacy.html','terms.html','404.html']:
 text=(root/path).read_text()
 if 'assets/bluepeak-horizon.css?' not in text or 'assets/script.js' in text:errors.append(f'{path}: design inconsistency')
if errors:sys.exit('\n'.join(errors))
print('Shared design, local assets and anchors verified.')

# Ensure the public contact address and enquiry handler agree.
for path in ('index.html','privacy.html','terms.html','assets/bluepeak-site.js'):
 content=(root/path).read_text()
 assert 'info@bluepeakverity.com' in content, path
 assert 'siddharth.v.bhatia@gmail.com' not in content, path

# The official organization profile must be present in the shared footer.
for path in pages:
 content=(root/path).read_text()
 assert 'href="https://www.linkedin.com/company/bluepeak-verity/"' in content, path
assert '"sameAs":["https://www.linkedin.com/company/bluepeak-verity/"]' in (root/'index.html').read_text()

# Validate the three published leadership profiles and original uploaded photograph.
import hashlib
assert hashlib.sha256((root/'assets/hunny-badlani.webp').read_bytes()).hexdigest() == '371c8c04d20f7586807dc2c1f5c2efe5272ae2eec42136f6098768efad64bd19'
for path in ('index.html','about.html'):
 content=(root/path).read_text()
 for name, role in [('CA. Siddharth Bhatia','Founder and CEO'),('CA. Pooja Manavat','Chief Finance Lead'),('CA. Hunny Badlani','Senior Strategic Advisor')]:
  assert name in content and role in content, (path,name)
