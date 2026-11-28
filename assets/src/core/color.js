/**@typedef {number & {}} byte */
/**@typedef {number & {}} color */

import { clamp } from "./number.js";

class Int32Colours {
  constructor() {
    Object.freeze(this);
  }
  /** Turns almost anything into a colour.
   *  @type {(something: boolean | string | number | [number,number,number]| [number,number,number,number] | {r:number, g:number, b:number, a?:number} | (() => *) | bigint | symbol) => color}
   *  ****
   * **Types**:
   *  - `string`: Tries to parse as a hex number of the form `#rrggbbaa`, `#rrggbb`, `0xrrggbbaa`, `0xrrggbb` or a string form of the decimal number.
   *  - `number`: Just uses the number directly (as an int32).
   *  - `bigint`: Converts to a number, then uses it.
   *  - `boolean`: White if true, black if false.
   *  - `symbol` or `undefined`: Red.
   *  - `object`: If an array, maps the array based on length: `[rgb]`, `[rgb, a]`, `[r, g, b]`, `[r, g, b, a]`. If not, uses the `{r?, g?, b?, a?}` properties.
   *  - `function`: Calls the input, and converts the result.
   */
  convert(something) {
    while (typeof something === "function") something = something();
    switch (typeof something) {
      case "string":
        let str;
        if (something.startsWith("0x")) str = something.substring(2);
        else if (something.startsWith("#")) str = something.substring(1);
        else return parseInt(something) | 0;
        switch (str.length) {
          case 3:
            str += "f";
          case 4:
            str = str[0] + str[0] + str[1] + str[1] + str[2] + str[2] + str[3] + str[3];
            break;
          case 6:
            str += "ff";
          case 8:
            break;
          default:
            return -1;
        }
        return parseInt(str, 16) | 0;
      case "number":
        return something | 0;
      case "bigint":
        return Number(something) | 0;
      case "boolean":
        return something ? 0xffffffff : 0x000000ff;
      case "symbol":
        return col.red;
      case "undefined":
        return col.red;
      case "object":
        if (something instanceof Array) {
          switch (something.length) {
            case 1:
              const lvl = something[0] & 0xff;
              return (lvl << 24) | (lvl << 16) | (lvl << 8) | 0xff;
            case 2:
              const lvl2 = something[0] & 0xff;
              return (lvl2 << 24) | (lvl2 << 16) | (lvl2 << 8) | (something[1] & 0xff);
            case 3:
              return ((something[0] & 0xff) << 24) | ((something[1] & 0xff) << 16) | ((something[2] & 0xff) << 8) | 0xff;
            case 4:
              return ((something[0] & 0xff) << 24) | ((something[1] & 0xff) << 16) | ((something[2] & 0xff) << 8) | (something[3] & 0xff);
            default:
              return -1;
          }
        }
        return ((something.r & 0xff) << 24) | ((something.g & 0xff) << 16) | ((something.b & 0xff) << 8) | (something.a & 0xff);
    }
  }
  /** Color `0x00000000`. @readonly @type {color}*/
  get transparent() {
    return 0x00000000 | 0;
  }
  /** Color `0xff0000ff`. @readonly @type {color}*/
  get red() {
    return 0xff0000ff | 0;
  }
  /** Color `0xffff00ff`. @readonly @type {color}*/
  get yellow() {
    return 0xffff00ff | 0;
  }
  /** Color `0x00ff00ff`. @readonly @type {color} */
  get green() {
    return 0x00ff00ff | 0;
  }
  /** Color `0x00ffffff`. @readonly @type {color}*/
  get cyan() {
    return 0x00ffffff | 0;
  }
  /** Color `0x0000ffff`. @readonly @type {color}*/
  get blue() {
    return 0x0000ffff | 0;
  }
  /** Color `0xff00ffff`. @readonly @type {color}*/
  get magenta() {
    return 0xff00ffff | 0;
  }
  /** Color `0xffffffff`. @readonly @type {color}*/
  get white() {
    return 0xffffffff | 0;
  }
  /** Color `0x000000ff`. @readonly @type {color}*/
  get black() {
    return 0x000000ff | 0;
  }
  /**Color `0xe6aa00ff`, or `rgb(230, 170, 0)`. @readonly @type {color}*/
  get accent() {
    return 0xe6aa00ff | 0;
  }
  /**@param {byte} r @param {byte} g @param {byte} b @param {byte} a @returns {color} */
  from(r = 0, g = 0, b = 0, a = 255) {
    return ((r & 0xff) << 24) | ((g & 0xff) << 16) | ((b & 0xff) << 8) | (a & 0xff);
  }
  /**@param {color} col @returns {byte} */
  r(col) {
    return (col >> 24) & 0xff;
  }
  /**@param {color} col @returns {byte} */
  g(col) {
    return (col >> 16) & 0xff;
  }
  /**@param {color} col @returns {byte} */
  b(col) {
    return (col >> 8) & 0xff;
  }
  /**@param {color} col @returns {byte} */
  a(col) {
    return col & 0xff;
  }
  /**@param {color} col @returns {color} */
  hide(col) {
    return col & 0xffffff00;
  }
  /**@param {color} col @param {byte} a  @returns {color} */
  withA(col, a) {
    a = Math.min(a, 255);
    return (col & 0xffffff00) | a;
  }
  /**@param {color} col @param {byte} a  @returns {color} */
  addA(col, a) {
    a = a | 0;
    col = col | 0;
    a = Math.min((col & 0xff) + a, 255);
    return (col & 0xffffff00) | a;
  }
  /**@param {color} col @param {byte} f  @returns {color} */
  lighten(col, f) {
    f = f >>> 0;
    col = col | 0;
    const r = Math.min(((col >> 24) & 0xff) + f, 255) | 0,
      g = Math.min(((col >> 16) & 0xff) + f, 255) | 0,
      b = Math.min(((col >> 8) & 0xff) + f, 255) | 0;
    return (r << 24) | (g << 16) | (b << 8) | (col & 0xff);
  }
  /**@param {color} col @param {byte} f  @returns {color} */
  darken(col, f) {
    f = f >>> 0;
    col = col | 0;
    const r = Math.max(((col >> 24) & 0xff) - f, 0) | 0,
      g = Math.max(((col >> 16) & 0xff) - f, 0) | 0,
      b = Math.max(((col >> 8) & 0xff) - f, 0) | 0;
    return (r << 24) | (g << 16) | (b << 8) | (col & 0xff);
  }
  /**@param {color} col @param {number} f  @returns {color} */
  mult(col, f) {
    col = col | 0;
    const r = clamp(((col >> 24) & 0xff) * f, 0, 255) | 0,
      g = clamp(((col >> 16) & 0xff) * f, 0, 255) | 0,
      b = clamp(((col >> 8) & 0xff) * f, 0, 255) | 0;
    return (r << 24) | (g << 16) | (b << 8) | (col & 0xff);
  }
  /**Mixes two colors together. Uses alpha to control color levels. @param {color} col1 @param {color} col2  @returns {color} */
  blend(col1, col2) {
    col1 = col1 | 0;
    col2 = col2 | 0;
    const r1 = (col1 >> 24) & 0xff,
      g1 = (col1 >> 16) & 0xff,
      b1 = (col1 >> 8) & 0xff,
      a1 = col1 & 0xff;
    const r2 = (col2 >> 24) & 0xff,
      g2 = (col2 >> 16) & 0xff,
      b2 = (col2 >> 8) & 0xff,
      a2 = col2 & 0xff;
    const ar = clamp(a1 + a2, 0, 255) & 0xff;
    const mf = a1 / ar;
    const rr = r1 * mf + r2 * (1 - mf),
      gr = g1 * mf + g2 * (1 - mf),
      br = b1 * mf + b2 * (1 - mf);
    return (rr << 24) | (gr << 16) | (br << 8) | (ar & 0xff);
  }
  /** @param {byte} level @param {byte} [alpha=255]  @returns {color} */
  mono(level, alpha = 255) {
    level = level & 0xff;
    return (level << 24) | (level << 16) | (level << 8) | (alpha & 0xff);
  }
  /**@param {color} col @returns {[byte,byte,byte,byte]} */
  array(col) {
    col = col | 0;
    return [(col >> 24) & 0xff, (col >> 16) & 0xff, (col >> 8) & 0xff, col & 0xff];
  }
  /**
   * Colour Interpolation function. Finds a colour along a virtual gradient, with an arbitrary number of evenly-spaced stops.\
   * *god this took forever i hate everything*\
   * **version 3 YEAAAAAAAAAAA**
   * @param {color[]} cols Array of colours. Gradient goes from start to end of array.
   * @param {float} factor Number 0-1. How far along the gradient the point is, from the start.
   * @returns {color} An integer representation of the colour at the specified point along the gradient. The final colour in the array, if `factor` is too large.
   */
  interp(cols, factor) {
    const l = cols.length;
    if (l < 2) return cols[0] ?? 0;
    // maximum index
    const n = (l - 1) | 0;
    // Find previous color
    const from = Math.floor(factor * n),
      c1 = cols[from],
      to = Math.ceil(factor * n),
      c2 = cols[to];
    const fact = factor * n - (to - 1),
      i_f = 1 - fact;

    return (
      (((((c1 >> 24) & 0xff) * i_f + ((c2 >> 24) & 0xff) * fact) & 0xff) << 24)
      | (((((c1 >> 16) & 0xff) * i_f + ((c2 >> 16) & 0xff) * fact) & 0xff) << 16)
      | (((((c1 >> 8) & 0xff) * i_f + ((c2 >> 8) & 0xff) * fact) & 0xff) << 8)
      | (((c1 & 0xff) * i_f + (c2 & 0xff) * fact) & 0xff)
    );
    // for (let choice = 1; choice < l; choice++) {
    //   if (factor < choice / n) {
    //     //Set some temporary variables
    //     const c1 = cols[choice - 1],
    //       c2 = cols[choice],
    //       fact = factor * n - (choice - 1);
    //     const i_f = 1 - fact;
    //     //Interpolate between the 2 chosen colours
    //     // uhhhhhh what the actual fuck is this
    //     // what did i just write

    //   }
    // }
    // return cols.at(-1) | 0;
  }
  /**
   * Colour Interpolation function, but between 2 colours only.
   * @param {color} c1 First colour.
   * @param {color} c2 Second colour.
   * @param {float} factor Number 0-1. How much colour 2 contributes to the result.
   * @returns {color} An integer representation of the colour at the specified point along the gradient. The final colour in the array, if `factor` is too large.
   */
  in2rp(c1, c2, factor) {
    const fact = factor;
    const i_f = 1 - fact;
    return (
      (((((c1 >> 24) & 0xff) * i_f + ((c2 >> 24) & 0xff) * fact) & 0xff) << 24)
      | (((((c1 >> 16) & 0xff) * i_f + ((c2 >> 16) & 0xff) * fact) & 0xff) << 16)
      | (((((c1 >> 8) & 0xff) * i_f + ((c2 >> 8) & 0xff) * fact) & 0xff) << 8)
      | (((c1 & 0xff) * i_f + (c2 & 0xff) * fact) & 0xff)
    );
  }
  /**@param {string} str */
  fromstr(str) {
    str = str.trim();
    if (str.startsWith("0x")) str = str.substring(2);
    else if (str.startsWith("#")) str = str.substring(1);
    else return parseInt(str) | 0;
    switch (str.length) {
      case 3:
        str += "f";
      case 4:
        str = str[0] + str[0] + str[1] + str[1] + str[2] + str[2] + str[3] + str[3];
        break;
      case 6:
        str += "ff";
      case 8:
        break;
      default:
        return -1;
    }
    return parseInt(str, 16) | 0;
  }
  /**@param {color} col */
  hex(col) {
    return (col >>> 0).toString(16).padStart(8, "0");
  }
  /** Parses a 3, 4, 6 or 8 character hex color:
   *  - rgb
   *  - rgba
   *  - rrggbb
   *  - rrggbbaa
   * @param {string} str @returns {color} */
  fromhex(str) {
    switch (str.length) {
      case 3:
        str += "f";
      case 4:
        str = str[0] + str[0] + str[1] + str[1] + str[2] + str[2] + str[3] + str[3];
        break;
      case 6:
        str += "ff";
      case 8:
        break;
      default:
        return -1;
    }
    return parseInt(str, 16) | 0;
  }
  /** Parses a literal hex number, with no changes. @param {string} str @returns {color} */
  fromlhex(str) {
    return parseInt(str, 16) | 0;
  }
  /**@param {color} col */
  fill(col) {
    // if(typeof col !== "number") throw new TypeError(`${col} is not a color!`)
    // ctx.fillStyle = `#${(col >>> 0).toString(16).padEnd(8,"0")}`;
    col = col | 0;
    fill((col >> 24) & 0xff, (col >> 16) & 0xff, (col >> 8) & 0xff, (col & 0xff) | 1);
  }
  /**@param {color} col */
  tint(col) {
    // ctx.fillStyle = `#${(col >>> 0).toString(16).padEnd(8,"0")}`;
    col = col | 0;
    tint((col >> 24) & 0xff, (col >> 16) & 0xff, (col >> 8) & 0xff, (col & 0xff) | 1);
  }
  /**@param {color} col */
  fillOn(g, col) {
    col = col | 0;
    g.fill((col >> 24) & 0xff, (col >> 16) & 0xff, (col >> 8) & 0xff, (col & 0xff) | 1);
  }
  /**@param {color} col */
  stroke(col) {
    // if(typeof col !== "number") throw new TypeError(`${col} is not a color!`)
    col = col | 0;
    stroke((col >> 24) & 0xff, (col >> 16) & 0xff, (col >> 8) & 0xff, (col & 0xff) | 1);
  }
  /**@param {color} col */
  strokeOn(g, col) {
    col = col | 0;
    g.stroke((col >> 24) & 0xff, (col >> 16) & 0xff, (col >> 8) & 0xff, (col & 0xff) | 1);
  }
  /** Recursively converts every colour-looking property of an object to an actual colour. Less complete than `col.convert` - does not handle 2-element arrays. */
  autonorm = function (obj) {
    for (const [k, v] of Object.entries(obj)) {
      if (v instanceof Array && (v.length === 3 || v.length === 4) && v.every(i => typeof i === "number")) obj[k] = this.from(v[0], v[1], v[2], v[3]);
      else if (typeof v === "string" && (v.length === 7 || v.length === 9) && v[0] === "#") obj[k] = this.fromHex(v.substring(1).padEnd(8, "f"));
      else if (typeof v === "object" && !(v instanceof Array)) obj[k] = this.autonorm(v);
    }
  }.bind(this);
}

/** Slightly optimised colours. */
export const col = new Int32Colours();

globalThis.c = col;
