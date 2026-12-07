import { mapContentDtoToItem } from "./marketing.mapper";
import { sumKnown } from "../domain/marketingMetrics";
describe("marketing API metrics",()=>{
 it("keeps unavailable metrics distinct from zero and maps Instagram and success",()=>{
  const result=mapContentDtoToItem({marketingContentId:"uuid",platform:"INSTAGRAM",canonicalUrl:"https://www.instagram.com/p/abc",primaryUserId:"user",syncStatus:"SUCCESS",viewCount:null,likeCount:0});
  expect(result.id).toBe("uuid");expect(result.platform).toBe("instagram");expect(result.syncStatus).toBe("synced");expect(result.views).toBeNull();expect(result.likes).toBe(0);expect(result.ownerId).toBe("user");expect(result.url).toContain("instagram.com");
 });
 it("preserves unsupported status",()=>{expect(mapContentDtoToItem({syncStatus:"UNSUPPORTED"}).syncStatus).toBe("unsupported");});
 it("sums only known measurements without inventing zero for missing data",()=>{expect(sumKnown([])).toBeNull();expect(sumKnown([null,null])).toBeNull();expect(sumKnown([null,0])).toBe(0);expect(sumKnown([5,null,10])).toBe(15);});
});
