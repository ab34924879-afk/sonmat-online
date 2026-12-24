import sys,base64,requests,time
from concurrent.futures import ThreadPoolExecutor
P="""Image 1 is a flat colour blockout (geometry guide) of a wide, LOW one-storey fantasy village shop in 2:1 isometric view. Image 2 is the existing painted shop whose look must be kept.
Paint the building of image 1 as finished game art in exactly the art style of image 2: hand-painted, crisp dark contour lines, same rubble-stone lower wall, same timber framing with cream plaster, same roof tile colour, same warm window light, same lighting.
GEOMETRY IS FIXED by image 1: identical position, size, wall corners, wall height, roof outline and ridge line, chimney, door, steps and windows, pixel for pixel. Do not make the building taller, do not raise the roof, do not zoom, crop or shift.
SCALE: a person is only slightly shorter than the door. All parts are person sized and therefore small and numerous: small cobbles (many courses), many small narrow roof tiles in at least 12 rows, thin timber beams, small door hardware, a small lantern beside the door. Never oversized stones, tiles or ornaments.
{d}
Background: perfectly flat pure magenta #FF00FF everywhere outside the building, no ground, no grass, no cast shadow, no text."""
D={'smith':'Weapon shop: slate blue roof, blue and cream striped awning over the window on the left wall with a flower box, round wooden sign with two crossed swords on the beam, a small weapon rack with spears and a small barrel of swords standing against the right wall between the window and the front corner (no taller than 3/4 of the door).',
'armor':'Armour shop: red roof, red and cream striped awning over the window on the left wall with a flower box, round wooden sign with a steel helmet on the beam, a small steel breastplate and a small round red and white shield hanging on the right wall beside the door (person sized).',
'potion':'Potion shop: mossy green roof, the right wall window is a display window full of small glowing potion bottles with a flower box, round wooden sign with a green flask on the beam, small lavender pots beside the steps.',
'sage':"Sage's skill book shop: purple roof with the small round turret with a pointed purple cap and gold tip, cold blue window panes, flower box, round wooden sign with an open book and a star on the beam, a small lavender pot beside the steps."}
O="""Image 1 is a painted building sprite with its wooden door closed. Return image 1 unchanged in every pixel except inside the door frame: the door leaf is swung inwards and open, showing a warm lit wooden interior behind it. Same door frame, same position and size, steps unchanged. Everything else identical. Flat magenta #FF00FF background."""
def go(j):
    name,srcs,prompt=j
    for t in range(3):
        try:
            r=requests.post('https://api.openai.com/v1/images/edits',headers={'Authorization':'Bearer sk-dummy'},files=[('image[]',(f'{i}.png',open(s,'rb'),'image/png')) for i,s in enumerate(srcs)],data={'model':'gpt-image-2.6-sunburst','prompt':prompt,'size':'1536x1024','quality':'high','n':1},timeout=280)
        except Exception as e:print(name,e);continue
        if r.ok:open(f'out/{name}.png','wb').write(base64.b64decode(r.json()['data'][0]['b64_json']));print(name,'ok',flush=True);return
        print(name,r.status_code,r.text[:200]);time.sleep(4)
if __name__=='__main__':
    m=sys.argv[1];ks=sys.argv[2].split(',') if len(sys.argv)>2 else list(D)
    J=[(f'{k}_{v}',[f'in/{k}.png',f'../raw/{k}_1.png'],P.format(d=D[k])) for k in ks for v in'ab'] if m=='a' else [(f'{k}_o',[f'sel/{k}.png'],O) for k in ks]
    with ThreadPoolExecutor(8) as e:list(e.map(go,J))
