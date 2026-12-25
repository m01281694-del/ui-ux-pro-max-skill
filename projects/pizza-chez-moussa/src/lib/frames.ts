/**
 * Séquence d'images du hero. Les fichiers compressés restent en mémoire ; seules les images
 * proches de la position courante sont décodées, pour garder une empreinte mémoire raisonnable.
 */
export class FrameSequence {
  private blobs: (Blob | undefined)[]
  private bitmaps = new Map<number, ImageBitmap>()
  private pending = new Set<number>()
  private dead = false
  private abort = new AbortController()

  constructor(
    readonly count: number,
    private url: (i: number) => string,
    private onFirst: () => void,
    private keep = 5,
    /** 1 = toutes les images ; 4 = une sur quatre (réseau lent ou économie de données). */
    private step = 1,
  ) {
    this.blobs = new Array(count)
    void this.load()
  }

  private async load() {
    // Du plus grossier au plus fin : l'animation est jouable très tôt.
    const order = [0]
    for (const step of [8, 4, 2, 1].filter((s) => s >= this.step)) for (let i = 0; i < this.count; i += step) if (!order.includes(i)) order.push(i)
    let next = 0
    // L'affiche, le texte et le code passent d'abord ; le reste de la séquence suit.
    const settled = document.readyState === 'complete' ? Promise.resolve() : new Promise((r) => window.addEventListener('load', r, { once: true }))
    const worker = async () => {
      while (next < order.length && !this.dead) {
        const i = order[next++]!
        try {
          if (i > 0) await settled
          const r = await fetch(this.url(i), { signal: this.abort.signal, priority: i ? 'low' : 'high' })
          if (!r.ok) continue
          this.blobs[i] = await r.blob()
          if (i === 0) {
            await this.decode(0)
            if (!this.dead) this.onFirst()
          }
        } catch {
          /* image manquante : la plus proche la remplace */
        }
      }
    }
    await Promise.all(Array.from({ length: 6 }, worker))
  }

  private async decode(i: number) {
    const b = this.blobs[i]
    if (!b || this.bitmaps.has(i) || this.pending.has(i)) return
    this.pending.add(i)
    try {
      const bmp = await createImageBitmap(b)
      if (this.dead) bmp.close()
      else this.bitmaps.set(i, bmp)
    } catch {
      this.blobs[i] = undefined
    } finally {
      this.pending.delete(i)
    }
  }

  /** Part de la séquence déjà téléchargée. */
  get ready() {
    return this.blobs.reduce((n, b) => n + (b ? 1 : 0), 0) / this.count
  }

  /** Prépare le voisinage de i et renvoie l'image décodée la plus proche. */
  nearest(i: number): { index: number; bitmap: ImageBitmap } | null {
    for (let d = 0; d <= this.keep; d++) {
      if (i + d < this.count) void this.decode(i + d)
      if (d < 3 && i - d >= 0) void this.decode(i - d)
    }
    let best = -1
    for (const k of this.bitmaps.keys()) if (best < 0 || Math.abs(k - i) < Math.abs(best - i)) best = k
    for (const [k, b] of this.bitmaps)
      if (Math.abs(k - i) > this.keep + 3 && k !== best) {
        b.close()
        this.bitmaps.delete(k)
      }
    return best < 0 ? null : { index: best, bitmap: this.bitmaps.get(best)! }
  }

  destroy() {
    this.dead = true
    this.abort.abort()
    this.bitmaps.forEach((b) => b.close())
    this.bitmaps.clear()
  }
}
