export function sumKnown(values: readonly (number | null)[]): number | null {
 const known=values.filter((n):n is number=>n!==null&&Number.isFinite(n));
 return known.length?known.reduce((total,n)=>total+n,0):null;
}
