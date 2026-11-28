import { index } from "./2D-array.js";
import { Randomiser } from "./randomiser.js";

//Goes up to a decillion (1 000 000 000 000 000 000 000 000 000 000). No-one will ever need that much stuff, so it should be enough.
const sizes = ["", "k", "m", "b", "t", "q", "Q", "s", "S", "o", "n", "d"];

/**Shortens a number with human-friendly notation.
 * Does not round, but truncates instead, e.g. 12850 -> 1.28k
 * @param {number} [digits=3] Number of digits to round to. Only has an effect if <= 10.
 * @param {number} [threshold=3] Number of digits before compression happens
 */
function shortenedNumber(num = 0, digits = 2, threshold = 3, integral = true) {
  if (num < 0) return "-" + shortenedNumber(-num, digits);
  if (num === 0) return "0";
  let l10 = Math.log10(num);
  if (l10 < threshold) return `${integral ? truncNum(num) : truncNum(num, digits)}`;

  let poT = Math.floor(l10);
  let shownNum = 10 ** (l10 - poT);

  //Get size part
  let sizeIndex = Math.max(Math.floor(poT / 3), 0);
  let shownNumSize = poT % 3;

  // console.log(l10, "->",poT,"\n",shownNum,sizeIndex,shownNum * 10 ** shownNumSize)
  //Assemble
  let suffix = sizes[sizeIndex];
  return suffix ? `${truncNum(roundNum(shownNum * 10 ** shownNumSize, 11), digits)}${suffix}` : "∞";
}
export function time(frames) {
  const totalsecs = roundNum(+frames / 60 || 0, 2);
  const secs = totalsecs % 60,
    rm = Math.floor(totalsecs / 60),
    mins = rm % 60,
    hours = Math.floor(rm / 60);
  return `${hours ? ` ${hours}h` : ""}${mins ? ` ${mins}m` : ""}${secs ? ` ${secs}s` : ""}`.trim();
}
globalThis.shortenedNumber = shortenedNumber;
function clamp(x, min, max) {
  return Math.max(min, Math.min(max, x));
}
/**Rounds a number to a specified number of decimal places. */
function roundNum(number, dp = 0) {
  return Math.round(number * 10 ** dp) / 10 ** dp;
} /**Truncates a number to a specified number of decimal places. */
function truncNum(number, dp = 0) {
  return Math.floor(number * 10 ** dp) / 10 ** dp;
}
/**Returns a random number between `a` and `b`. If `b` is missing, `-a` will be substituted.*/
// function rnd.float(a, b) {
//   if (b == undefined) return rnd.float(a, -a);
//   if (a === b) return a;
//   return a + Math.random() * (b - a);
// }
/**Returns a random element of an array.
 * @template T
 * @param {T[]} array
 */
function oneOf(array) {
  return array[Math.floor(rnd.float(0, array.length))];
}
/**Returns a random index of an array.
 * @param {*[]} array
 */
function someIndexOf(array) {
  return Math.floor(rnd.float(0, array.length));
}
/**Creates a sort function based on an object property. Use `"-(property)"`, such as `"-health"`, to sort in reverse. Works on string and number values.*/
function propertySort(property) {
  let sortOrder = 1;
  if (property[0] === "-") {
    sortOrder = -1;
    property = property.substring(1);
  }
  return (a, b) =>
    (!a || a[property] < b[property] ? -1
    : !b || a[property] > b[property] ? 1
    : 0) * sortOrder;
}

/**
 * Colour Interpolation function. Finds a colour along a virtual gradient, with arbitrary stops.\
 * *god this took forever i hate everything*
 * @param {int[][]} cols Array of colours. Must all be the same length, or NaNs pop up. Gradient goes from start to end of array.
 * @param {float} factor Number 0-1. How far along the gradient the point is, from the start.
 * @param {boolean} [forceint=false] If true, will round the outputs to force them to be integer. Probably required for most uses.
 * @returns {int[]} An array representing the colour at the specified point along the gradient. The final colour in the array, if `factor` is too large.
 */
function colinterp(cols, factor, forceint = false) {
  let l = cols.length;
  let n = l - 1;
  if (l < 2) return cols[0];
  //Look at each gap between numbers
  for (let choice = 1; choice < l; choice++) {
    if (factor < choice / n) {
      //Set some temporary variables
      let c1 = cols[choice - 1],
        c2 = cols[choice],
        fact = (factor - (choice - 1) / n) * n;
      //Interpolate between the 2 chosen colours
      let o = Math.max(c1.length, c2.length); //Allows colour arrays of any length
      let out = [];
      for (let i = 0; i < o; i++) out.push((c1[i] ?? 255) * (1 - fact) + (c2[i] ?? 255) * fact);
      return forceint ? out.map(x => Math.round(x)) : out;
    }
  }
  return cols.at(-1);
}

/**
 * A class representing a 2D vector structure.
 */
class Vector {
  /**@readonly */
  static get ZERO() {
    return new this(0, 0);
  }
  x = 0;
  y = 0;
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  /** True if this vector is not the zero vector. */
  get nonzero() {
    return this.x !== 0 || this.y !== 0;
  }
  /** The length of the hypotenuse of the triangle formed by this vector's X- and Y-values as lengths. */
  get magnitude() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  /** The square of the length of the hypotenuse of the triangle formed by this vector's X- and Y-values as lengths. */
  get magSqr() {
    return this.x * this.x + this.y * this.y;
  }
  /**
   * Adds 2 vectors.
   * @param {Vector} vct Vector to add.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The result of the addition. Either this vector, or the new one.
   */
  add(vct, mutate = false) {
    return this.addXY(vct.x, vct.y, mutate);
  }
  /**
   * Adds an x- and y-value to a vector.
   * @param {float} x X-value to add.
   * @param {float} y Y-value to add.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The result of the addition. Either this vector, or the new one.
   */
  addXY(x, y, mutate = false) {
    if (mutate) {
      this.x += x;
      this.y += y;
      return this;
    }
    return new Vector(this.x + x, this.y + y);
  }
  /**
   * Subtracts another vector from this one.
   * @param {Vector} vct Vector to subtract.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The result of the subtraction. Either this vector, or the new one.
   */
  sub(vct, mutate = false) {
    return this.subXY(vct.x, vct.y, mutate);
  }
  /**
   * Subtracts an x- and y-value from this vector.
   * @param {float} x X-value to subtract.
   * @param {float} y Y-value to subtract.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The result of the subtraction. Either this vector, or the new one.
   */
  subXY(x, y, mutate = false) {
    return this.addXY(-x, -y, mutate);
  }
  /**
   * Scales this vector by an amount.
   * @param {float} amt Amount to scale by. For example, 2 would make the vector twice as long.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The result of the scaling. Either this vector, or the new one.
   */
  scale(amt, mutate = false) {
    return this.scaleAsymmetrical(amt, amt, mutate);
  }
  /**
   * Scales this vector by an amount, using different amounts for the x- and y-direction.
   * @param {float} amtX Amount to scale the X-coordinate by. For example, 2 would make the vector twice as wide.
   * @param {float} amtY Amount to scale the Y-coordinate by. For example, 3 would make the vector three times as tall.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The result of the scaling. Either this vector, or the new one.
   */
  scaleAsymmetrical(amtX, amtY, mutate = false) {
    if (mutate) {
      this.x *= amtX;
      this.y *= amtY;
      return this;
    }
    return new Vector(this.x * amtX, this.y * amtY);
  }
  /** The angle in degrees this vector makes with the positive x-axis. */
  get angle() {
    return (this.angleRad * 180) / Math.PI;
  }
  /** The angle in radians this vector makes with the positive x-axis. */
  get angleRad() {
    return Math.atan2(this.y, this.x);
  }
  /**
   * Returns the unit vector of this vector, i.e. this vector scaled by 1/magnitude. \
   * For the zero vector, returns the _direction vector_ with angle 0 and magnitude 1, i.e. positional (1,0).
   * @param {boolean} [mutate=false]  Whether or not to change this vector's values.
   * @returns The result of the scaling. Either this vector, or the new one.
   */
  normalise(mutate = false) {
    return this.nonzero ? this.scale(1 / this.magnitude, mutate) : this.addXY(1, 0, mutate);
  }
  /**
   * Rotates a vector around an angle, anticlockwise.
   * @param {number} angle Angle in degrees to rotate the vector.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The new rotated vector.
   */
  rotate(angle, mutate = false) {
    return this.rotateRad((angle / 180) * Math.PI, mutate);
  }
  /**
   * Rotates a vector around an angle, anticlockwise.
   * @param {number} angle Angle in radians to rotate the vector.
   * @param {boolean} mutate Whether or not to change this vector's values.
   * @returns The new rotated vector.
   */
  rotateRad(angle, mutate = false) {
    let nx = this.x * Math.cos(angle) - this.y * Math.sin(angle),
      ny = this.y * Math.cos(angle) + this.x * Math.sin(angle);
    if (mutate) {
      this.x = nx;
      this.y = ny;
      return this;
    }
    return new Vector(nx, ny);
  }
  /**
   * Finds the distance between this vector and another.
   * @param {Vector} vct The other vector to get the distance to.
   * @returns The Euclidean distance from this vector to the other one.
   */
  distanceTo(vct) {
    return this.sub(vct).magnitude;
  }
  /**
   * Finds the distance between this vector and a point.
   * @param {number} x The X position fo the point to get the distance to.
   * @param {number} y The Y position fo the point to get the distance to.
   * @returns The Euclidean distance from this vector to the other one.
   */
  distanceToXY(x, y) {
    return this.subXY(x, y).magnitude;
  }
  /**Creates a vector from an angle *in degrees* */
  static fromAngle(angle) {
    return this.fromAngleRad((angle / 180) * Math.PI);
  }
  /**Creates a vector from an angle *in radians* */
  static fromAngleRad(angle) {
    return new Vector(Math.cos(angle), Math.sin(angle));
  }
  /** Sets this vector's values from another.
   * @param {{x:number, y:number}} thing
   */
  copyFrom(thing) {
    this.x = thing.x;
    this.y = thing.y;
  }

  /** Returns a p5.Vector object equivalent to this vector.\
   * Use this class instead of p5.Vector whenever possible.
   */
  toP5() {
    return new p5.Vector(this.x, this.y);
  }
  /**
   * Creates a vector from a p5.Vector object.\
   * Work with this class, not p5.Vector when possible.\
   * Will not retain 3D values.
   * @param {p5.Vector} vct P5.Vector object to convert.
   * @returns A new Vector equivalent to the p5 vector.
   */
  static fromP5(vct) {
    return new this(vct.x, vct.y);
  }
  /**
   * Creates a vector from a single scalar.\
   * The X and Y values will both equal this number.
   * @param {number} size Size of each value.
   * @returns A new Vector(size, size).
   */
  static fromScalar(size) {
    return new this(size, size);
  }
  /**
   * Creates a clone of this vector.
   * @returns A different vector with the same value.
   */
  clone() {
    return new Vector(this.x, this.y);
  }
  toString() {
    return `[${this.x},${this.y}]`;
  }
  /**@param {Vector} other */
  lerp(other, factor) {
    return new Vector(other.x * factor + this.x * (1 - factor), other.y * factor + this.y * (1 - factor));
  }
  multiLerp(other, divisions) {
    divisions = Math.max(divisions, 1);
    let d = 1 / (divisions - 1);
    return new Array(divisions).fill(0).map((v, i) => this.lerp(other, i * d));
  }
  *[Symbol.iterator]() {
    yield this.x;
    yield this.y;
  }
  round(mutate = false) {
    let nx = Math.round(this.x),
      ny = Math.round(this.y);
    if (mutate) {
      this.x = nx;
      this.y = ny;
      return this;
    }
    return new Vector(nx, ny);
  }
}
globalThis.v = Vector;

/** Holds the result of the last output of `turn(...)`. */
const _turn = { direction: 0, left: 0 };
/**
 * Turns a direction towards facing a point by up to a certain amount, and reports the amount left to turn. \
 * Stores the new direction in `_turn.direction`, and the amount left in `_turn.left`. \
 * `direction` and `amount` should be in radians.
 * @param {number} direction Old direction to turn from.
 * @param {number} x Current X position
 * @param {number} y Current Y position
 * @param {number} toX Target X position
 * @param {number} toY Target Y position
 * @param {number} amount Maximum turn per call.
 */
function turn(direction, x, y, toX, toY, amount) {
  const target = Math.atan2(toY - y, toX - x);
  let d = target - direction;
  if (d > Math.PI) d -= 2 * Math.PI;
  else if (d < -Math.PI) d += 2 * Math.PI;

  if (d > amount)       { _turn.direction = direction + amount;  _turn.left = d - amount; }
  else if (d < -amount) { _turn.direction = direction - amount;  _turn.left = -d - amount; }
  else                  { _turn.direction = direction + d;       _turn.left = 0; }
}   

// /** Slow turning helper function. Returns `direction`, rotated by up to `amount` degrees, in a way such that `direction` converges to the direction of `(toX,toY) - (x,y)`
//  * @param {number} amount Maximum amount to turn.
//  */
// function turn(direction, x, y, toX, toY, amount) {
//   //Define variables
//   let targetDirection = Math.atan2(toY - y, toX - x); //Find target angle, standardised
//   if (targetDirection === direction) return { direction, left: 0 }; //Do nothing if facing the right way
//   /** Amount left to turn */
//   let deltaRot = targetDirection - direction;
//   //Rotation correction
//   if (deltaRot < -180) {
//     deltaRot += 360;
//   } else if (deltaRot > 180) {
//     deltaRot -= 360;
//   }
//   let sign = deltaRot < 0 ? -1 : 1; //Get sign: -1 if negative, 1 if positive
//   let deltaD = 0;
//   let left = 0;
//   //Choose smaller turn
//   if (Math.abs(deltaRot) > amount) {
//     deltaD = amount * sign;
//     left = Math.abs(deltaRot) - amount;
//   } else {
//     deltaD = deltaRot;
//     left = 0;
//   }
//   direction += deltaD;
//   //return new direction, and amount left
//   return { direction, left };
// }

/**Returns `true` with a specified chance. */
function tru(chance) {
  return rnd.bool(chance);
}

/** Returns the index of the minimum value in the array. */
export function minI(array) {
  let mindex = -1;
  let min = array[0];
  const l = array.length;
  for (let i = 0; i < l; i++)
    if (!(array[i] > min)) {
      min = array[i];
      mindex = i;
    }
  return mindex;
}
/** Returns the index of the minimum value in the array which is above or equal to `floor`. */
export function minIF(array, floor) {
  let mindex = -1;
  let min = Infinity;
  const l = array.length;
  for (let i = 0; i < l; i++)
    if (!(array[i] > min) && array[i] >= floor) {
      min = array[i];
      mindex = i;
    }
  return mindex;
}
/** Returns the index of the maximum value in the array. */
export function maxI(array) {
  let maxdex = -1;
  let max = array[0];
  const l = array.length;
  for (let i = 0; i < l; i++)
    if (!(array[i] < max)) {
      max = array[i];
      maxdex = i;
    }
  return maxdex;
}
globalThis.mi = minIF;

export const rnd = new Randomiser();
export { _turn, clamp, colinterp, index, propertySort, roundNum, shortenedNumber, tru, turn, Vector };

