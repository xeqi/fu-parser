import { equipmentStat } from "./fultimator";

test("adds integer equipment stats without changing their values", () => {
	expect(equipmentStat("Shield", "DEF", 3, -1)).toBe(2);
	expect(equipmentStat("Armor", "INIT", -2)).toBe(-2);
});

test("rejects invalid equipment stats instead of rounding or replacing them", () => {
	expect(() => equipmentStat("Armor", "DEF", 1.5)).toThrow(/DEF.*Armor/);
	expect(() => equipmentStat("Shield", "INIT", 1, NaN)).toThrow(/INIT.*Shield/);
	expect(() => equipmentStat("Shield", "DEF", 0.5, 0.5)).toThrow(/DEF.*Shield/);
	expect(() => equipmentStat("Shield", "DEF", Number.MAX_SAFE_INTEGER, 1)).toThrow(/DEF.*Shield/);
});
