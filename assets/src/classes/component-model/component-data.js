/** @extends {Map<string, *>} */

export class ComponentData extends Map {
  /** Increment a key. @param {string} key  */
  incr(key) {
    this.set(key, (+this.get(key) || 0) + 1);
  }
  /** Decrement a key. @param {string} key  */
  decr(key) {
    this.set(key, (+this.get(key) || 0) - 1);
  }
}
