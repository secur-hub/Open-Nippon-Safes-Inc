"""Tutti gli altri personaggi: riquadro del viso per ogni espressione, chi e', che umore ha. OPZ = casi particolari"""
A = {}; OPZ = {}
def v(nome, chi, *espr, **o):      # espr: (x, y, lato, umore) oppure None se quell'espressione non parla mai
    A[nome] = (nome+'_talk', len(espr), [e and e[:3] for e in espr], chi, [e and e[3] for e in espr]); OPZ[nome] = o
v('disk1_police', 'a burly policeman with a peaked cap, huge ears and a very long chin', (68, 114, 270, 'smug, broad toothy grin'), None, None, collo=330)
v('disk1_vecchio', 'an old portrait of a stern man in black and white, with a big handlebar moustache; the whole tile is in greyscale', (92, 110, 215, 'solemn'), (92, 110, 215, 'solemn and annoyed'), extra='The picture is strictly BLACK AND WHITE. The moustache stays in place; the mouth opens under it. ')
v('disk2_direttore', 'a strong prison director with black hair, sideburns and a black goatee, seen turned to the left', (75, 85, 212, 'authoritative'), collo=270, extra='The goatee moves together with the chin. ')
v('disk2_giocatore', 'a shady gambler with a wide-brimmed hat, thin moustache and stubble', (90, 120, 212, 'boastful'), collo=300)
v('disk2_guru', 'a very old, serene, bald hermit with a long white moustache and a long flowing white beard; his eyes are closed', (105, 80, 190, 'serene, eyes closed in meditation'), ruota=True, occhi=False, sotto=1, collo=230, extra='The mouth is partly hidden by the moustache and beard: the lips and the dark opening show between them and the hair of the beard moves with the chin. In tile 9 the mouth and everything else is as in the attached picture. ')
v('disk2_imperatore', 'a plump middle-aged Japanese emperor with a short black beard and moustache', (75, 105, 215, 'dignified'), (75, 105, 215, 'angry'), (75, 100, 215, 'cheerful'), (60, 100, 280, 'suspicious'), None, collo=290, extra='The beard moves together with the chin. ', speciali={3: dict(testo='sportello', bocca=[[62, 150, 276, 92]], occhi=[[62, 150, 276, 92]], fisso=1)})
v('disk2_karaoke', 'a machine with a green phosphor screen that shows a simple glowing cartoon face', None, (75, 95, 250, 'winking, joyful smile'), (55, 95, 250, 'angry, tongue sticking out'), fisso=1, speciali={1: dict(testo='schermo', bocca=[[95, 152, 215, 108]], occhi=False), 2: dict(testo='schermo', bocca=[[92, 171, 210, 86]], occhi=False)})
v('disk2_monaco1', 'a stern Japanese monk with rectangular glasses, a tall black hat and a white chin strap', (95, 125, 212, 'severe'), collo=310, extra='The white strap under the chin follows the chin. ')
v('disk2_monaco2', 'a friendly Japanese monk with a shaved head', (90, 112, 215, 'cheerful'), collo=300)
v('disk2_segretario', 'a thin, haughty butler with a long nose and spiky black hair, turned to the left', (78, 84, 220, 'haughty, disgusted'), collo=265)
v('disk2_sento', 'a stout, balding man wrapped in a white bath towel, thick black eyebrows, turned to the left', (62, 75, 200, 'smug'), collo=250)
v('disk2_suicida', 'a scruffy man with long brown hair and stubble', (72, 92, 200, 'desperate, downcast'), (72, 90, 205, 'overjoyed'), collo=270)
v('disk2_uccello', 'a black talking myna bird with an orange beak and a crest of feathers, seen from the side', (5, 95, 230, 'grumpy'), testo='becco', bocca=[[5, 128, 172, 185], [176, 182, 44, 100]], occhi=[[178, 122, 56, 56]], collo=285)
v('disk3_barman', 'a weary Japanese bartender with black hair, stubble and a thin moustache, a cigarette between his lips, turned to the left', (68, 82, 200, 'tough, weary'), collo=265, extra='The cigarette stays between the lips at the same corner of the mouth, in exactly the same position in all nine tiles. ')
v('disk3_bemutsu', 'an elderly Japanese gentleman with a top hat, monocle and a very long thin white moustache', (80, 130, 185, 'pompous, satisfied'), collo=280, extra='The long moustache never moves; the mouth opens just below it. ')
v('disk3_chan', 'a kind elderly Japanese man with grey hair, turned to the left', (75, 105, 200, 'friendly smile'), collo=270)
v('disk3_donna0', 'an elegant adult woman with long wavy red hair and red lipstick', (122, 95, 175, 'astonished'), collo=250)
v('disk3_drki', 'a gaunt old villain with tiny round blue glasses and a hearing aid, a very long jaw, turned to the left', (60, 135, 230, 'furious'), collo=320, bocca=[[60, 197, 232, 170]], extra='In tile 9 the eyes are closed behind and above the same glasses. ')
v('disk3_guanti', 'a massive doorman with a peaked cap whose shiny visor hides his eyes', (100, 130, 200, 'grim'), occhi=False, collo=300, extra='The eyes are hidden by the visor: tile 9 is identical to the attached picture. ')
v('disk3_losco', 'a mysterious man with hat and raised collar: his face is a black shadow in which only the white eyes and the teeth can be seen', (145, 180, 155, 'sly'), collo=330, bocca=[[176, 238, 108, 72]], occhi=[[150, 190, 150, 32]], extra='The face stays a pure black shadow: only the teeth and the shape of the mouth change (when the lips are closed the teeth disappear and only a very thin grey line remains); in tile 9 the two white eyes become thin closed lines. ')
v('disk3_maxkos', 'a young man', (110, 165, 205, 'ironic smile'), (80, 145, 226, 'sly, a cigar in the corner of his mouth'), collo=325, persone={0: 'a handsome young man with messy black hair', 1: 'a freckled young man with blond hair and rectangular glasses'}, speciali={1: dict(extra='The cigar stays in the same corner of the mouth, in exactly the same position in all nine tiles; the lips move around it. In tile 9 the eyes are closed behind the same glasses. ')})
v('disk3_negro', 'a cool Black man with a blond quiff, a black beard and big black wraparound sunglasses', (100, 120, 200, 'cool, relaxed'), occhi=False, collo=290, extra='The eyes are hidden by the sunglasses: tile 9 is identical to the attached picture. The beard moves together with the chin. ')
v('disk3_passa1', 'a serious young Japanese man with short black hair', (94, 122, 225, 'cold'), collo=290)
v('disk3_passa3', 'a placid Japanese man with short hair and a dark uniform collar', (98, 118, 205, 'placid'), collo=290)
v('disk3_pazza1', 'a chubby, odd woman with red pigtails, freckles and a long fringe that covers one eye', (100, 135, 200, 'stunned'), collo=300, extra='Only one eye is visible: in tile 9 that one is closed. ')
v('disk3_pazza2', 'an adult woman with long straight black hair with a white streak, bright blue eye shadow and a small red dot on the forehead', (122, 112, 225, 'dreamy, aloof'), collo=290)
v('disk3_pazza3', 'an adult woman with a blue-black rockabilly quiff and curls, heavy make-up and a gold earring, turned to the left', (64, 104, 246, 'aggressive, scornful'), collo=300)
v('disk3_perdelook', 'an adult woman with wet red hair and running mascara', (120, 125, 180, 'furious'), collo=275)
v('disk3_police', 'a skinny policeman with a peaked cap, big ears and a long nose', (120, 118, 200, 'laughing out loud'), (120, 130, 200, 'annoyed'), None, collo=300)
v('disk3_punk', 'a muscular punk with a red mohawk and an earring', (95, 118, 205, 'threatening'), collo=290)
v('disk3_secondo', 'a sturdy prison guard with a peaked cap, a big red nose, black moustache and beard', (80, 112, 210, 'laughing heartily'), (80, 112, 210, 'furious'), collo=300, bocca=[[80, 180, 210, 142]], extra='Moustache and beard follow the lips and the chin. ')
v('disk3_segretario', 'an elderly butler with drooping eyelids, black hair and an extremely long chin, turned to the left', (72, 130, 225, 'bored, solemn'), collo=325)
v('disk3_taxista', 'a huge bald taxi driver with thick black eyebrows and an earring', (95, 108, 185, 'grumpy'), (86, 106, 222, 'furious'), (95, 108, 185, 'happy, broad smile'), collo=265, speciali={2: dict(bocca=[[95, 182, 185, 111], [222, 158, 58, 30]])})
v('disk3_tele', 'a Japanese newsreader with blue-black hair', (112, 118, 175, 'serious, professional'), collo=265)
v('disk4_cameriera', 'an adult Japanese woman with long black hair, straight fringe and a red bow', (92, 124, 222, 'frightened, astonished'), collo=300)
v('disk4_cassiera', 'an elegant adult woman with long wavy grey hair that covers one eye, dark red lipstick', (95, 92, 185, 'haughty, languid'), collo=255)
v('disk4_cuoco', 'a jolly cook with a tall white hat, a black moustache and a gold tooth', (66, 74, 246, 'laughing'), collo=285, extra='The gold tooth stays in the same place among the upper teeth, whenever the upper teeth are visible. The moustache stays above the mouth. ')
v('disk4_figaro', 'a vain barber with a flat-top black haircut, long sideburns, long nose and chin', (80, 92, 250, 'smug half smile'), (80, 92, 250, 'enthusiastic'), collo=300, speciali={1: dict(occhi=[[86, 102, 164, 60]])})
v('disk4_hotdog', 'a hot-dog seller with a paper cap and a thin moustache', (105, 125, 145, 'kind, a little tired'), collo=255)
v('disk4_ominos', 'a grumpy elderly man with bushy white eyebrows and tiny half-moon glasses', (75, 95, 195, 'grumpy'), collo=270)
v('disk4_portiere', 'a hotel porter with a black bowl haircut, stubble and a black turtleneck', (70, 94, 258, 'surly'), (70, 94, 258, 'terrified'), collo=300)
v('disk4_punks', 'a punk', (90, 117, 200, 'bored, scornful'), (108, 126, 212, 'sullen'), collo=290, persone={0: 'an adult punk woman with tousled yellow hair and earrings', 1: 'an adult punk man with a blond tuft over one eye and big ears'})
v('disk4_rice1', 'a scientist', (68, 104, 195, 'severe'), (60, 90, 222, 'sad, weary'), collo=275, persone={0: 'a middle-aged scientist with black hair and metal glasses, turned to the left', 1: 'an old professor with grey hair and a short grey beard, turned to the left'})
v('disk4_robot', 'a robot whose head is a blue glass visor on which a very simple cartoon face is drawn', (195, 195, 150, 'happy'), (195, 195, 150, 'angry, teeth like a grid'), testo='schermo', bocca=[[215, 259, 118, 42]], occhi=[[215, 215, 118, 43]], fisso=1)
v('disk4_segretaria', 'an elegant adult secretary with a smooth red bob and dark red lipstick, turned to the left', (64, 91, 192, 'cold'), collo=255)
v('drki', 'a gaunt old villain with tiny round blue glasses and a hearing aid, a very long jaw, turned to the left', (52, 128, 232, 'sinister'), collo=310, extra='In tile 9 the eyes are closed behind and above the same glasses. ')
v('giornalaio', 'a cheerful elderly Japanese newsagent with grey hair, turned to the left', (75, 105, 200, 'cheerful smile'), collo=265)
v('guardiano', 'a plump museum guard with a black moustache and grey-streaked hair', (65, 100, 205, 'sly, self-satisfied'), (56, 92, 236, 'shouting, furious'), collo=285, extra='The moustache stays above the mouth. ')
v('passa2', 'an adult geisha with white make-up, red lips and red flowers in her black hair', (92, 135, 165, 'gentle'), collo=275)
TESTI = {
'becco': ('ONLY THE BEAK (upper and lower half, tongue and dark inside)', 'the bird', """1. Beak completely closed.
2. Beak wide open, tongue and dark throat visible.
3. Beak half open.
4. Beak open about three quarters, tongue raised.
5. Beak barely open, a thin dark slit.
6. Beak barely open, tip of the tongue between the two halves.
7. Beak open about one third, tongue raised.
8. Beak open about one quarter, tongue low.
9. EYE CLOSED: the beak is exactly as in the attached picture and the eye is closed by a dark feathered eyelid.
The base of the beak, where it joins the feathers, never moves. """),
'schermo': ('ONLY THE DRAWN MOUTH of the simple cartoon face on the screen (same colour, same line thickness, same glow)', 'the face', """1. Mouth closed: one simple closed line.
2. Mouth wide open, big simple shape.
3. Mouth open a little and wide.
4. Mouth open, round "O" shape.
5. Mouth as a small round "o".
6. Mouth almost closed, a wide low shape.
7. Mouth half open.
8. Mouth as two rows of simple teeth, almost closed.
9. EYES CLOSED: the mouth is exactly as in the attached picture and the drawn eyes are closed, two simple lines.
IMPORTANT: in tiles 1-8 the old mouth is COMPLETELY ERASED, together with everything that belongs to it (curled ends of the smile, cheek marks, protruding tongue, drops next to the mouth), and replaced by ONE single clean connected mouth shape in its place, same mood. Clean empty screen all around it. The screen, its frame, its light and reflections, the drawn eyes and nose stay identical. """),
'sportello': ('ONLY EYES AND EYEBROWS of the man who looks through the hatch', 'the man', """The man is speaking behind the door: his mouth is hidden, only eyes, eyebrows and forehead creases accompany the words.
1. Eyes slightly narrowed, eyebrows low.
2. Eyes wide open, eyebrows raised high, forehead wrinkled.
3. Eyebrows raised a little.
4. Eyebrows raised, eyes a bit more open.
5. Eyebrows drawn together, eyes attentive.
6. One eyebrow raised.
7. Exactly as in the attached picture, cheeks slightly raised.
8. Eyes half closed, cheeks raised.
9. EYES CLOSED: a natural blink, eyelids fully down, eyebrows as in the attached picture.
The wooden door, the hatch, its frame, hinges and screws stay identical. """)}
# apparecchi: niente bocca, ma griglie che vibrano, spie e schermi che seguono la voce
SUONI = {
 'disk3_citofono': [['griglia', 201, 161, 82, 82], ['luce', 133, 291, 44, '255,170,60']],
 'disk2_mona': [['griglia', 199, 201, 24, 30], ['luce', 199, 201, 46, '255,214,150']],
 'disk3_mitsu': [['fessure', 129, 206, 142, 120], ['luce', 201, 119, 50, '150,190,255'], ['luce', 201, 44, 12, '255,60,40']],
 'disk3_autoradio': [['barre', 169, 187, 28, 34], ['barre', 281, 187, 20, 34], ['luce', 73, 279, 20, '110,255,60'], ['luce', 327, 279, 20, '110,255,60']],
 'disk2_karaoke': [['onda', 74, 120, 252, 106], ['luce', 200, 168, 120, '120,255,90']]}      # solo la prima schermata, con la scritta
