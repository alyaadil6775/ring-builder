import test from 'node:test';
import assert from 'node:assert/strict';
import {priceDesign} from '../src/pricing.js';
import {initialConfig} from '../src/designStorage.js';
import {alloyDensity} from '../src/alloys.js';
import {marketPrices,spotPerGram,GRAMS_PER_TROY_OUNCE} from '../src/marketPrices.js';
test('spot ounce conversion, purity and modeled grams determine metal cost',()=>{
 assert.equal(spotPerGram('gold'),4134/31.1034768);
 for(const [metal,karat,commodity,purity] of [['Platinum',14,'platinum',.95],['Sterling silver',14,'silver',.925],['Gold-plated sterling silver',14,'silver',.925]]){
  const config={...initialConfig(),band:'Rounded',metal,karat};
  const q=priceDesign(config,{volumeMm3:5000/alloyDensity(config)});
  const expected=5*marketPrices.usdPerTroyOunce[commodity]/GRAMS_PER_TROY_OUNCE*purity;
  assert.ok(Math.abs(q.lines[0].amount-expected)<1e-9);
  assert.ok(Math.abs(q.total-(expected+400))<1e-9);
  assert.equal(q.marketPrices.date,'2026-10-08');
 }
});

test('fixed gold rates apply to every karat and color and drive totals',()=>{
 for(const metal of ['Yellow gold','White gold','Rose gold']){
  for(const [karat,baseRate] of [[10,165],[14,195],[18,235]]){
   const rate=baseRate+(metal==='Yellow gold'?0:10);
   const config={...initialConfig(),band:'Rounded',metal,karat};
   const q=priceDesign(config,{volumeMm3:5000/alloyDensity(config)});
   assert.equal(q.metalPerGram,rate);
   assert.ok(Math.abs(q.lines[0].amount-5*rate)<1e-9);
   assert.ok(Math.abs(q.total-(5*rate+400))<1e-9);
  }
 }
});
