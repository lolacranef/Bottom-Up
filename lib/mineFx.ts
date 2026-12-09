'use client';
/** Shared, render-free channel between the Extraction UI (hold-to-mine) and the 3D MiningFX layer. */
export const mineFx = {
  /** 0..1 while the player holds. */
  charge: 0,
  /** Incremented once each time a charge completes (the strike). */
  burst: 0,
};
