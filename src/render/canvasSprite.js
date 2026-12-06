// ---- 캔버스 스프라이트 ----
// 콤보 글자 · 가챠 패널 · 소환 알림 줄 · 토스트 · 거점 · 배경처럼 개수가 적고 모양이 복잡한 것은
// 원래 Canvas 2D 코드 그대로 작은 캔버스에 그려 텍스처로 올린다. 내용(key)이 바뀔 때만 다시 그린다.
import { Sprite, Texture, CanvasSource } from 'pixi.js';

export class CanvasSprite {
  // w,h: 월드 단위 크기, ax,ay: 기준점(0~1)
  constructor(w, h, ax = .5, ay = .5) {
    this.w = w; this.h = h; this.res = 1; this.key = null;
    this.sprite = new Sprite(Texture.EMPTY);
    this.sprite.anchor.set(ax, ay);
    this.canvas = null; this.source = null;
  }
  setRes(res) {
    if (Math.abs(res - this.res) < 1e-3 && this.canvas) return;
    this.res = res; this.key = null;
    const old = this.source;
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.max(1, Math.ceil(this.w * res)); this.canvas.height = Math.max(1, Math.ceil(this.h * res));
    this.ctx = this.canvas.getContext('2d');
    this.source = new CanvasSource({ resource: this.canvas, resolution: res });
    this.sprite.texture = new Texture({ source: this.source });
    if (old) old.destroy();
  }
  // paint(ctx): 월드 단위 좌표, 원점은 캔버스 왼쪽 위
  redraw(key, paint) {
    if (key !== null && key === this.key) return;
    if (!this.canvas) this.setRes(this.res);
    this.key = key;
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.res, 0, 0, this.res, 0, 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    paint(c);
    this.source.update();
  }
}
