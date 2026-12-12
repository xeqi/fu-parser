import { jest } from "@jest/globals";
import type { FUItem } from "../../external/project-fu";
import type { WeaponModule } from "../../pdf/model/weapon-module";

const getFolder = jest.fn<() => Promise<{ _id: string }>>(async () => ({ _id: "folder" }));
const saveImage = jest.fn<() => Promise<string | false>>();
const createItem = jest.fn<(item: FUItem) => Promise<void>>(async () => {});

jest.unstable_mockModule("../../external/project-fu", () => ({ getFolder, saveImage }));

const { saveWeaponModules } = await import("./save-utils");

const weaponModule: WeaponModule = {
	image: { width: 1, height: 1 },
	name: "Test module",
	cost: 100,
	damage: 0,
	accuracy: { primary: "DEX", secondary: "MIG", bonus: 0 },
	damageType: "physical",
	moduleType: "melee",
	category: "sword",
	description: "Synthetic description.",
	isComplex: false,
};

beforeEach(() => {
	jest.clearAllMocks();
	Object.defineProperty(globalThis, "Item", { configurable: true, value: { create: createItem } });
});

afterEach(() => {
	Reflect.deleteProperty(globalThis, "Item");
});

test("uses the uploaded image path when creating a weapon module", async () => {
	saveImage.mockResolvedValue("images/uploaded-module.png");

	await saveWeaponModules([weaponModule], "FUTF", ["Modules"], "images");

	expect(createItem).toHaveBeenCalledWith(expect.objectContaining({ img: "images/uploaded-module.png" }));
});

test("does not create a weapon module when its image upload fails", async () => {
	saveImage.mockResolvedValue(false);

	await saveWeaponModules([weaponModule], "FUTF", ["Modules"], "images");

	expect(createItem).not.toHaveBeenCalled();
});
