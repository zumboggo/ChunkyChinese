import type {PhysicalProfile} from './shared/engine/facial-performance.js';

// The LMS cast guide gives Weed a keen, calculating look and an asymmetric
// half-smile. The Troubadour design keeps Kvothe's delivery nimble and open.
export const weedPerformance:PhysicalProfile={
 label:'Lee Hyun / Weed',tempo:.96,amplitude:.95,brow:1.14,lean:.78,
 asymmetry:.24,voice:.97,gesture:.93,posture:-.45,listener:'growing-suspicion',
};
export const kvothePerformance:PhysicalProfile={
 label:'Kvothe',tempo:.91,amplitude:1.04,brow:1.06,lean:1.1,
 asymmetry:.1,voice:.95,gesture:1.08,posture:.48,listener:'lean-in',
};
