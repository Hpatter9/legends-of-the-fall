// PHONE-PACE (docs/notes/phone-pace.md): a fighter's picture drawn in one flat colour (the rim round a merged hero, a merge target's gold, a blow's
// light) or in its rank's richer tones, without a filter. A filter has the graphics card leave the screen, draw the fighter apart, and take the whole
// screen up again, for each fighter and each frame: some sixteen changes of target a frame with four merged heroes, dear on a phone, whose card
// copies the whole sharp picture out and in each time. Here the colour is worked out as the picture is drawn, in batches as any other.

import { BatchableSprite, DefaultBatcher, ExtensionType, Shader, SpritePipe, colorBitGl, compileHighShaderGlProgram, extensions, generateTextureBatchBitGl, getBatchSamplersUniformGroup, roundPixelsBitGl, type DefaultBatchableQuadElement, type Renderer, type Sprite } from 'pixi.js';

/** How a sprite's colours are drawn: as they are, all in its own `tint`, or as a hero's of the second rank or of the third and up. */
export const LOOK = { plain: 0, flat: 1, second: 2, third: 3 } as const;
export type Look = (typeof LOOK)[keyof typeof LOOK];

const looks = new WeakMap<object, Look>();
/** The look a sprite wears, if any. */
export const lookOf = (s: Sprite): Look | undefined => looks.get(s);

/** Have a sprite drawn in a look. The first time must be before it is first drawn; after that it may change at any time. */
export function wear(s: Sprite, look: Look): void {
  const was = looks.get(s);
  if (was === look) return;
  looks.set(s, look);
  if (was === undefined) (s as { renderPipeId: string }).renderPipeId = 'look';
  (s as unknown as { onViewUpdate(): void }).onViewUpdate();
}

/** The two ranks' tones: richer colours, and from the third a warm gold in the highlights (red and green lifted together and blue trimmed, so
 *  grey armour does not turn pink). Each row is red, green, blue and what is added. */
const tones = (saturate: number, by: readonly number[], add: readonly number[]): string => {
  const own = (saturate * 2) / 3 + 1;
  const rest = (own - 1) * -0.5;
  const f = (n: number) => n.toFixed(6);
  return `vec3(${[0, 1, 2].map((r) => `dot(c, vec3(${[0, 1, 2].map((k) => f((k === r ? own : rest) * by[r])).join(', ')})) + ${f(add[r])}`).join(', ')})`;
};

/** The game's own batch shader with a look a corner, carried beside its whole-pixel mark (`packQuadAttributes`). */
class LookShader extends Shader {
  constructor(readonly maxTextures: number) {
    const bit = generateTextureBatchBitGl(maxTextures);
    super({
      glProgram: compileHighShaderGlProgram({
        name: 'look',
        bits: [
          colorBitGl,
          {
            name: 'look-bit',
            vertex: {
              header: `${bit.vertex!.header}\n out float vLook;`,
              main: `${bit.vertex!.main}\n vLook = floor(aTextureIdAndRound.x / 2.0);`,
              end: 'if (mod(aTextureIdAndRound.x, 2.0) > 0.5) gl_Position.xy = roundPixels(gl_Position.xy, uResolution);',
            },
            fragment: {
              header: `${bit.fragment!.header}\n in float vLook;`,
              main: bit.fragment!.main,
              end: `
                if (vLook > 0.5 && vLook < 1.5) finalColor = vec4(vColor.rgb * outColor.a, vColor.a * outColor.a);
                else if (vLook > 1.5 && finalColor.a > 0.0) {
                  vec3 c = finalColor.rgb / finalColor.a;
                  finalColor.rgb = (vLook < 2.5 ? ${tones(0.4, [1, 1, 1], [0, 0, 0])} : ${tones(0.2, [1.07, 1.07, 0.84], [0.03, 0.025, 0])}) * finalColor.a;
                }`,
            },
          },
          roundPixelsBitGl,
        ],
      }),
      resources: { batchSamplers: getBatchSamplersUniformGroup(maxTextures) },
    });
  }
}

let shader: LookShader | null = null;
const shaderFor = (n: number): LookShader => (shader?.maxTextures === n ? shader : (shader = new LookShader(n)));

class LookBatcher extends DefaultBatcher {
  static override extension = { type: [ExtensionType.Batcher], name: 'look' } as unknown as typeof DefaultBatcher.extension;
  constructor(options: ConstructorParameters<typeof DefaultBatcher>[0]) {
    super(options);
    this.name = 'look' as typeof this.name;
    this.shader = shaderFor(options.maxTextures!);
  }
  override packQuadAttributes(el: DefaultBatchableQuadElement, f: Float32Array, u: Uint32Array, at: number, texture: number): void {
    const round = el.roundPixels;
    el.roundPixels = (round | ((looks.get((el as unknown as BatchableSprite).renderable) ?? 0) << 1)) as typeof round;
    super.packQuadAttributes(el, f, u, at, texture);
    el.roundPixels = round;
  }
  override _updateMaxTextures(n: number): void {
    this.shader = shaderFor(n);
  }
}

/** Sprites that wear a look: Pixi's own sprite pipe, but batched by the above. */
class LookPipe extends SpritePipe {
  static override extension = { type: [ExtensionType.WebGLPipes], name: 'look' } as unknown as typeof SpritePipe.extension;
  constructor(renderer: Renderer) {
    super(renderer);
    const own = this as unknown as { _initGPUSprite(s: Sprite): BatchableSprite };
    const make = own._initGPUSprite.bind(this);
    own._initGPUSprite = (s) => Object.assign(make(s), { batcherName: 'look' });
  }
}
extensions.add(LookBatcher, LookPipe);
