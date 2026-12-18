// Mutable values shared between the 3D scene and DOM-side effects (sound, HUD)
// without re-rendering React every frame.
export const cityState = {
  /** skater speed along the street, 0..~1 */
  speed: 0,
  /** street position 0..1 */
  t: 0,
  /** performance.now() of the last ollie, or 0 */
  ollie: 0,
};
