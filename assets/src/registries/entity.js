import { Registries } from "../core/registry.js";
const assrec = [
  { inputs: [{ item: "scrap", count: 5 }], outputs: [{ item: "coal-drill", count: 1 }], time: 180 },
  { inputs: [{ item: "scrap", count: 4 }], outputs: [{ item: "scrap-pylon", count: 1 }], time: 180 },
  { inputs: [{ item: "scrap", count: 30 }], outputs: [{ item: "scrap-burner", count: 1 }], time: 480 },
  { inputs: [{ item: "scrap", count: 10 }], outputs: [{ item: "scrap-drill", count: 1 }], time: 300 },
  { inputs: [{ item: "scrap", count: 25 }], outputs: [{ item: "scrap-assembler", count: 1 }], time: 600 },
  { inputs: [{ item: "scrap", count: 20 }], outputs: [{ item: "scrap-storage", count: 1 }], time: 180 },
];
Registries.entities.add("tonk", { type: "modular-tank", hidden: true });
Registries.entities.add("recycled", {
  type: "player",
  name: "The Recycled",
  /*#cmft*/ description: "The player's avatar when playing as URoW. Slow and fairly fragile.",
  /*#cmft*/ details:
    "URoW's largest and most recent project - an autonomous, reconstructable machine capable of assembling basic factory parts. The ability to create machines whilst defending them was unprecedented, and is sure to be key to reclaiming the planet. It's - #7byou're#7- - their final hope.",
  health: 200,
  components: [
    { image: "entity.scrap-sentinel.head", width: 32, height: 32 },
    { image: "entity.scrap-sentinel.body", width: 32, height: 32 },
    { type: "leg-component", image: "entity.scrap-sentinel.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 11, xOffset: 6, image: "arm.scrap" },
  team: "scrap",
  width: 25,
  height: 25,
  speed: 3,
  assemblySlots: 4,
  assemblyRecipes: assrec,
  rightHand: [{ item: "scrap-shooter" }],
  ammo: [{ item: "scrap-bullet", count: 1000 }],
});
Registries.entities.alias("recycled", "scrap-player");
Registries.entities.add("integrity", {
  type: "player",
  name: "Integrity",
  /*#cmft*/ description: "The player's avatar when playing as ITI. Sturdy, and fairly fast.",
  /*#cmft*/ details:
    "InfiniTech Industries' advanced remote-control unit integrated into a standard defense drone. Noramlly operated by a member of staff from a nearby space station, but can accept a Model 23-V7 AI or better for autonomous operation, as seen in the Automated Defense Units.",
  health: 350,
  components: [
    { image: "npc.iti.player.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.iti.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.iti.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 11, xOffset: 6, image: "arm.iti" },
  team: "iti",
  width: 25,
  height: 25,
  speed: 3.5,
  assemblySlots: 4,
  assemblyRecipes: assrec,
  rightHand: [{ item: "iti-laser-pistol" }],
});
Registries.entities.alias("integrity", "iti-player");
Registries.entities.add("endeavour", {
  type: "player",
  hidden: true,
  name: "Endeavour",
  /*#cmft*/ description: "The player's avatar when playing as Chrono Creations. Fairly sturdy, and fast.",
  /*#cmft*/ details: "Sorry, no lore here.",
  health: 250,
  components: [
    { image: "npc.ccc.player.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.ccc.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.ccc.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 11, image: "arm.ccc" },
  team: "ccc",
  width: 25,
  height: 25,
  speed: 4.5,
  assemblySlots: 4,
  assemblyRecipes: assrec,
});
Registries.entities.alias("endeavour", "ccc-player");
Registries.entities.add("proton", {
  type: "player",
  hidden: true,
  name: "Proton",
  /*#cmft*/ description: "The player's avatar when playing as PETI. Fragile and fast, with powerful weaponry.",
  /*#cmft*/ details: "Sorry, no lore here.",
  health: 100,
  components: [
    { image: "npc.peti.player.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.peti.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.peti.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 11, image: "arm.peti" },
  team: "peti",
  width: 25,
  height: 25,
  speed: 5,
  assemblySlots: 4,
  assemblyRecipes: assrec,
  rightHand: [{ item: "peti-charged-laser-blaster" }],
});
Registries.entities.alias("proton", "peti-player");

Registries.entities.add("scavenger", {
  name: "Scavenger",
  /*#cmft*/ description: "Basic enemy entity for most corporations. Spawns inside ruined structures all over the world.",
  /*#cmft*/ details:
    "The remnants of a bygone civilisation, and every failed attempt at planetary colonisation. They roam the surface, searching for new intruders to protect their homeworld, and collect resources to support their efforts.\nMost have limited knowledge of factory operations, and very few know of their construction.",
  type: "equipped-entity",
  health: 150,
  speed: 2.5,
  components: [
    { image: "entity.scrap-sentinel.head", width: 32, height: 32, xOffset: -3 },
    { image: "entity.scrap-sentinel.body", width: 32, height: 32 },
    { type: "leg-component", image: "entity.scrap-sentinel.legs", width: 32, height: 32 },
  ],
  team: "scrap",
  width: 25,
  height: 25,
  aiType: "scavenger",
  attackRange: 250,
  targetRange: 500,
  approachDist: 30,
  rightHand: [{ item: "scrap-shooter", min: 0, max: 1, dropChance: 0.25 }],
  leftHand: [{ item: "scrap-shooter", min: 0, max: 1, dropChance: 0.25 }],
  armType: { width: 32, height: 11, yOffset: 12, xOffset: 6, image: "arm.scrap" },
  ammo: [{ item: "scrap-bullet", min: 100, max: 250, dropChance: 0.5 }],
  inventory: [{ item: "scrap", min: 10, max: 25, dropChance: 0.6 }],
});
Registries.entities.add("scrap-sentinel", {
  name: "Scrap Sentinel",
  /*#cmft*/ description: "Strong enemy entity for most corporations. Spawns inside larger ruined structures.",
  /*#cmft*/ details:
    "Unlike Scavengers, these machines prefer to stay close to their 'homes'. They are the guardians of the ruined structures, and try to keep them safe from the inevitable corporate raids. They tend to have greater factory knowledge, but still have too limited resources and facilities to produce true automated lines.\nIn different circumstances, these may have been caregivers and protectors for less fortunate machines.\n\nNo machine is fortunate here.",
  type: "equipped-entity",
  health: 400,
  speed: 2,
  components: [
    { image: "entity.scrap-sentinel.head", width: 40, height: 40 },
    { image: "entity.scrap-sentinel.body", width: 40, height: 40 },
    { type: "leg-component", image: "entity.scrap-sentinel.legs", width: 40, height: 40 },
  ],
  team: "scrap",
  width: 35,
  height: 35,
  aiType: "guard",
  attackRange: 200,
  targetRange: 400,
  rightHand: [{ item: "scrap-shooter", dropChance: 0.25 }],
  leftHand: [{ item: "scrap-shooter", dropChance: 0.25 }],
  armType: { width: 35, height: 12, yOffset: 15, xOffset: 7, image: "arm.scrap" },
  ammo: [{ item: "scrap-bullet", min: 2000, max: 5000, dropChance: 0.5 }],
  inventory: [{ item: "scrap", min: 20, max: 50, dropChance: 0.6 }],
});
Registries.entities.add("iti-corporate-merchant", {
  type: "interactable-entity",
  team: "iti",
  name: "ITI Corporate Merchant",
  /*#cmft*/ description:
    "Merchant for #>>icon.iti#i-InfiniTech Industries#--. Sells some ITI items, for a #-islight#-- 25% premium.\nSpawns in a world after playing for #=-10 minutes#--, and will try to spawn close to ITI structures, including those built by a player.",
  /*#cmft*/ details:
    "Specialised drone sent to most off-world operations, once it can be reasonably assumed that the area is safe.\nProvides corporate assistance to startup factories, but are known for naming their own prices. ",
  inventorySize: 1,
  components: [
    { image: "npc.iti.corporate-merchant.head", width: 35, height: 35 },
    { image: "npc.iti.generic.body", width: 35, height: 35 },
    { type: "leg-component", image: "npc.iti.generic.legs", width: 35, height: 35 },
  ],
  tradeCostX: 1.25,
  trades: ["iti-laser-caster", "iti-energy-repeater", "iti-energy-cell", "launch-pad", "landing-pad"],
  reactions: [
    [["shot:240"], ['"Cease hostility immediately."']],
    [
      ["health:75"],
      [
        '"[[Unit damage detected]]\nRequesting backup immediately."',
        "*iti-defenses-called",
        { type: "deliver", xOff: 300, yOff: 300, entity: "iti-defense" },
      ],
    ],
    [
      ["health:50"],
      [
        '"[[Major damage sustained]]\nRequesting additional backup."',
        "*iti-defenses-called",
        { type: "deliver", xOff: 300, yOff: 300, entity: "iti-defense" },
      ],
    ],
    [
      ["health:25"],
      [
        '"[[System critically damaged]]\nDeploying last resort force."',
        "*iti-defenses-called",
        { type: "repeat", count: 2, action: { type: "deliver", xOff: 300, yOff: 300, entity: "iti-defense" } },
      ],
    ],
    [["death"], ['"#4-[[Catastrophic System Failure]]"']],
  ],
  dialogue: {
    fragments: {
      "!*iti-defenses-called": {
        "I think we need some reinforcements.": [
          "<close>",
          "*iti-defenses-called",
          '"Agreed. Calling reinforcements."',
          { type: "repeat", action: { type: "deliver", xOff: 300, yOff: 300, entity: "iti-defense" }, count: 3 },
        ],
      },
    },
    conversations: {
      "*": {
        line: "#i-InfiniTech Industries#--, corporate merchant model.\nState your intentions.",
        options: { "I'd like to buy something.": ["<trade>"], "I want a fight!": { actions: ["~-.2", "fight", "agg"], excludeFlags: ["agg"] } },
      },
      "fight": {
        line: "#7-[[Hostility detected. Recommended course of action: disengage.]]",
        options: { "Uhh... Disengage?": ["??"], "I said, I want a fight!": ["'This may not end well.'", "fconf"] },
      },
      "fight,??": {
        line: `#7-[[Confusion detected, defining #7idisengage#7-]]
#-bdisengage#-- #7-/dĭs″ĕn-gāj′/
#-iintransitive verb#--
- To release from something that holds fast, connects, or entangles.
- To release (oneself) from an engagement, pledge, or obligation.
- To free or detach oneself; withdraw.
`,
        options: { "So, no fight?": ["-??", "???"], "Whatever, fight me!": ["'This may not end well.'", "fconf", "-??"] },
      },
      "fight,???": {
        line: `Correct. Conflict (especially physical) within #>>icon.iti#i-ITI#-- is to be avoided by #=-all personnel#--, especially those on the #-iExoplanet Resource Extraction Initiative#--.`,
        options: {
          "Oh, ok then.": ["~.05", "-???", "-fight", "fd"], // fight denied
          "I don't care, fight me!": ["'Really?'", "'This may not end well.'", "fconf", "-???"],
        },
      },
      "fight,fconf": {
        line: "#7-[[Disengaging immediately. Defensive forces in transit.]]\n #c-/// Prepare yourself ///",
        options: {
          "Bring it on!": [
            "<leave>",
            "left",
            "*iti-defenses-called",
            { type: "repeat", action: { type: "deliver", xOff: 300, yOff: 300, entity: "instigated-iti-defense" }, count: 3 },
          ],
        },
      },
    },
  },
  speed: 3,
  health: 1000,
  width: 35,
  height: 35,
  aiType: "passive",
  targetRange: 200,
  armType: { width: 35, height: 12, yOffset: 13, xOffset: 7, image: "arm.iti" },
  // rightHand: [{ item: "iti-laser-caster", dropChance: 0.125 }],
  // leftHand: [{ item: "iti-laser-caster", dropChance: 0.125 }],
});
// a special entity which attacks only the player.
Registries.entities.add("instigated-iti-defense", {
  type: "interactable-entity",
  name: "ITI Personnel Defender",
  health: 500,
  reactions: [
    [["target-died:0"], [['"[[Target Eliminated]]"', '"[[Hostile Neutralized]]"'], "<leave>"]],
    [["shot"], ['"Stop resisting."']],
    [["health:50"], ['"Requesting backup...\n#c-Network Error"']],
    [["death"], ['"#4-[[Catastrophic System Failure]]"']],
  ],
  components: [
    { image: "npc.iti.defense.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.iti.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.iti.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 11, xOffset: 6, image: "arm.iti" },
  team: "iti*",
  width: 25,
  height: 25,
  aiType: "player-hostile",
  attackRange: 300,
  targetRange: 1000,
  speed: 4,
  inventory: [{ item: "iti-energy-cell", dropChance: 0.25, min: 5, max: 25 }],
  rightHand: [{ item: "iti-laser-pistol", dropChance: 0.25 }],
  leftHand: [{ item: "iti-laser-pistol", dropChance: 0.25 }],
});
// a special entity which attacks only entities.
Registries.entities.add("iti-defense", {
  type: "interactable-entity",
  name: "ITI Personnel Defender",
  /*#cmft*/ description: "Defender spawned when attacking the #i-ITI Corporate Merchant#--, in groups of three, up to 3 times. Sometimes calls reinforcements.",
  /*#cmft*/ details:
    "Standard defense drone dispatched to protect non-combatants in dangerous and violent situations. Fairly lightly armed for ITI, but strong enough to protect against common threats.",
  health: 500,
  reactions: [
    [["target-died:0"], [['"[[Target Eliminated]]"', '"[[Potential Hostile Neutralized]]"']]],
    [["shot"], ['"Stop resisting."']],
    [["health:50"], ['"Requesting backup...\n"', ['"\n#c-Network Error"','"\n#c-Request Denied"', { type: "deliver", entity: "iti-defense" }]]],
    [["death"], ['"#4-[[Catastrophic System Failure]]"']],
  ],
  components: [
    { image: "npc.iti.defense.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.iti.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.iti.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 11, xOffset: 6, image: "arm.iti" },
  team: "iti",
  width: 25,
  height: 25,
  aiType: "entity-hostile",
  attackRange: 300,
  targetRange: 1000,
  speed: 4,
  inventory: [{ item: "iti-energy-cell", dropChance: 0.25, min: 5, max: 25 }],
  rightHand: [{ item: "iti-laser-pistol", dropChance: 0.25 }],
  leftHand: [{ item: "iti-laser-pistol", dropChance: 0.25 }],
});

Registries.entities.add("scrapper", {
  name: "The Scrapper",
  type: "equipped-entity",
  /*#cmft*/ description: "First boss fight - spawns 30 minutes after the start of the game. Warns players 5 minutes before it spawns.",
  /*#cmft*/ details: "URoW's previous project. A massive robot, armed with a large minigun and a triple-shot fragmentation cannon.\nBuilt to protect through force alone, its AI's function degraded over time, eventually losing all but the most basic reasoning - now it can barely differentiate 'friend' from 'foe'.",
  health: 2000,
  speed: 2.5,
  isBoss: true,
  components: [
    { image: "entity.scrap-sentinel.head", width: 50, height: 50, xOffset: -3 },
    { image: "entity.scrap-sentinel.body", width: 50, height: 50 },
    { type: "leg-component", image: "entity.scrap-sentinel.legs", width: 50, height: 50 },
  ],
  team: "scrap",
  width: 45,
  height: 45,
  aiType: "hostile",
  attackRange: 250,
  targetRange: 2600,
  rightHand: [{ item: "scrap-cannon", dropChance: 0.25 }],
  leftHand: [{ item: "scrap-repeater" }],
  ammo: [
    { item: "scrap", min: 60, max: 100, dropChance: 0.5 },
    { item: "scrap", min: 60, max: 100, dropChance: 0.5 },
    { item: "scrap-bullet", min: 6000, max: 10000, dropChance: 0.5 },
    { item: "scrap-bullet", min: 6000, max: 10000, dropChance: 0.5 },
  ],
  inventory: [
    { item: "scrap", min: 20, max: 100, dropChance: 0.6 },
    { item: "scrap", min: 20, max: 100, dropChance: 0.6 },
    { item: "scrap", min: 20, max: 100, dropChance: 0.6 },
  ],
  // actually no idea which of these takes precedence, but it doesn't matter anyway.
  armType: { width: 50, height: 17, yOffset: 20, image: "arm.scrap" },
  armType: { width: 50, height: 16, yOffset: 16, image: "arm.scrap" },
});

Registries.entities.add("test-npc", {
  type: "interactable-entity",
  hidden: true,
  name: "Test NPC",
  health: 350,
  reactions: [
    [["damage:30:3"], ['"Ow!"']],
    [["shot:120:track-source-target", "shot:120:track-near-source-target", "shot:120:track-nearest"], ['"Really? Homing bullets?"']],
    [
      ["health:30"],
      [
        '"#5-You.. absolute.. FUCK!"',
        "<mortal-enemy>",
        {
          type: "fire-bullet",
          amount: 32,
          spacing: 11.25,
          bullet: {
            lifetime: 100,
            hitSize: 10,
            components: [
              { type: "extra-updates", amount: 99 },
              { type: "damage-pierce", damageType: "laser", amount: 2400 },
              { type: "movement", speed: 10 },
              { type: "vfx-trail", effect: "plasma-railgun-trail" },
              { type: "hit-vfx", effect: "plasma-railgun-hit~70" },
              { type: "expiry-vfx", effect: "plasma-railgun-impact~120" },
              { type: "knockback", amount: 17 },
            ],
          },
        },
      ],
    ],
  ],
  trades: [
    "peti-electrified-plasma-launcher",
    { item: "iti-laser-caster", costX: 1.25 },
    { item: "iti-energy-repeater", costX: 1.25 },
    { item: "iti-laser-pistol", costX: 1.25 },
    "launch-pad",
    "landing-pad",
    "scrap",
    "copper-ingot",
    "iron-ingot",
    "electrum-ingot",
    "silver-ingot",
    "gold-ingot",
  ],
  dialogue: {
    conversations: {
      "*": {
        line: "This is a menu to test dialogue options, including integration with relationship mechanics.",
        options: {
          "[Enemy Options]": ["'Options to #c-reduce relations#--.'", "enemy"],
          "[Friend Options]": ["'Options to #a-increase relations#--.'", "friend"],
          "[External Effect Options]": ["'Options to #=-affect other entities#--.'", "extern"],
          "[Trade Options]": ["'Options to #=-modify trades#--.'", "trades"],
          "[Gambling]": ["'Let's go #=-gambling#--!'", ["-1*scrap", "+2*scrap"]],
        },
      },
      "friend": {
        line: "Increase relations with this entity",
        options: { "[Increase Relations]": ["~0.1"], "[Debug best friend]": ["<best-friend>", "-friend"], "[Return]": ["-friend"] },
      },
      "enemy": {
        line: "Decrease relations with this entity",
        options: { "[Decrease Relations]": ["~-0.1"], "[Debug mortal enemy]": ["<mortal-enemy>", "-enemy"], "[Return]": ["-enemy"] },
      },
      "extern": {
        line: "Test how other entities will react to changes with this entity",
        options: {
          "[Decrease Relations]": ["~-0.1", "~test-npc-2:0.2"],
          "[Increase Relations]": ["~0.1", "~test-npc-2:-0.2"],
          "[Test Reaction]": ["'#=-Adds#-- a global flag which changes the dialogue text of #=-$test-npc-2#--.'", "*test"],
          "[Return]": ["-extern"],
        },
      },
      "<bf>": {
        line: "Test Best Friend (#i-<bf>#--) relations here",
        options: {
          "[Decrease Relations]": ["~-0.1"],
          "[Increase Relations]": ["~0.1"],
          "[Remove Best Friend]": ["<remove-best-friend>"],
          "[Trade]": ["<trade>"],
        },
      },
      "<me>": {
        line: "Test Mortal Enemy (#i-<me>#--) relations here",
        options: {
          "[Decrease Relations]": ["~-0.1"],
          "[Increase Relations]": ["~0.1"],
          "[Remove Mortal Enemy]": ["<remove-mortal-enemy>"],
          "[Trade]": ["<trade>"],
        },
      },
      // // Equivalent to the above entry
      // "<me>": {
      //   line: "Test Mortal Enemy relations here",
      //   options: [
      //     { line: "[Decrease Relations]", actions: [{ type: "change-relation", change: -0.1 }] },
      //     { line: "[Increase Relations]", actions: [{ type: "change-relation", change: 0.1 }] },
      //     { line: "[Remove Mortal Enemy]", actions: [{ type: "remove-mortal-enemy" }] },
      //   ],
      // },
      "trades": {
        line: "Modify and start trades with this entity.",
        options: { "[New Trade]": ["&peti-charged-laser-blaster"], "[Open Trading Menu]": ["<trade>"], "[Return]": ["-trades"] },
      },
    },
  },
  components: [
    { image: "npc.iti.player.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.iti.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.iti.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 13, xOffset: 6, image: "arm.iti" },
  team: "iti",
  width: 25,
  height: 25,
  speed: 4,
});
Registries.entities.add("test-npc-2", {
  type: "interactable-entity",
  name: "Test NPC 2",
  hidden: true,
  health: 350,
  relations: { reactions: [] },
  dialogue: {
    conversations: {
      "*": {
        line: "This is a menu to test dialogue options, including integration with relationship mechanics.",
        options: { "[Set Best Friend]": ["<best-friend>"], "[Set Mortal Enemy]": ["<mortal-enemy>"] },
      },
      "*test": { line: "Successfully reacted to global flag.", options: { "[Return]": ["'#c-Remove#-- the global flag.'", "-*test"] } },
      // // Equivalent to the above entry
      // "<me>": {
      //   line: "Test Mortal Enemy relations here",
      //   options: [
      //     { line: "[Decrease Relations]", actions: [{ type: "change-relation", change: -0.1 }] },
      //     { line: "[Increase Relations]", actions: [{ type: "change-relation", change: 0.1 }] },
      //     { line: "[Remove Mortal Enemy]", actions: [{ type: "remove-mortal-enemy" }] },
      //   ],
      // },
    },
  },
  components: [
    { image: "npc.iti.player.head", width: 32, height: 32, xOffset: -3 },
    { image: "npc.iti.generic.body", width: 32, height: 32 },
    { type: "leg-component", image: "npc.iti.generic.legs", width: 32, height: 32 },
  ],
  armType: { width: 32, height: 11, yOffset: 13, xOffset: 6, image: "arm.iti" },
  team: "iti",
  width: 25,
  height: 25,
  speed: 4,
});
