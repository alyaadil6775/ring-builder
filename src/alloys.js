// Production densities supplied by the user (g/cm³). Ranges use their midpoint.
export const productionDensityChart={
 platinumCobalt950:20.8,platinumRuthenium950:20.7,platinumIridium900:19.8,
 pureGold24:19.3, // Reference only; not offered for rings.
 yellowGold:{10:[11.4,11.6],14:[12.9,13.4],18:[15.2,15.6]},
 // Palladium white gold; the supplied chart has no 10K palladium alloy.
 whiteGold:{14:[13.4,13.6],18:[15.4,15.6]},
 roseGold:{10:[11.1,11.3],14:[13.0,13.2],18:[15.1,15.4]},
 sterlingSilver925:10.3,titaniumGrade5:4.4,
 // Sterling core of gold-plated rings; coating weight is calculated separately.
 goldPlatedSterlingCore:[10.3,10.49],
};
const midpoint=range=>Number(((range[0]+range[1])/2).toFixed(3));
const chartRange=c=>({'Yellow gold':productionDensityChart.yellowGold,'White gold':productionDensityChart.whiteGold,'Rose gold':productionDensityChart.roseGold}[c.metal]?.[c.karat]);
export const isPlated=metal=>metal==='Gold-plated sterling silver';
export const isGold=metal=>metal.endsWith('gold');
export const metalLabel=c=>isGold(c.metal)?`${c.karat}k ${c.metal}${c.metal==='White gold'&&[14,18].includes(c.karat)?' (palladium alloy)':''}`:c.metal==='Platinum'?'Platinum 950 (cobalt alloy)':isPlated(c.metal)?'18k gold-plated sterling silver 925':'Sterling silver 925';
export function alloyDensity(c){
 if(c.metal==='Platinum')return productionDensityChart.platinumCobalt950;
 if(isPlated(c.metal))return midpoint(productionDensityChart.goldPlatedSterlingCore);
 if(c.metal==='Sterling silver')return productionDensityChart.sterlingSilver925;
 const range=chartRange(c);if(range)return midpoint(range);
 // Existing estimates for alloys not covered by the supplied chart.
 return {'White gold':{10:10.99}}[c.metal]?.[c.karat]??null;
}

export function alloySpecification(c){
 return {label:metalLabel(c),fineness:isGold(c.metal)?{10:.417,14:.585,18:.750}[c.karat]:c.metal==='Platinum'?.95:.925,densityGPerCm3:alloyDensity(c),densitySource:chartRange(c)||c.metal==='Platinum'||c.metal==='Sterling silver'||isPlated(c.metal)?'User-supplied production density chart (range midpoints)':'https://www.stuller.com/metals-comparison-charts/'};
}
