/* Schermo a 256 colori: si disegna in memoria veloce, un byte per punto, e si portano sullo schermo solo i riquadri cambiati. */
#include <exec/memory.h>
#include <graphics/gfxbase.h>
#include <graphics/displayinfo.h>
#include <graphics/modeid.h>
#include <intuition/intuitionbase.h>
#include <libraries/asl.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <proto/graphics.h>
#include <proto/intuition.h>
#include <proto/asl.h>
#include <string.h>
#include "schermo.h"
void c2p40(__reg("a0") const UBYTE *, __reg("a1") UBYTE *, __reg("d0") ULONG, __reg("d1") ULONG, __reg("d2") ULONG); void c2p80(__reg("a0") const UBYTE *, __reg("a1") UBYTE *, __reg("d0") ULONG, __reg("d1") ULONG, __reg("d2") ULONG);
WORD K = 1, SW, SH, SCH; UBYTE *tela, *fondo, *velo; static UBYTE *vista; struct Screen *schermo; struct Window *finestra; BOOL pianiVeri;
#define TW 32
#define TH 16
#define TX_MAX 20
#define TY_MAX 30
static UBYTE toccati[TY_MAX][TX_MAX], coperti[TY_MAX][TX_MAX]; static WORD NX, NY; static struct BitMap piani; static UBYTE *chip; static LONG chipLungo; WORD origineX, origineY; static UBYTE rgbOra[768];
BOOL sMemoria(WORD scala)
{
  K = scala; SW = 320 * K; SCH = 200 * K; SH = 240 * K; NX = SW / TW; NY = SH / TH;
  tela = AllocMem((LONG)SW * SH, MEMF_ANY | MEMF_CLEAR); vista = AllocMem((LONG)SW * SH, MEMF_ANY | MEMF_CLEAR); fondo = AllocMem((LONG)SW * SCH, MEMF_ANY | MEMF_CLEAR); velo = AllocMem((LONG)SW * SCH, MEMF_ANY | MEMF_CLEAR); return tela && vista && fondo && velo;
}
void sLibera(void) { if (tela) FreeMem(tela, (LONG)SW * SH); if (vista) FreeMem(vista, (LONG)SW * SH); if (fondo) FreeMem(fondo, (LONG)SW * SCH); if (velo) FreeMem(velo, (LONG)SW * SCH); tela = vista = fondo = velo = NULL; }
BOOL sApri(ULONG modo)
{
  static UWORD penne[] = { 65535 }; struct Rectangle r; WORD i, w = SW, h = SH; LONG bpr = SW / 8;
  if (modo == INVALID_ID || !modo || ModeNotAvailable(modo)) modo = BestModeID(BIDTAG_NominalWidth, SW, BIDTAG_NominalHeight, SH, BIDTAG_DesiredWidth, SW, BIDTAG_DesiredHeight, SH, BIDTAG_Depth, 8, TAG_DONE); if (modo == INVALID_ID) modo = K == 1 ? PAL_MONITOR_ID | LORES_KEY : PAL_MONITOR_ID | HIRESLACE_KEY;
  if (QueryOverscan(modo, &r, OSCAN_TEXT)) { if (r.MaxX + 1 > w) w = r.MaxX + 1; if (r.MaxY + 1 > h) h = r.MaxY + 1; }
  schermo = OpenScreenTags(NULL, SA_DisplayID, modo, SA_Width, w, SA_Height, h, SA_Depth, 8, SA_Type, CUSTOMSCREEN, SA_Quiet, TRUE, SA_ShowTitle, FALSE, SA_Draggable, FALSE, SA_Pens, (ULONG)penne, SA_Title, (ULONG)"Nippon Safes", SA_AutoScroll, TRUE, TAG_DONE);
  if (!schermo) return FALSE; origineX = (schermo->Width - SW) / 2; origineY = (schermo->Height - SH) / 2; if (origineX < 0) origineX = 0; if (origineY < 0) origineY = 0;
  finestra = OpenWindowTags(NULL, WA_CustomScreen, (ULONG)schermo, WA_Left, 0, WA_Top, 0, WA_Width, schermo->Width, WA_Height, schermo->Height, WA_Borderless, TRUE, WA_Backdrop, TRUE, WA_Activate, TRUE, WA_RMBTrap, TRUE, WA_ReportMouse, TRUE, WA_SimpleRefresh, TRUE, WA_NoCareRefresh, TRUE,
    WA_IDCMP, IDCMP_CLOSEWINDOW | IDCMP_MOUSEBUTTONS | IDCMP_RAWKEY | IDCMP_ACTIVEWINDOW | IDCMP_INACTIVEWINDOW, TAG_DONE); if (!finestra) { sChiudi(); return FALSE; }
  SetRast(finestra->RPort, 0); pianiVeri = (GetBitMapAttr(schermo->RastPort.BitMap, BMA_FLAGS) & BMF_STANDARD) != 0;
  if (pianiVeri) {                          /* AGA: conversione nostra in una copia nascosta, poi il blitter */
    chipLungo = bpr * 8 * SH; chip = AllocMem(chipLungo, MEMF_CHIP | MEMF_CLEAR); if (!chip) pianiVeri = FALSE; else { InitBitMap(&piani, 8, SW, SH); piani.BytesPerRow = bpr * 8; for (i = 0; i < 8; i++) piani.Planes[i] = chip + i * bpr; } }
  memset(vista, 0, (LONG)SW * SH); memset(toccati, 1, sizeof toccati); memset(rgbOra, 0, 768); return TRUE;
}
void sChiudi(void) { if (finestra) CloseWindow(finestra); if (schermo) CloseScreen(schermo); if (chip) { WaitBlit(); FreeMem(chip, chipLungo); } finestra = NULL; schermo = NULL; chip = NULL; }
void sColori(const UBYTE *rgb, WORD luce)
{
  static ULONG t[770]; WORD i; if (rgb) memcpy(rgbOra, rgb, 768); if (!schermo) return; t[0] = 256L << 16; for (i = 0; i < 768; i++) { ULONG v = luce >= 256 ? rgbOra[i] : ((ULONG)rgbOra[i] * luce) >> 8; t[i + 1] = v << 24 | v << 16 | v << 8 | v; } t[769] = 0; LoadRGB32(&schermo->ViewPort, t);
}
void sLuce(WORD luce) { sColori(NULL, luce); }
static void segna(UBYTE (*m)[TX_MAX], WORD x0, WORD y0, WORD x1, WORD y1) { WORD i, j; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > SW) x1 = SW; if (y1 > SH) y1 = SH; if (x0 >= x1 || y0 >= y1) return; x0 /= TW; y0 /= TH; x1 = (x1 - 1) / TW; y1 = (y1 - 1) / TH; for (j = y0; j <= y1; j++) for (i = x0; i <= x1; i++) m[j][i] = 1; }
void sTocca(WORD x0, WORD y0, WORD x1, WORD y1) { segna(toccati, x0, y0, x1, y1); }
void sCopre(WORD x0, WORD y0, WORD x1, WORD y1) { segna(coperti, x0, y0, x1, y1); segna(toccati, x0, y0, x1, y1); }
void sRimetti(BOOL tutto)                   /* torna lo sfondo dov'erano le figure */
{
  WORD i, j, y; for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) if (tutto || coperti[j][i]) {
    LONG p = (LONG)j * TH * SW + i * TW; coperti[j][i] = 0; toccati[j][i] = 1;
    for (y = 0; y < TH && j * TH + y < SCH; y++, p += SW) { ULONG *a = (ULONG *)(tela + p), *b = (ULONG *)(fondo + p); a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; a[3] = b[3]; a[4] = b[4]; a[5] = b[5]; a[6] = b[6]; a[7] = b[7]; } }
}
static BOOL cambiato(LONG p)                /* confronta con cio' che si vede gia', e lo aggiorna */
{
  WORD y; for (y = 0; y < TH; y++, p += SW) { ULONG *a = (ULONG *)(tela + p), *b = (ULONG *)(vista + p); if (a[0] != b[0] || a[1] != b[1] || a[2] != b[2] || a[3] != b[3] || a[4] != b[4] || a[5] != b[5] || a[6] != b[6] || a[7] != b[7]) { for (; y < TH; y++, p += SW) CopyMemQuick(tela + p, vista + p, TW); return TRUE; } } return FALSE;
}
static void porta(WORD x, WORD y, WORD w, WORD h)
{
  const UBYTE *p = vista + (LONG)y * SW + x;
  if (pianiVeri) { UBYTE *d = chip + (LONG)y * SW + (x >> 3); WaitBlit(); if (K == 1) c2p40(p, d, w >> 5, h, SW - w); else c2p80(p, d, w >> 5, h, SW - w); BltBitMapRastPort(&piani, x, y, finestra->RPort, origineX + x, origineY + y, w, h, 0xc0); }
  else WriteChunkyPixels(finestra->RPort, origineX + x, origineY + y, origineX + x + w - 1, origineY + y + h - 1, (UBYTE *)p, SW);
}
void sMostra(void)
{
  WORD i, j, k, n; static UBYTE c[TY_MAX][TX_MAX];
  for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { c[j][i] = toccati[j][i] && cambiato((LONG)j * TH * SW + i * TW); toccati[j][i] = 0; }
  for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) if (c[j][i]) {      /* riquadri vicini insieme: prima in larghezza, poi in altezza */
    for (k = i + 1; k < NX && c[j][k]; k++) ; for (n = j + 1; n < NY; n++) { WORD q; for (q = i; q < k && c[n][q]; q++) ; if (q < k) break; }
    { WORD a, b; for (a = j; a < n; a++) for (b = i; b < k; b++) c[a][b] = 0; } porta(i * TW, j * TH, (k - i) * TW, (n - j) * TH); }
}
ULONG sScegli(ULONG adesso)                 /* finestra di sistema per scegliere lo schermo */
{
  struct Library *AslBase0 = OpenLibrary("asl.library", 38); struct ScreenModeRequester *r; ULONG id = 0; if (!AslBase0) return 0; AslBase = AslBase0;
  if ((r = AllocAslRequestTags(ASL_ScreenModeRequest, ASLSM_InitialDisplayID, adesso, ASLSM_MinWidth, SW, ASLSM_MinHeight, SH, ASLSM_MinDepth, 8, ASLSM_MaxDepth, 8, ASLSM_InitialDisplayDepth, 8, TAG_DONE))) { if (AslRequest(r, NULL)) id = r->sm_DisplayID; FreeAslRequest(r); } CloseLibrary(AslBase0); return id;
}
