import {defaultSettings, GroupCondition, Settings, VendorGroup} from "../settings";
import {generateVendorGroupRegex, generateVendorRegex} from "./vendor/VendorResult";
import {generateWaystoneRegex} from "./waystone/WaystoneResult";
import {generateTabletRegex} from "./tablet/TabletResult";
import {generateRelicResult} from "./relic/RelicResult";
import {buildTabletQuery, buildWaystoneQuery} from "../utils/TradeUrlBuilder";

const vendorGroup = (overrides: Partial<VendorGroup> = {}): VendorGroup => ({
  ...defaultSettings.vendor.vendorGroups[0],
  ...overrides,
});

const fullSettings = (overrides: Partial<Settings> = {}): Settings => ({
  ...defaultSettings,
  ...overrides,
});

describe("poe2 generateVendorRegex", () => {
  test("single condition produces one quoted term", () => {
    const g = vendorGroup({itemType: {rare: true, magic: false, normal: false}});
    expect(generateVendorRegex(g)).toBe(`"y: r"`);
  });

  test("OR condition joins terms with | inside one quoted group", () => {
    const g = vendorGroup({
      condition: GroupCondition.OR,
      itemType: {rare: true, magic: true, normal: false},
      resistances: {fire: true, cold: false, lightning: false, chaos: false},
    });
    expect(generateVendorRegex(g)).toBe(`"y: (r|m)|re res"`);
  });

  test("AND condition emits each term as its own quoted group", () => {
    const g = vendorGroup({
      condition: GroupCondition.AND,
      itemType: {rare: true, magic: true, normal: false},
      resistances: {fire: true, cold: false, lightning: false, chaos: false},
    });
    expect(generateVendorRegex(g)).toBe(`"y: (r|m)" "re res"`);
  });

  test("empty group returns empty string", () => {
    expect(generateVendorRegex(vendorGroup())).toBe("");
  });

  test("item level range emits level regex", () => {
    const g = vendorGroup({itemLevel: {min: "86", max: ""}});
    expect(generateVendorRegex(g)).toBe(`"m level: (8[6-9]|9[0-9])\\b"`);
  });

  test("chaos spell skill level emits chaos spell skills regex", () => {
    const g = vendorGroup({
      itemMods: {...defaultSettings.vendor.vendorGroups[0].itemMods, skillLevelChaos: true},
    });
    expect(generateVendorRegex(g)).toBe(`"^\\+.*os sp.*ls$"`);
  });

  test("trap skill level matches only the trap skills mod", () => {
    const itemMods = defaultSettings.vendor.vendorGroups[0].itemMods;
    const regexOf = (mods: Partial<VendorGroup["itemMods"]>) =>
      new RegExp(generateVendorRegex(vendorGroup({itemMods: {...itemMods, ...mods}})).slice(1, -1), "im");
    const quoted = generateVendorRegex(vendorGroup({itemMods: {...itemMods, skillLevelTrap: true}}));
    expect(quoted).toBe(`"^\\+.*ap skills$"`);
    const regex = regexOf({skillLevelTrap: true});

    const trap = [
      "Item Class: Traps",
      "Rarity: Magic",
      "Sample Trap of the Fox",
      "Requires: Level 11, 13 Dex",
      "Item Level: 12",
      "+12 to Dexterity",
    ];
    expect(regex.test(trap.join("\n"))).toBe(false);
    expect(regex.test([...trap, "+2 to Level of all Trap Skills"].join("\n"))).toBe(true);

    // The other "+# to Level of all ..." mods in Generated.Item.ENGLISH.json of PoE2 1.0.0.5.3.
    const others = [
      "Skills", "Minion Skills", "Melee Skills", "Spell Skills", "Fire Spell Skills", "Cold Spell Skills",
      "Lightning Spell Skills", "Chaos Spell Skills", "Physical Spell Skills", "Projectile Skills",
    ].map((skills) => `+2 to Level of all ${skills}`);
    expect(others.filter((mod) => regex.test([...trap, mod].join("\n")))).toEqual([]);

    // The any-skill option covers the trap mod, and the other options don't.
    expect(regexOf({skillLevel: true}).test("+2 to Level of all Trap Skills")).toBe(true);
    const otherOptions = (Object.keys(itemMods) as (keyof VendorGroup["itemMods"])[])
      .filter((key) => key.startsWith("skillLevel") && key !== "skillLevel" && key !== "skillLevelTrap");
    expect(otherOptions.filter((key) => regexOf({[key]: true}).test("+2 to Level of all Trap Skills"))).toEqual([]);
  });

  test("physical damage matches the mods and not a weapon's property line (#597)", () => {
    const g = vendorGroup({
      itemMods: {...defaultSettings.vendor.vendorGroups[0].itemMods, physical: true},
    });
    const quoted = generateVendorRegex(g);
    expect(quoted).toBe(`"ysical damage($| to)"`);
    const regex = new RegExp(quoted.slice(1, -1), "im");
    const matches = (item: string[]) => regex.test(item.join("\n"));

    const weapon = [
      "Item Class: One Hand Maces",
      "Rarity: Magic",
      "Wooden Club",
      "Physical Damage: 12-20",
      "Critical Hit Chance: 5.00%",
      "Attacks per Second: 1.45",
      "Item Level: 3",
    ];
    expect(matches(weapon)).toBe(false);
    expect(matches([...weapon, "+12 to Accuracy Rating"])).toBe(false);
    expect(matches([...weapon, "45% increased Physical Damage"])).toBe(true);
    expect(matches([...weapon, "Adds 2 to 4 Physical Damage"])).toBe(true);
    expect(matches(["Item Class: Rings", "Iron Ring", "Adds 1 to 4 Physical Damage to Attacks"])).toBe(true);
    expect(matches(["Item Class: Quivers", "Broadhead Quiver", "12% increased Global Physical Damage"])).toBe(true);
    expect(matches(["Item Class: Body Armours", "Armour: 45", "5 to 7 Physical Thorns damage"])).toBe(false);
    expect(matches(["Item Class: Shields", "4% additional Physical Damage Reduction"])).toBe(false);
  });

  describe("item class", () => {
    // The names in the ItemClasses table of PoE2 1.0.0.3.3.
    const classNames = [
      "Life Flasks", "Mana Flasks", "Currency", "Amulets", "Rings", "Claws", "Daggers", "Wands", "One Hand Swords",
      "One Hand Axes", "One Hand Maces", "Bows", "Staves", "Two Hand Swords", "Two Hand Axes", "Two Hand Maces",
      "Skill Gems", "Support Gems", "Quivers", "Belts", "Gloves", "Boots", "Body Armours", "Helmets", "Tower Shields",
      "Small Relics", "Medium Relics", "Large Relics", "Stackable Currency", "Quest Items", "Sceptres", "Charms",
      "Waystones", "Fishing Rods", "Map Fragments", "Hideout Doodads", "Microtransactions", "Jewels", "Divination Cards",
      "Misc Map Items", "Leaguestones", "Pantheon Souls", "Pieces", "Abyss Jewels", "Incursion Items",
      "Delve Socketable Currency", "Incubators", "Shards", "Shard Hearts", "Quarterstaves",
      "Delve Stackable Socketable Currency", "Atlas Upgrade Items", "Hidden Items", "Contracts", "Heist Gear",
      "Heist Tools", "Heist Cloaks", "Heist Brooches", "Blueprints", "Trinkets", "Heist Targets", "Expedition Logbooks",
      "Expedition Logbook", "Archnemesis Mods", "Spears", "Crossbows", "Foci", "Instance Local Items", "Sentinels",
      "Memories", "Flails", "Relics", "Sanctified Relics", "Breachstones", "Vault Keys", "Trial Coins", "Bucklers",
      "Traps", "Inscribed Ultimatum", "Augment", "Tablet", "Omen", "Talismans", "Uncut Skill Gems", "Uncut Support Gems",
      "Uncut Spirit Gems", "Transcendent Arm", "Transcendent Leg", "Targes", "Crest Shields", "Wombgifts",
      "Pinnacle Keys", "Coin",
    ];
    // "shields" has its own test: it matches three classes.
    const classOfSetting: Partial<Record<keyof VendorGroup["itemClass"], string>> = {
      amulets: "Amulets", rings: "Rings", belts: "Belts",
      claws: "Claws", flails: "Flails", traps: "Traps", oneHandAxes: "One Hand Axes", twoHandAxes: "Two Hand Axes",
      daggers: "Daggers", wands: "Wands", oneHandMaces: "One Hand Maces", oneHandSwords: "One Hand Swords",
      sceptres: "Sceptres", bows: "Bows", staves: "Staves", twoHandMaces: "Two Hand Maces",
      twoHandSwords: "Two Hand Swords", quarterstaves: "Quarterstaves", spears: "Spears", crossbows: "Crossbows",
      talisman: "Talismans", gloves: "Gloves", boots: "Boots", bodyArmours: "Body Armours", helmets: "Helmets",
      quivers: "Quivers", foci: "Foci", bucklers: "Bucklers",
    };
    const item = (className: string) => [
      `Item Class: ${className}`,
      "Rarity: Magic",
      "Sample Item of the Fox",
      "Physical Damage: 12-20",
      "Attacks per Second: 1.45",
      "Requires: Level 11, 13 Str, 13 Dex",
      "Sockets: S S",
      "Item Level: 12",
      "+12 to Dexterity",
    ].join("\n");
    const matched = (itemClass: Partial<VendorGroup["itemClass"]>) => {
      const quoted = generateVendorRegex(vendorGroup({
        itemClass: {...defaultSettings.vendor.vendorGroups[0].itemClass, ...itemClass},
      }));
      const regex = new RegExp(quoted.slice(1, -1), "im");
      return classNames.filter((name) => regex.test(item(name)));
    };

    test.each(Object.entries(classOfSetting))("%s matches only %s", (setting, className) => {
      expect(matched({[setting]: true})).toEqual([className]);
    });

    test("shields matches the three shield classes, also as the only class", () => {
      const g = vendorGroup({itemClass: {...defaultSettings.vendor.vendorGroups[0].itemClass, shields: true}});
      expect(generateVendorRegex(g)).toBe(`"s: (to|tar|cre)"`);
      expect(matched({shields: true})).toEqual(["Tower Shields", "Targes", "Crest Shields"]);
    });

    test("daggers and swords", () => {
      const g = vendorGroup({
        itemClass: {...defaultSettings.vendor.vendorGroups[0].itemClass, daggers: true, oneHandSwords: true, twoHandSwords: true},
      });
      expect(generateVendorRegex(g)).toBe(`"s: (da|on.{7}s|tw.{7}s)"`);
      expect(matched({daggers: true, oneHandSwords: true, twoHandSwords: true}))
        .toEqual(["Daggers", "One Hand Swords", "Two Hand Swords"]);
    });

    test("a profile saved before a class was added has no key for it", () => {
      const {oneHandSwords, twoHandSwords, ...saved} = defaultSettings.vendor.vendorGroups[0].itemClass;
      const g = vendorGroup({itemClass: {...saved, staves: true} as VendorGroup["itemClass"]});
      expect(generateVendorRegex(g)).toBe(`"s: stav"`);
    });
  });

  test("groups are space-joined and custom text appended", () => {
    const settings: Settings["vendor"] = {
      resultSettings: {customText: "\"^com\"", autoCopy: false, customTextEnabled: true},
      selectedGroupId: 0,
      vendorGroups: [
        vendorGroup({itemType: {rare: true, magic: false, normal: false}}),
        vendorGroup({itemType: {rare: false, magic: true, normal: false}}),
      ],
    };
    expect(generateVendorGroupRegex(settings)).toBe(`"y: r" "y: m" "^com"`);
  });
});

describe("poe2 generateWaystoneRegex", () => {
  test("maps pack size to the trade map-pack-size filter", () => {
    const waystone = {...defaultSettings.waystone, packSize: "20"};

    expect(buildWaystoneQuery(waystone, {}).query.filters.map_filters)
      .toEqual({disabled: false, filters: {map_packsize: {min: 20}}});
  });

  test("full range tier emits nothing", () => {
    const s = fullSettings();
    expect(generateWaystoneRegex(s)).toBe("");
  });

  test("tier 14-16 only", () => {
    const s = fullSettings({waystone: {...defaultSettings.waystone, tier: {min: 14, max: 16}}});
    expect(generateWaystoneRegex(s)).toBe(`"er 1[456]\\)"`);
  });

  test("revives only", () => {
    const s = fullSettings({waystone: {...defaultSettings.waystone, revives: {min: 2, max: 4}}});
    expect(generateWaystoneRegex(s)).toBe(`"le: [2-4]"`);
  });

  test("corrupted only state", () => {
    const s = fullSettings({
      waystone: {
        ...defaultSettings.waystone,
        state: {corrupted: true, uncorrupted: false, delirious: false},
      },
    });
    expect(generateWaystoneRegex(s)).toBe(`corr`);
  });

  test("rarity rare+magic", () => {
    const s = fullSettings({
      waystone: {
        ...defaultSettings.waystone,
        rarity: {normal: false, magic: true, rare: true},
      },
    });
    expect(generateWaystoneRegex(s)).toBe(`"y: (m|r)"`);
  });

  test("price range uses PoE 2 exalted currency", () => {
    const s = fullSettings({
      waystone: {
        ...defaultSettings.waystone,
        asyncPriceRange: {
          min: "1",
          max: "25",
          currency: "exalted",
          enabled: true,
          tradeEnabled: false,
        },
      },
    });
    expect(generateWaystoneRegex(s)).toBe(`"\\s([1-9]|1\\d|2[0-5]) exalted"`);
  });
});

describe("poe2 generateTabletRegex", () => {
  test("includes selected modifier minimum values in trade searches", () => {
    const tablet = {
      ...defaultSettings.tablet,
      modifier: {
        ...defaultSettings.tablet.modifier,
        affixes: [{
          id: 123,
          name: "##% increased Pack Size in Map",
          value: 25,
          isSelected: true,
          ranges: [[5, 30]],
          regex: "pack",
        }],
      },
    };

    expect(buildTabletQuery(tablet, {"123": "explicit.stat_123"}).query.stats)
      .toEqual([{type: "count", filters: [{id: "explicit.stat_123", value: {min: 25}}], value: {min: 1}}]);
  });

  test("price range uses PoE 2 divine currency", () => {
    const s = fullSettings({
      tablet: {
        ...defaultSettings.tablet,
        asyncPriceRange: {
          min: "1",
          max: "9",
          currency: "divine",
          enabled: true,
          tradeEnabled: false,
        },
      },
    });
    expect(generateTabletRegex(s)).toBe(`"\\s[1-9] divine"`);
  });

  test("single tablet type", () => {
    const s = fullSettings({
      tablet: {
        ...defaultSettings.tablet,
        type: {irradiated: false, ritual: true, delirium: false, breach: false, abyss: false, temple: false, overseer: false, expedition: false},
      },
    });
    expect(generateTabletRegex(s)).toBe(`"(tual)"`);
  });

  test("expedition tablet type", () => {
    const s = fullSettings({
      tablet: {
        ...defaultSettings.tablet,
        type: {...defaultSettings.tablet.type, expedition: true},
      },
    });
    expect(generateTabletRegex(s)).toBe(`"(xped)"`);
  });

  test("min uses remaining 5", () => {
    const s = fullSettings({
      tablet: {
        ...defaultSettings.tablet,
        modifier: {...defaultSettings.tablet.modifier, usesRemaining: true, numUsesRemaining: 5},
      },
    });
    expect(generateTabletRegex(s)).toBe(`"([5-9]|1[0-8]) us"`);
  });

  test("min uses remaining 14", () => {
    const s = fullSettings({
      tablet: {
        ...defaultSettings.tablet,
        modifier: {...defaultSettings.tablet.modifier, usesRemaining: true, numUsesRemaining: 14},
      },
    });
    expect(generateTabletRegex(s)).toBe(`"(1[4-8]) us"`);
  });
});

describe("poe2 generateRelicResult", () => {
  test("empty relic produces empty string", () => {
    expect(generateRelicResult(fullSettings())).toBe("");
  });

  test("any match type joins prefixes and suffixes with |", () => {
    const s = fullSettings({
      relic: {
        resultSettings: {customText: "", autoCopy: false, customTextEnabled: false},
        matchType: "any",
        modifier: {
          prefixes: [{name: "p", value: null, isSelected: true, ranges: [], regex: "ms"}],
          suffixes: [{name: "s", value: null, isSelected: true, ranges: [], regex: "eac"}],
        },
      },
    });
    expect(generateRelicResult(s)).toBe(`"ms|eac"`);
  });

  test("both match type quotes each group", () => {
    const s = fullSettings({
      relic: {
        resultSettings: {customText: "", autoCopy: false, customTextEnabled: false},
        matchType: "both",
        modifier: {
          prefixes: [{name: "p", value: null, isSelected: true, ranges: [], regex: "ms"}],
          suffixes: [{name: "s", value: null, isSelected: true, ranges: [], regex: "eac"}],
        },
      },
    });
    expect(generateRelicResult(s)).toBe(`"ms" "eac"`);
  });

  test("places a numeric relic filter on the correct side of its generated regex", () => {
    const s = fullSettings({
      relic: {
        resultSettings: {customText: "", autoCopy: false, customTextEnabled: false},
        matchType: "any",
        modifier: {
          prefixes: [
            {name: "Bosses take #% increased Damage", value: 11, isSelected: true, ranges: [[11, 30]], regex: "^bo"},
            {name: "#% chance for each of your Keys to upgrade", value: 3, isSelected: true, ranges: [[3, 9]], regex: "eac"},
          ],
          suffixes: [],
        },
      },
    });

    expect(generateRelicResult(s)).toBe(`"^bo.*(1[1-9]|2\\d|30)\\(|[3-9]\\(.*eac"`);
  });
});
