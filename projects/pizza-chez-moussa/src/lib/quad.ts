/** Mini-moteur WebGL : un fragment shader plein cadre. Remplace une librairie 3D de 600 Ko. */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

export class Quad {
  readonly gl: WebGLRenderingContext
  private prog: WebGLProgram
  private buf: WebGLBuffer | null
  private loc = new Map<string, WebGLUniformLocation | null>()
  private tex: (WebGLTexture | null)[] = []

  static create(canvas: HTMLCanvasElement, frag: string): Quad | null {
    try {
      return new Quad(canvas, frag)
    } catch {
      return null
    }
  }

  private constructor(readonly canvas: HTMLCanvasElement, frag: string) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' })
    if (!gl || gl.isContextLost()) throw new Error('webgl')
    this.gl = gl
    const highp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision
    const mk = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
      return s
    }
    this.prog = gl.createProgram()!
    gl.attachShader(this.prog, mk(gl.VERTEX_SHADER, VERT))
    gl.attachShader(this.prog, mk(gl.FRAGMENT_SHADER, `precision ${highp ? 'highp' : 'mediump'} float;\n${frag}`))
    gl.linkProgram(this.prog)
    if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) throw new Error('link')
    gl.useProgram(this.prog)
    this.buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(this.prog, 'p')
    gl.enableVertexAttribArray(a)
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  }

  set(name: string, ...v: number[]) {
    const { gl } = this
    if (!this.loc.has(name)) this.loc.set(name, gl.getUniformLocation(this.prog, name))
    const l = this.loc.get(name)!
    if (v.length === 1) gl.uniform1f(l, v[0]!)
    else if (v.length === 2) gl.uniform2f(l, v[0]!, v[1]!)
    else gl.uniform4f(l, v[0]!, v[1]!, v[2]!, v[3]!)
  }

  texture(unit: number, name: string, src: TexImageSource) {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0 + unit)
    if (!this.tex[unit]) {
      this.tex[unit] = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, this.tex[unit]!)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.uniform1i(gl.getUniformLocation(this.prog, name), unit)
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex[unit]!)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src)
  }

  resize(dprMax = 1.75) {
    const dpr = Math.min(window.devicePixelRatio || 1, dprMax)
    const w = Math.round(this.canvas.clientWidth * dpr)
    const h = Math.round(this.canvas.clientHeight * dpr)
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
      this.gl.viewport(0, 0, w, h)
    }
    return { w, h, dpr }
  }

  draw() {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3)
  }

  destroy() {
    this.tex.forEach((t) => this.gl.deleteTexture(t))
    this.gl.deleteBuffer(this.buf)
    this.gl.deleteProgram(this.prog)
  }
}
