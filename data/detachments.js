/* DETACHMENTS. Add or edit entries in DET.
   rules   : [title, source, [[label, text], ...]]   (text may use [[keyword-id|label]] links)
   strats  : [[name, CP], ...]
   grants  : keywords/notes given to matching units (f = which units, k = keywords added, n = note, role = move to another group)
   kwn     : extra note shown inside a keyword popup while this detachment is selected
   dp      : Detachment Points (the page allows 3 in total) */
const HA = {swarming:['Swarming Instincts','attacks vs enemy Infantry or Swarm gain [[sustained-hits|Sustained Hits 1]]','sustained-hits','Sustained Hits 1'],
 aggression:['Hyper-aggression','attacks vs enemy Monster or Vehicle gain [[lethal-hits|Lethal Hits]]','lethal-hits','Lethal Hits'],
 predators:['Hive Predators','a Critical Hit vs an enemy Character unit gives the attack [[precision|Precision]]','precision','Precision']};
const BASE = [['Insane Bravery',1],['Command Re-roll',1]];
const DET = [
{id:'ambush-predators',name:'Ambush Predators',short:'Ambush',dp:1,tags:['Configuration','Disruption'],strats:[],
 rules:[['Mindhunger','Tyranids Faction Pack p.2',[['Select','friendly Deathleaper / Lictor / Neurolictor units, and among them Lictor / Neurolictor'],['Result','all selected gain [[deep-strike|Deep Strike]]; a Lictor / Neurolictor attacking a Character unit can re-roll hit rolls of 1']]],
 ['Deep Strike','Core Rules p.80',[['Restriction','all models of the unit need it'],['Timing','the unit performs an ingress move'],['Result','it may arrive anywhere beyond 8" horizontally of every enemy unit; the enemy deployment zone does not bar it (optional)']]]],
 grants:[{f:u=>/Deathleaper|Lictor/.test(u.n),k:['Deep Strike'],n:'Mindhunger: gains [[deep-strike|Deep Strike]]; Lictor / Neurolictor re-roll hit rolls of 1 vs Characters.'}],
 kwn:{'deep-strike':'Mindhunger gives Deathleaper, Lictors and Neurolictors Deep Strike.'}},
{id:'assimilation-swarm',name:'Assimilation Swarm',short:'Assimilation',dp:2,tags:['Configuration','Priority Assets'],strats:[['Broodguard Impulse',1],['Reclaim Biomass',1],['Tyrannoformed',1]],
 rules:[['Feed the Swarm','Tyranids codex 10e p.70',[['Limits','no unit can be regenerated more than once per phase'],['Timing','your Command phase'],['Select','for each Harvester unit in your army, you may Regenerate 1 friendly Tyranids unit within 6" of it'],['Result','choose 1 per regeneration: return 1 destroyed Infantry model (not Characters) at full wounds (Endless Multitude: up to 3 models instead), or restore up to D3+1 lost wounds to 1 model']]]],
 grants:[{f:u=>has(u,'Harvester'),n:'Feed the Swarm: this Harvester can Regenerate a Tyranids unit within 6" in your Command phase.'}],
 kwn:{'endless-multitude':'Feed the Swarm returns up to 3 destroyed models instead of 1.'}},
{id:'crusher-stampede',name:'Crusher Stampede',short:'Stampede',dp:2,tags:['Configuration','Purge the Foe'],strats:[],
 rules:[['Enraged Behemoths','Tyranids codex 10e p.66',[['Restriction','Tyranids Monster models and units in your army'],['Attacks','unit at Starting Strength: Hit roll +1; below Half-strength: Wound roll +1 as well'],['Objective Control','unit at Starting Strength (not Battle-shocked): OC of its models +2']]]],
 grants:[{f:u=>has(u,'Monster'),n:'Enraged Behemoths: Hit roll +1 at Starting Strength, Wound roll +1 too below Half-strength; OC +2 at Starting Strength.'}],
 kwn:{monster:'Enraged Behemoths boosts your Monsters (hit, wound and OC bonuses).'}},
{id:'invasion-fleet',name:'Invasion Fleet',short:'Fleet',dp:3,tags:['Configuration','Take and Hold','Priority Assets'],strats:[['Predatory Imperative',1],['Endless Swarm',1]],
 rules:[['Hyper-adaptations','Tyranids Faction Pack / codex',[['Timing','opening of battle round 1'],['Select','1 of 3 Hyper-adaptations, active for your Tyranids units'],['Duration','rest of the battle'],['Note','Predatory Imperative can add a second one for a turn (cannot repeat the first)']]]],
 hyper:true,grants:[{f:()=>true,get k(){return [HA[hyper][3]]},get n(){return HA[hyper][0]+': '+HA[hyper][1]}}],
 get kwn(){return {[HA[hyper][2]]:HA[hyper][0]+' is your active Hyper-adaptation: '+HA[hyper][1]}}},
{id:'subterranean-assault',name:'Subterranean Assault',short:'Subterranean',dp:3,tags:['Configuration','Disruption','Reconnaissance'],strats:[['Adaptive Optimisation',1]],
 rules:[['Keywords','Tyranids Faction Pack p.5',[['Restriction','Mawloc and Trygon units in your army'],['Result','Muster Armies step: up to 2 Trygon models become Character; they gain Burrower permanently']]],
 ['Surprise Assault','Tyranids codex 10e p.73',[['Restriction','your army'],['Markers','an enemy model (not Aircraft) ending a move within 3" of one of your Tunnel Markers is taken off the battlefield'],['Attackers','Tyranids hit rolls of 1 may be re-rolled'],['Reinforcements','a Reserves unit may arrive wholly within 9" of a Tunnel Marker you own and over 6" horizontally from enemy units'],['Burrower','when a Burrower unit leaves Reserves, place a 40mm Tunnel Marker within 1" of it and over 3" from enemy units']]]],
 grants:[{f:u=>/Mawloc|Trygon/.test(u.n),k:['Burrower'],n:'Keywords: gains Burrower permanently; up to 2 Trygons become Characters.'}],
 kwn:{}},
{id:'synaptic-nexus',name:'Synaptic Nexus',short:'Nexus',dp:2,tags:['Configuration','Disruption'],strats:[['Imperative Dominance',1],['The Smothering Shadow',1],['Synaptic Channelling',1]],
 rules:[['Synaptic Imperatives','Tyranids codex 10e',[['Limits','each Imperative at most once per battle'],['Timing','opening of every battle round'],['Select','1 of the 3 below (optional)'],['Synaptic Augmentation','5+ invulnerable save for every model'],['Surging Vitality','Advance and Charge rolls +1'],['Goaded to Slaughter','melee Hit rolls +1'],['Duration','that battle round only; applies to Tyranids units within [[synapse|Synapse]] Range of your army']]]],
 grants:[],kwn:{synapse:'Synaptic Imperatives only apply to Tyranids units within Synapse Range of your army.'}},
{id:'talons-of-the-norn-queen',name:'Talons of the Norn Queen',short:'Talons',dp:1,tags:['Configuration','Take and Hold'],strats:[['Catalytic Biofortification',1]],
 rules:[['Protean Purpose','Tyranids Faction Pack p.3',[['Limits','each unit, once per battle'],['Timing','your Command phase'],['Result','(optional) a new selection for Singular Purpose on this unit overrides the existing one']]],
 ['Higher Imperatives','Tyranids Faction Pack p.3',[['Result','Protean Purpose is gained by every friendly Norn Emissary / Norn Assimilator unit']]]],
 grants:[{f:u=>/Norn (Emissary|Assimilator)/.test(u.n),n:'Protean Purpose: may change its Singular Purpose once per battle.'}],kwn:{}},
{id:'unending-swarm',name:'Unending Swarm',short:'Unending',dp:2,tags:['Configuration','Take and Hold'],strats:[['Synaptic Goading',1],['Unending Waves',2]],
 rules:[['Insurmountable Odds','Tyranids codex 10e p.68',[['Timing','once an enemy unit\'s Shooting phase attacks are resolved (opponent\'s turn)'],['Condition','the shooting destroyed a model of a friendly Endless Multitude unit'],['Result','your choice: that unit makes a surge move of up to D6"']]]],
 grants:[{f:u=>has(u,'Endless Multitude'),n:'Insurmountable Odds: may surge up to D6" after losing a model to shooting.'}],
 kwn:{'endless-multitude':'Insurmountable Odds lets these units surge up to D6" after losing a model to shooting.'}},
{id:'vanguard-onslaught',name:'Vanguard Onslaught',short:'Vanguard',dp:2,tags:['Configuration','Reconnaissance'],strats:[],
 rules:[['Vanguard Prime','Tyranids codex 10e p.72',[['Result','Deathleaper never has a Hunter Organism rule, whoever leads your army; it is eligible to be your Warlord']]],
 ['Questing Tendrils','Tyranids codex 10e p.72',[['Restriction','units that have this ability'],['Result','Tyranids units can charge after a Fall Back this turn; Vanguard Invader units can charge after they Advanced this turn']]]],
 grants:[{f:u=>/Deathleaper/.test(u.n),n:'Vanguard Prime: no Hunter Organism rule; can be your Warlord.'}],kwn:{}},
{id:'warrior-bioform-onslaught',name:'Warrior Bioform Onslaught',short:'Bioform',dp:1,tags:['Configuration','Take and Hold'],strats:[],
 rules:[['Leader-beasts','Tyranids Faction Pack p.4',[['Select','Tyranid Warriors / Tyranid Prime with Lash Whip / Winged Tyranid Prime models in your army, and friendly Tyranid Warriors with Ranged or Melee Bio-weapons units'],['Result','the models gain a 5+ invulnerable save; the units gain [[battleline|Battleline]]']]]],
 grants:[{f:u=>/^Tyranid Warriors|Winged Tyranid Prime|Lash/.test(u.n),k:['Battleline'],role:'Battleline',n:'Leader-beasts: gains Battleline; selected models get a 5+ invulnerable save.'}],
 kwn:{battleline:'Leader-beasts makes Tyranid Warriors units Battleline.'}}
];
