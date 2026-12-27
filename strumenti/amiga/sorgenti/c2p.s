; Dai punti (un byte ciascuno) ai piani dell'Amiga, 32 punti per volta. Scritto per questo gioco.
; void c2p40(__reg("a0") punti, __reg("a1") piani, __reg("d0") gruppi da 32 per riga, __reg("d1") righe, __reg("d2") salto punti a fine riga)   riga intrecciata: 8 piani da 40 byte
; void c2p80(...)   lo stesso con piani da 80 byte
        machine 68020
        section "CODE",code
SCAMBIA macro                   ; \1 prima, \2 dopo, \3 maschera, \4 passo   (usa d4)
        move.l  \2,d4
        lsr.l   #\4,d4
        eor.l   \1,d4
        and.l   \3,d4
        eor.l   d4,\1
        lsl.l   #\4,d4
        eor.l   d4,\2
        endm
META    macro                   ; \1 = primo posto: legge quattro lunghe e lascia in d0-d3 i bit gia' divisi a gruppi
        move.l  \1(a0),d0
        move.l  \1+8(a0),d1
        move.l  \1+16(a0),d2
        move.l  \1+24(a0),d3
        swap    d2
        move.w  d2,d4
        move.w  d0,d2
        move.w  d4,d0
        swap    d2
        swap    d3
        move.w  d3,d4
        move.w  d1,d3
        move.w  d4,d1
        swap    d3
        SCAMBIA d0,d1,#$00ff00ff,8
        SCAMBIA d2,d3,#$00ff00ff,8
        SCAMBIA d0,d2,d6,2
        SCAMBIA d1,d3,d6,2
        SCAMBIA d0,d1,d7,1
        SCAMBIA d2,d3,d7,1
        endm
CDUEP   macro                   ; \1 = byte per riga di un piano
        movem.l d2-d7/a2-a6,-(sp)
        move.l  d0,-(sp)
        move.l  d1,-(sp)
        move.l  d2,-(sp)
        lsl.l   #2,d0
        move.l  #\1*8,d3
        sub.l   d0,d3
        move.l  d3,-(sp)        ; salto dei piani a fine riga
        move.l  #$33333333,d6
        move.l  #$55555555,d7
.riga\@ move.l  12(sp),d5
.gru\@  META    0
        movea.l d0,a2
        movea.l d1,a3
        movea.l d2,a4
        movea.l d3,a5
        movea.l d5,a6
        META    4
        move.l  #$0f0f0f0f,d5
        move.l  a2,d4
        exg     d0,d4           ; d0 = primo, d4 = quinto
        move.l  d4,-(sp)
        move.l  (sp),d4
        lsr.l   #4,d4
        eor.l   d0,d4
        and.l   d5,d4
        eor.l   d4,d0
        lsl.l   #4,d4
        eor.l   d4,(sp)
        move.l  (sp)+,d4
        move.l  d0,\1*7(a1)
        move.l  d4,\1*3(a1)
        move.l  a3,d0
        move.l  d1,d4
        lsr.l   #4,d4
        eor.l   d0,d4
        and.l   d5,d4
        eor.l   d4,d0
        lsl.l   #4,d4
        eor.l   d1,d4
        move.l  d0,\1*6(a1)
        move.l  d4,\1*2(a1)
        move.l  a4,d0
        move.l  d2,d4
        lsr.l   #4,d4
        eor.l   d0,d4
        and.l   d5,d4
        eor.l   d4,d0
        lsl.l   #4,d4
        eor.l   d2,d4
        move.l  d0,\1*5(a1)
        move.l  d4,\1(a1)
        move.l  a5,d0
        move.l  d3,d4
        lsr.l   #4,d4
        eor.l   d0,d4
        and.l   d5,d4
        eor.l   d4,d0
        lsl.l   #4,d4
        eor.l   d3,d4
        move.l  d0,\1*4(a1)
        move.l  d4,(a1)+
        lea     32(a0),a0
        move.l  a6,d5
        subq.l  #1,d5
        bne     .gru\@
        adda.l  4(sp),a0
        adda.l  (sp),a1
        subq.l  #1,8(sp)
        bne     .riga\@
        lea     16(sp),sp
        movem.l (sp)+,d2-d7/a2-a6
        rts
        endm
        public  _c2p40
        public  _c2p80
        cnop    0,4
_c2p40  CDUEP   40
        cnop    0,4
_c2p80  CDUEP   80
        end
