/** SBDM hash function. @param {string} str String to hash. */
export function hashstr(str) {
  str = String(str);
  let hash = 0;
  for(const c of str){
    hash = c.charCodeAt(0) + (hash << 6) + (hash << 16) - hash;
  }
  return hash;
}
/** Hashes objects by keys and string, number and object values. */
export function hashobj(obj) {
  let hash = 0;
  for (const key in obj) {
    const value = obj[key];
    // Simple hash mixing
    hash =
      (hash << 5)
      - hash
      + key.charCodeAt(0)
      + (typeof value === "number" ? value
      : typeof value === "string" ? hashstr(value)
      : typeof value === "object" ? hashobj(value)
      : 0);
    hash = hash >>> 0; // Convert to 32-bit integer
  }
  return hash;
}
