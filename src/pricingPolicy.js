import {spotPerGram} from './marketPrices.js';
// Gold uses fixed retail USD rates per gram across all gold colors.
// Platinum and silver retain their dated spot-based alloy rates.
const goldRates=(premium=0)=>({10:165+premium,14:195+premium,18:235+premium});
export const pricingPolicy={
 labor:200,mold:200,platingMicrons:2.5,
 metalRates:{
  'Yellow gold':goldRates(),
  'White gold':goldRates(10),
  'Rose gold':goldRates(10),
  Platinum:spotPerGram('platinum')*.95,
  'Sterling silver':spotPerGram('silver')*.925,
  'Gold-plated sterling silver':spotPerGram('silver')*.925,
 },
};
