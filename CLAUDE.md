Build a High-Quality 2D Pixel-Art Action RPG
Develop a complete, polished, and playable 2D pixel-art action RPG using HTML, CSS, and JavaScript. The visual direction should be inspired by the classic pixel-art aesthetic and atmosphere of Zenonia, but the game must have its own original characters, monsters, environments, animations, weapons, skills, and overall identity.
Do not create a basic RPG demo. I want this to feel like a complete indie RPG with professional-quality graphics, smooth animations, satisfying combat, meaningful progression, and a well-designed user interface.
1. Visual Style and Graphics
The game should feature high-quality 2D pixel-art graphics with a visual style reminiscent of classic action RPGs like Zenonia.
Visual requirements:

* Detailed pixel-art characters, monsters, bosses, weapons, and environments.
* Smooth character animations, including idle, running, attacking, casting skills, taking damage, dodging, and dying.
* Dynamic camera angles and camera framing throughout gameplay.
* Layered backgrounds, atmospheric lighting, environmental effects, shadows, and parallax scrolling.
* Beautiful particle effects, weapon trails, skill effects, explosions, screen shakes, and impact effects.
* Use advanced blending techniques, lighting effects, color grading, and visual effects to make the pixel-art presentation more immersive.
* Preserve the pixel-art aesthetic. Do not make the graphics look like blurry or low-resolution stretched images.
* Give every world its own visual identity, atmosphere, color palette, and environmental details.

Do not limit the graphics to plain shapes, basic CSS objects, or simple placeholder sprites. Use proper game assets, animation spritesheets, particle effects, and layered compositions.
I will provide the actual game assets. Organize and integrate these assets properly into the project. If an asset is not yet available, create a clear placeholder system that can easily be replaced with my supplied assets later.
2. Game Structure: Worlds and Levels
The game must contain 10 different worlds, each featuring 20 levels.
That means the entire game will have:

* 10 Worlds
* 20 Levels per World
* 200 Total Levels
* Up to 20 Waves per Level
* A Boss Fight at the end of each level

Each world must introduce a completely different environment, enemy roster, visual theme, and atmosphere.
Possible world themes include:

* Ancient Forest
* Forgotten Kingdom
* Volcanic Wasteland
* Frozen Mountains
* Haunted Cemetery
* Desert Ruins
* Crystal Caverns
* Dark Abyss
* Celestial Sanctuary
* Final Demon Realm

These are suggested themes. You can create original world names, lore, and designs.
Each world should have:

* Unique environmental backgrounds.
* Different regular monsters and elite enemies.
* Distinctive enemy attack patterns.
* Increasing difficulty as the player progresses.
* Unique boss designs and boss mechanics.
* Its own level selection and progression system.

Make the game data-driven so additional worlds, levels, enemies, and bosses can be added without rewriting the entire game engine.
3. Wave-Based Combat System
Every level should have up to 20 waves of enemies.
The combat system must be automatic in terms of character movement and basic attacks.
Important: There should be NO movement controller, virtual joystick, or traditional manual movement system.
Instead:

* The character automatically moves toward approaching enemies.
* The character automatically attacks enemies within the appropriate attack range.
* Enemies can approach the player and attack based on their own behavior.
* The player's position and movement should adapt naturally to the current combat situation.
* The player must focus on strategy, skill usage, timing, weapon selection, and character development.

The gameplay should not feel like a completely passive idle game. Players must actively decide when to use their skills, which skills to prioritize, and how to respond to dangerous enemy attacks.
Wave progression:

* Wave 1 begins when a level starts.
* Enemies spawn according to the level's configuration.
* The character automatically engages enemies.
* Once all enemies are defeated, the next wave begins.
* Enemy quantity, health, damage, and difficulty gradually increase.
* Introduce stronger and more challenging enemy types in later waves.
* Wave 20 should lead into the level's boss encounter.

Display the current world, level, wave number, enemy information, and progress clearly on the screen.
4. Character System: 16 Playable Characters
Create a character roster containing 16 unique playable characters.
Every character must have:

* A unique character design.
* A distinct combat identity.
* Different animations and visual effects.
* Different combat strengths and weaknesses.
* Their own three active skills.
* Unique skill icons, descriptions, damage values, cooldowns, and effects.
* Different weapon preferences or weapon proficiencies where appropriate.

The 16 characters should not simply be reskins of one another. Their playstyles must feel noticeably different.
Include different combat archetypes such as:

* Swordsman
* Berserker
* Knight
* Assassin
* Archer
* Crossbow Hunter
* Mage
* Elementalist
* Summoner
* Spearman
* Dual Blades Fighter
* Monk
* Gunner
* Dark Warrior
* Paladin
* Other original RPG archetypes

These are suggested archetypes. Give each character an original name, personality, design, and skill identity.
5. Three-Skill Combat System
Each character must have exactly three primary active skills.
The player activates these skills through on-screen buttons.
Skills should have:

* Cooldown indicators.
* Damage values.
* Unique animations.
* Distinct visual effects.
* Different combat purposes.
* Clear feedback when activated.

Examples:

* Area-of-effect attacks.
* High-damage single-target attacks.
* Defensive abilities.
* Crowd-control abilities.
* Buffs and temporary enhancements.
* Long-range projectiles.
* Summoning abilities.

Build a combat interface that makes it easy to activate skills during automatic combat.
The three skills should be strategically important. Players must decide the right moment to use them rather than simply spamming buttons.
6. Weapon System and Upgrades
Create a complete weapon system with different weapon categories.
Possible weapon types:

* Swords
* Greatswords
* Dual Blades
* Axes
* Spears
* Bows
* Crossbows
* Staffs
* Daggers
* Other original fantasy weapons

Every weapon should have:

* Unique pixel-art appearance.
* Weapon-specific attack animations.
* Base damage.
* Attack speed.
* Critical chance or other relevant attributes.
* Rarity.
* Upgrade level.
* Special effects or bonuses for selected weapons.

Include different weapon rarities:

* Common
* Uncommon
* Rare
* Epic
* Legendary
* Mythic

Players should be able to obtain weapons, equip them, compare their stats, and upgrade them.
Implement a weapon enhancement system with increasing costs and upgrade requirements. Higher weapon levels should provide meaningful improvements without making progression unbalanced.
Make weapon upgrades visually noticeable when appropriate, especially for rare and high-tier weapons.
7. Talent and Character Progression
Create a talent system that allows players to improve their characters beyond weapon upgrades.
Include talent categories such as:

* Attack Power
* Critical Damage
* Attack Speed
* Defense
* Maximum Health
* Skill Damage
* Cooldown Reduction
* Elemental Damage
* Special Combat Bonuses

Allow players to spend earned resources or talent points to improve their preferred stats.
The system should support different builds and playstyles instead of forcing every character into the same progression path.
Include:

* Character levels.
* Experience points.
* Level-up rewards.
* Talent points.
* Upgrade requirements.
* Character stat screens.
* Clear progression feedback.

8. Boss Fight System: Cinematic Side-View Combat
Boss fights must have a different presentation from normal wave combat.
When a boss appears, transition into a cinematic combat scene inspired by the dramatic side-view fighting presentation of games like Shadow Fight.
Boss fight layout:

* The player's character appears on the LEFT side.
* The boss appears on the RIGHT side.
* Both characters face each other.
* Stop the normal wave-based automatic running behavior.
* Use a dedicated boss combat scene with cinematic framing.

The distance between the player and boss must depend on their weapon types and combat range.
Player positioning:
For short-range characters using swords, axes, daggers, spears, and similar weapons:

* Position the player closer to the boss.
* Use melee attack animations and appropriate attack distances.
* Make close-range combat feel powerful and impactful.

For long-range characters using bows, crossbows, staffs, and similar weapons:

* Keep the player farther away from the boss.
* Use projectiles, ranged attacks, and appropriate casting animations.
* Maintain a believable distance between both characters.

The boss must also have its own combat range.
For example:

* A melee boss should move closer to the player before attacking.
* A ranged boss should attack from a distance using projectiles or special abilities.
* Some bosses should have both melee and ranged attacks.
* Bosses should have different attack patterns, phases, abilities, and weaknesses.

Do not make every boss behave identically.
9. Interactive Boss Mechanics and Quick-Time Events
One of the most important features is the boss's unique attack mechanics.
Some boss attacks should require the player to interact with the screen instead of simply waiting for damage to happen.
Introduce different interactive mechanics, including:
Tap Mechanics

* Ask the player to tap the screen multiple times within a limited time.
* The number of required taps should depend on the attack.
* Successful interaction allows the player to defend, escape, or counterattack.

Hold Mechanics

* Display a hold indicator.
* Require the player to hold the screen for a specific duration.
* Successful timing should prevent or reduce incoming damage.

Rhythm Mechanics

* Display visual rhythm indicators.
* Require the player to tap at the correct moments.
* Reward accurate timing with a successful dodge, parry, or counterattack.

Other Possible Mechanics

* Swipe in a specific direction.
* Tap a displayed target.
* Follow a visual sequence.
* Time a defensive action.
* Complete a short sequence of interactive prompts.

Each boss should have its own signature mechanics. Do not simply reuse the same quick-time event for every boss.
The interactive prompts must be responsive on both desktop and mobile devices. Make them visually clear, smooth, and properly integrated into the boss's attack animations.
Success or failure should have meaningful consequences. Successful actions can trigger cinematic counters, while failed actions can result in damage or other penalties.
10. Boss Design and Difficulty
Every level should have its own boss encounter.
Bosses must have:

* Unique appearances and animations.
* Large, detailed pixel-art sprites.
* Health bars.
* Distinct attack patterns.
* Special abilities.
* Multiple phases where appropriate.
* Unique sound and visual feedback.
* Different weaknesses and combat behaviors.

Make bosses progressively more challenging throughout the 10 worlds.
The final world should feature significantly more difficult boss encounters and a memorable final boss.
11. User Interface and Game Screens
Create a professional RPG user interface that matches the game's pixel-art aesthetic.
Include the following screens:

1. Main Menu
2. Character Selection
3. World Selection
4. Level Selection
5. Gameplay Screen
6. Boss Fight Screen
7. Character Status
8. Weapon Inventory
9. Weapon Upgrade Screen
10. Talent Tree
11. Equipment Screen
12. Rewards Screen
13. Game Settings

The gameplay HUD should display:

* Character health.
* Character experience or level information.
* Three active skills and their cooldowns.
* Current weapon.
* Current world and level.
* Current wave.
* Enemy and boss health information when relevant.
* Available combat resources.

Keep the interface clean and readable. Do not overcrowd the screen with unnecessary buttons and information.
12. Rewards and Game Economy
Implement a reward system after defeating enemies, completing waves, and defeating bosses.
Possible rewards:

* Gold.
* Experience.
* Weapon upgrade materials.
* Equipment.
* Rare items.
* Character progression materials.

Make rewards relevant to the player's progression.
Boss encounters should provide meaningful rewards, including opportunities to obtain better weapons and upgrade materials.
13. Technical Requirements
Use:

* HTML for the game structure.
* CSS for interface styling and visual presentation.
* JavaScript for the game engine, gameplay systems, combat logic, animations, and interactions.

Choose a suitable rendering approach for a high-quality browser-based 2D game, such as HTML5 Canvas or a suitable JavaScript game framework if it improves performance and maintainability.
Technical expectations:

* Responsive gameplay for desktop and mobile.
* Smooth animation and rendering.
* Efficient asset loading.
* Organized asset folders.
* Reusable character and enemy systems.
* Data-driven world, level, wave, and boss configurations.
* Proper collision and hit detection.
* Organized and maintainable code.
* Consistent game state management.
* Saving and loading player progress using an appropriate persistence system.
* Proper audio management for music, sound effects, and combat feedback.
* No unnecessary page reloads during gameplay.
* Optimize performance without sacrificing visual quality.

Do not put the entire game into one massive JavaScript file. Separate important systems into understandable modules.
14. GitHub Integration
Connect the project to my GitHub account:
GitHub username: `Straw0127`
Requirements:

* Inspect my existing repositories before deciding where the game should be developed.
* Use the appropriate existing repository if I have already provided or selected one.
* Otherwise, prepare a new repository for this game.
* Preserve existing project files and avoid overwriting unrelated work.
* Organize the complete project structure properly.
* Commit meaningful changes with clear commit messages.
* Push the completed and working project to my GitHub repository once GitHub access has been authorized.

Use GitHub's official authentication or authorization process. Never ask me to paste my GitHub password, personal access token, or other private credentials into source code.
15. Asset Integration
I will provide the game assets.
Prepare a clean asset structure for:

* Player characters.
* Character animations.
* Monsters.
* Bosses.
* Weapons.
* Skill effects.
* Backgrounds.
* World environments.
* UI elements.
* Icons.
* Audio.
* Spritesheets.

Inspect the assets I provide and integrate them into the correct systems.
Do not unnecessarily replace my supplied assets with random internet images. Preserve the original asset quality and dimensions where practical.
Make the asset pipeline easy to expand as I provide more characters, enemies, weapons, and animations.
16. Development Priorities
Build the game in a structured way. Prioritize a working foundation before adding all 200 levels.
Recommended implementation sequence:
Phase 1: Core Game Foundation

* Rendering system.
* Pixel-art visual pipeline.
* Camera system.
* Character animation system.
* Basic combat logic.
* Automatic movement and attacks.
* Three-skill interface.

Phase 2: Character and Progression Systems

* 16 playable characters.
* Character-specific skills.
* Weapon inventory.
* Weapon upgrades.
* Talent tree.
* Character progression.

Phase 3: Worlds and Wave System

* 10 world configurations.
* 20 levels per world.
* Up to 20 waves per level.
* Unique monsters and environments.
* Difficulty scaling.
* Reward system.

Phase 4: Boss Combat

* Cinematic side-view boss scenes.
* Boss behavior and attack patterns.
* Character-dependent combat distance.
* Unique boss mechanics.
* Interactive tap, hold, rhythm, and swipe events.

Phase 5: Polish and Optimization

* Visual effects.
* Audio.
* Interface refinement.
* Performance optimization.
* Save/load functionality.
* Full gameplay testing.
* GitHub integration.

17. Final Expectations
I want a visually impressive, polished, and genuinely playable RPG.
Do not cut corners on:

* Graphics.
* Character animations.
* Monster designs.
* Boss encounters.
* Skill effects.
* Weapon designs.
* Camera movement.
* Combat feedback.
* User interface.
* Overall gameplay quality.

Do not fake functionality with buttons that do nothing, static mockups, or nonfunctional menus. Every implemented feature must work.
Do not claim that all 200 levels or all 16 characters are complete unless they are actually implemented and playable. Build reusable systems and progressively populate the content.
The most important gameplay identity is:
Zenonia-inspired pixel-art graphics + dynamic 2D camera presentation + automatic character combat + strategic three-skill gameplay + weapon and talent progression + cinematic Shadow Fight-inspired boss battles with interactive quick-time mechanics.
Make the game feel like a real RPG that players would genuinely enjoy playing, not just a visual concept or a simple browser game demo.


Don't mind the techplay, the title will be unique, not the "TechPlay" title. The Title it wil be SOULSHARD
