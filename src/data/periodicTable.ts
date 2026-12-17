export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'reactive-nonmetal'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export interface ChemicalElement {
  number: number;
  symbol: string;
  name: string;
  atomicMass: string;
  category: ElementCategory;
  group: number;
  period: number;
  xpos: number;
  ypos: number;
  phase: 'Gas' | 'Liquid' | 'Solid';
  electronConfig: string;
  summary: string;
}

export const CATEGORY_META: Record<
  ElementCategory,
  { label: string; color: string; bgClass: string; borderClass: string; textClass: string }
> = {
  'alkali-metal': {
    label: 'Alkali Metal',
    color: '#ef4444',
    bgClass: 'bg-red-500/12',
    borderClass: 'border-red-500/35',
    textClass: 'text-red-600 dark:text-red-300',
  },
  'alkaline-earth': {
    label: 'Alkaline Earth Metal',
    color: '#f59e0b',
    bgClass: 'bg-amber-500/12',
    borderClass: 'border-amber-500/35',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  'transition-metal': {
    label: 'Transition Metal',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/12',
    borderClass: 'border-blue-500/35',
    textClass: 'text-blue-700 dark:text-blue-300',
  },
  'post-transition': {
    label: 'Post-Transition Metal',
    color: '#06b6d4',
    bgClass: 'bg-cyan-500/12',
    borderClass: 'border-cyan-500/35',
    textClass: 'text-cyan-700 dark:text-cyan-300',
  },
  metalloid: {
    label: 'Metalloid',
    color: '#10b981',
    bgClass: 'bg-emerald-500/12',
    borderClass: 'border-emerald-500/35',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  'reactive-nonmetal': {
    label: 'Reactive Nonmetal',
    color: '#8b5cf6',
    bgClass: 'bg-violet-500/12',
    borderClass: 'border-violet-500/35',
    textClass: 'text-violet-700 dark:text-violet-300',
  },
  'noble-gas': {
    label: 'Noble Gas',
    color: '#ec4899',
    bgClass: 'bg-pink-500/12',
    borderClass: 'border-pink-500/35',
    textClass: 'text-pink-700 dark:text-pink-300',
  },
  lanthanide: {
    label: 'Lanthanide',
    color: '#14b8a6',
    bgClass: 'bg-teal-500/12',
    borderClass: 'border-teal-500/35',
    textClass: 'text-teal-700 dark:text-teal-300',
  },
  actinide: {
    label: 'Actinide',
    color: '#f97316',
    bgClass: 'bg-orange-500/12',
    borderClass: 'border-orange-500/35',
    textClass: 'text-orange-700 dark:text-orange-300',
  },
};

type RawElement = [
  number, // number
  string, // symbol
  string, // name
  string, // atomicMass
  ElementCategory,
  number, // group
  number, // period
  number, // xpos (1..18)
  number, // ypos (1..10)
  'Gas' | 'Liquid' | 'Solid',
  string, // electronConfig
  string // summary
];

const RAW_ELEMENTS: RawElement[] = [
  [1, 'H', 'Hydrogen', '1.008', 'reactive-nonmetal', 1, 1, 1, 1, 'Gas', '1s¹', 'Lightest and most abundant chemical element in the universe; forms water with oxygen.'],
  [2, 'He', 'Helium', '4.0026', 'noble-gas', 18, 1, 18, 1, 'Gas', '1s²', 'Colorless, odorless, inert monatomic gas with the lowest boiling point of all elements.'],
  [3, 'Li', 'Lithium', '6.94', 'alkali-metal', 1, 2, 1, 2, 'Solid', '[He] 2s¹', 'Lightest solid element and least dense metal; widely used in rechargeable batteries.'],
  [4, 'Be', 'Beryllium', '9.0122', 'alkaline-earth', 2, 2, 2, 2, 'Solid', '[He] 2s²', 'Stiff, lightweight alkaline earth metal used in aerospace alloys and X-ray windows.'],
  [5, 'B', 'Boron', '10.81', 'metalloid', 13, 2, 13, 2, 'Solid', '[He] 2s² 2p¹', 'Hard, refractory metalloid essential in borosilicate glass and semiconductor doping.'],
  [6, 'C', 'Carbon', '12.011', 'reactive-nonmetal', 14, 2, 14, 2, 'Solid', '[He] 2s² 2p²', 'Tetravalent nonmetal forming the chemical backbone of all known organic life.'],
  [7, 'N', 'Nitrogen', '14.007', 'reactive-nonmetal', 15, 2, 15, 2, 'Gas', '[He] 2s² 2p³', 'Diatomic gas making up ~78% of Earth’s atmosphere; key component of amino acids.'],
  [8, 'O', 'Oxygen', '15.999', 'reactive-nonmetal', 16, 2, 16, 2, 'Gas', '[He] 2s² 2p⁴', 'Highly reactive chalcogen essential for respiration and combustion (~21% of air).'],
  [9, 'F', 'Fluorine', '18.998', 'reactive-nonmetal', 17, 2, 17, 2, 'Gas', '[He] 2s² 2p⁵', 'Most electronegative and chemically reactive of all elements; pale yellow halogen gas.'],
  [10, 'Ne', 'Neon', '20.180', 'noble-gas', 18, 2, 18, 2, 'Gas', '[He] 2s² 2p⁶', 'Inert noble gas producing a bright reddish-orange glow in high-voltage discharge tubes.'],
  [11, 'Na', 'Sodium', '22.990', 'alkali-metal', 1, 3, 1, 3, 'Solid', '[Ne] 3s¹', 'Soft, silvery reactive alkali metal essential for nerve signaling and table salt (NaCl).'],
  [12, 'Mg', 'Magnesium', '24.305', 'alkaline-earth', 2, 3, 2, 3, 'Solid', '[Ne] 3s²', 'Lightweight structural metal central to chlorophyll molecules in plants.'],
  [13, 'Al', 'Aluminium', '26.982', 'post-transition', 13, 3, 13, 3, 'Solid', '[Ne] 3s² 3p¹', 'Most abundant metal in Earth’s crust; corrosion-resistant due to passive oxide layer.'],
  [14, 'Si', 'Silicon', '28.085', 'metalloid', 14, 3, 14, 3, 'Solid', '[Ne] 3s² 3p²', 'Tetravalent metalloid foundational to modern microelectronics and silicate minerals.'],
  [15, 'P', 'Phosphorus', '30.974', 'reactive-nonmetal', 15, 3, 15, 3, 'Solid', '[Ne] 3s² 3p³', 'Reactive nonmetal critical to DNA, RNA, and cellular energy transfer (ATP).'],
  [16, 'S', 'Sulfur', '32.06', 'reactive-nonmetal', 16, 3, 16, 3, 'Solid', '[Ne] 3s² 3p⁴', 'Bright yellow nonmetal used in sulfuric acid production and vulcanized rubber.'],
  [17, 'Cl', 'Chlorine', '35.45', 'reactive-nonmetal', 17, 3, 17, 3, 'Gas', '[Ne] 3s² 3p⁵', 'Yellow-green halogen gas widely used for water disinfection and PVC synthesis.'],
  [18, 'Ar', 'Argon', '39.948', 'noble-gas', 18, 3, 18, 3, 'Gas', '[Ne] 3s² 3p⁶', 'Third most abundant gas in Earth’s atmosphere (~0.93%); used as shielding gas.'],
  [19, 'K', 'Potassium', '39.098', 'alkali-metal', 1, 4, 1, 4, 'Solid', '[Ar] 4s¹', 'Reactive alkali metal vital for intracellular fluid balance and agricultural fertilizers.'],
  [20, 'Ca', 'Calcium', '40.078', 'alkaline-earth', 2, 4, 2, 4, 'Solid', '[Ar] 4s²', 'Essential mineral for bones, teeth, muscle contraction, and limestone minerals.'],
  [21, 'Sc', 'Scandium', '44.956', 'transition-metal', 3, 4, 3, 4, 'Solid', '[Ar] 3d¹ 4s²', 'Silvery-white d-block transition metal used in lightweight aluminium-scandium alloys.'],
  [22, 'Ti', 'Titanium', '47.867', 'transition-metal', 4, 4, 4, 4, 'Solid', '[Ar] 3d² 4s²', 'High strength-to-weight ratio, corrosion-resistant metal used in medical implants and aerospace.'],
  [23, 'V', 'Vanadium', '50.942', 'transition-metal', 5, 4, 5, 4, 'Solid', '[Ar] 3d³ 4s²', 'Ductile transition metal mainly used to produce high-strength structural steel alloys.'],
  [24, 'Cr', 'Chromium', '51.996', 'transition-metal', 6, 4, 6, 4, 'Solid', '[Ar] 3d⁵ 4s¹', 'Hard, lustrous transition metal providing corrosion resistance in stainless steel.'],
  [25, 'Mn', 'Manganese', '54.938', 'transition-metal', 7, 4, 7, 4, 'Solid', '[Ar] 3d⁵ 4s²', 'Essential metal in steelmaking and photosynthetic oxygen evolution in plants.'],
  [26, 'Fe', 'Iron', '55.845', 'transition-metal', 8, 4, 8, 4, 'Solid', '[Ar] 3d⁶ 4s²', 'Most widely used metal globally; carries oxygen in human hemoglobin.'],
  [27, 'Co', 'Cobalt', '58.933', 'transition-metal', 9, 4, 9, 4, 'Solid', '[Ar] 3d⁷ 4s²', 'Ferromagnetic metal found in vitamin B12 and lithium-ion battery cathodes.'],
  [28, 'Ni', 'Nickel', '58.693', 'transition-metal', 10, 4, 10, 4, 'Solid', '[Ar] 3d⁸ 4s²', 'Corrosion-resistant transition metal used in coins, superalloys, and hydrogenation catalysis.'],
  [29, 'Cu', 'Copper', '63.546', 'transition-metal', 11, 4, 11, 4, 'Solid', '[Ar] 3d¹⁰ 4s¹', 'Reddish-orange metal with exceptional electrical and thermal conductivity.'],
  [30, 'Zn', 'Zinc', '65.38', 'transition-metal', 12, 4, 12, 4, 'Solid', '[Ar] 3d¹⁰ 4s²', 'Used to galvanize steel against rust and essential cofactor in hundreds of enzymes.'],
  [31, 'Ga', 'Gallium', '69.723', 'post-transition', 13, 4, 13, 4, 'Solid', '[Ar] 3d¹⁰ 4s² 4p¹', 'Soft metal melting just above room temperature (29.8 °C); used in GaAs semiconductors and LEDs.'],
  [32, 'Ge', 'Germanium', '72.630', 'metalloid', 14, 4, 14, 4, 'Solid', '[Ar] 3d¹⁰ 4s² 4p²', 'Lustrous metalloid semiconductor used in fiber optics and infrared lenses.'],
  [33, 'As', 'Arsenic', '74.922', 'metalloid', 15, 4, 15, 4, 'Solid', '[Ar] 3d¹⁰ 4s² 4p³', 'Classic metalloid used in semiconductor doping (GaAs) and wood preservation.'],
  [34, 'Se', 'Selenium', '78.971', 'reactive-nonmetal', 16, 4, 16, 4, 'Solid', '[Ar] 3d¹⁰ 4s² 4p⁴', 'Photoconductive nonmetal used in solar cells, glass decolorization, and trace nutrition.'],
  [35, 'Br', 'Bromine', '79.904', 'reactive-nonmetal', 17, 4, 17, 4, 'Liquid', '[Ar] 3d¹⁰ 4s² 4p⁵', 'Only nonmetallic element that is liquid at standard room temperature; fuming red-brown halogen.'],
  [36, 'Kr', 'Krypton', '83.798', 'noble-gas', 18, 4, 18, 4, 'Gas', '[Ar] 3d¹⁰ 4s² 4p⁶', 'Trace noble gas used in high-speed photography flashes and energy-efficient windows.'],
  [37, 'Rb', 'Rubidium', '85.468', 'alkali-metal', 1, 5, 1, 5, 'Solid', '[Kr] 5s¹', 'Very soft, reactive alkali metal used in atomic clocks and laser cooling research.'],
  [38, 'Sr', 'Strontium', '87.62', 'alkaline-earth', 2, 5, 2, 5, 'Solid', '[Kr] 5s²', 'Alkaline earth metal producing vivid crimson flames in pyrotechnics.'],
  [39, 'Y', 'Yttrium', '88.906', 'transition-metal', 3, 5, 3, 5, 'Solid', '[Kr] 4d¹ 5s²', 'Rare-earth transition metal used in YAG lasers, LEDs, and superconductors.'],
  [40, 'Zr', 'Zirconium', '91.224', 'transition-metal', 4, 5, 4, 5, 'Solid', '[Kr] 4d² 5s²', 'Corrosion-resistant metal with low neutron absorption, used in nuclear fuel cladding.'],
  [41, 'Nb', 'Niobium', '92.906', 'transition-metal', 5, 5, 5, 5, 'Solid', '[Kr] 4d⁴ 5s¹', 'Ductile refractory metal used in superconducting MRI magnets and high-strength steel.'],
  [42, 'Mo', 'Molybdenum', '95.95', 'transition-metal', 6, 5, 6, 5, 'Solid', '[Kr] 4d⁵ 5s¹', 'High-melting transition metal vital in alloy steels and nitrogen-fixing enzymes.'],
  [43, 'Tc', 'Technetium', '(98)', 'transition-metal', 7, 5, 7, 5, 'Solid', '[Kr] 4d⁵ 5s²', 'Lightest element with no stable isotopes; widely used in medical diagnostic imaging.'],
  [44, 'Ru', 'Ruthenium', '101.07', 'transition-metal', 8, 5, 8, 5, 'Solid', '[Kr] 4d⁷ 5s¹', 'Rare platinum-group metal used in wear-resistant electrical contacts and catalysis.'],
  [45, 'Rh', 'Rhodium', '102.91', 'transition-metal', 9, 5, 9, 5, 'Solid', '[Kr] 4d⁸ 5s¹', 'Highly reflective, corrosion-proof noble metal central to automotive catalytic converters.'],
  [46, 'Pd', 'Palladium', '106.42', 'transition-metal', 10, 5, 10, 5, 'Solid', '[Kr] 4d¹⁰', 'Platinum-group metal capable of absorbing up to 900 times its volume of hydrogen.'],
  [47, 'Ag', 'Silver', '107.87', 'transition-metal', 11, 5, 11, 5, 'Solid', '[Kr] 4d¹⁰ 5s¹', 'Precious metal with the highest electrical and thermal conductivity of any element.'],
  [48, 'Cd', 'Cadmium', '112.41', 'transition-metal', 12, 5, 12, 5, 'Solid', '[Kr] 4d¹⁰ 5s²', 'Soft bluish-white metal used historically in NiCd batteries and nuclear control rods.'],
  [49, 'In', 'Indium', '114.82', 'post-transition', 13, 5, 13, 5, 'Solid', '[Kr] 4d¹⁰ 5s² 5p¹', 'Very soft malleable metal used in indium tin oxide (ITO) touchscreens.'],
  [50, 'Sn', 'Tin', '118.71', 'post-transition', 14, 5, 14, 5, 'Solid', '[Kr] 4d¹⁰ 5s² 5p²', 'Malleable metal alloyed with copper to make bronze and used in lead-free solder.'],
  [51, 'Sb', 'Antimony', '121.76', 'metalloid', 15, 5, 15, 5, 'Solid', '[Kr] 4d¹⁰ 5s² 5p³', 'Lustrous gray metalloid used in flame-retardant materials and lead-acid batteries.'],
  [52, 'Te', 'Tellurium', '127.60', 'metalloid', 16, 5, 16, 5, 'Solid', '[Kr] 4d¹⁰ 5s² 5p⁴', 'Rare silvery-white metalloid used in CdTe thin-film solar panels and thermoelectrics.'],
  [53, 'I', 'Iodine', '126.90', 'reactive-nonmetal', 17, 5, 17, 5, 'Solid', '[Kr] 4d¹⁰ 5s² 5p⁵', 'Dark violet halogen essential for thyroid hormone synthesis and antiseptics.'],
  [54, 'Xe', 'Xenon', '131.29', 'noble-gas', 18, 5, 18, 5, 'Gas', '[Kr] 4d¹⁰ 5s² 5p⁶', 'Dense noble gas used in spacecraft ion thrusters and high-intensity arc lamps.'],
  [55, 'Cs', 'Cesium', '132.91', 'alkali-metal', 1, 6, 1, 6, 'Solid', '[Xe] 6s¹', 'Gold-tinted alkali metal whose hyperfine transition defines the SI second.'],
  [56, 'Ba', 'Barium', '137.33', 'alkaline-earth', 2, 6, 2, 6, 'Solid', '[Xe] 6s²', 'Dense alkaline earth metal used in medical X-ray contrast meals (BaSO₄) and green fireworks.'],
  [57, 'La', 'Lanthanum', '138.91', 'lanthanide', 3, 6, 4, 9, 'Solid', '[Xe] 5d¹ 6s²', 'First element of the lanthanide series; used in camera lenses and nickel-metal hydride batteries.'],
  [58, 'Ce', 'Cerium', '140.12', 'lanthanide', 3, 6, 5, 9, 'Solid', '[Xe] 4f¹ 5d¹ 6s²', 'Most abundant rare-earth element; used in catalytic converters and lighter flints.'],
  [59, 'Pr', 'Praseodymium', '140.91', 'lanthanide', 3, 6, 6, 9, 'Solid', '[Xe] 4f³ 6s²', 'Lanthanide used in high-strength aircraft engine alloys and welder’s protective glass.'],
  [60, 'Nd', 'Neodymium', '144.24', 'lanthanide', 3, 6, 7, 9, 'Solid', '[Xe] 4f⁴ 6s²', 'Key ingredient in NdFeB permanent magnets, the strongest magnets commercially produced.'],
  [61, 'Pm', 'Promethium', '(145)', 'lanthanide', 3, 6, 8, 9, 'Solid', '[Xe] 4f⁵ 6s²', 'Radioactive lanthanide with no stable isotopes; used in miniature nuclear batteries.'],
  [62, 'Sm', 'Samarium', '150.36', 'lanthanide', 3, 6, 9, 9, 'Solid', '[Xe] 4f⁶ 6s²', 'Lanthanide used in high-temperature samarium-cobalt magnets and cancer radiotherapy.'],
  [63, 'Eu', 'Europium', '151.96', 'lanthanide', 3, 6, 10, 9, 'Solid', '[Xe] 4f⁷ 6s²', 'Most reactive lanthanide; produces red and blue phosphors in displays and euro banknotes.'],
  [64, 'Gd', 'Gadolinium', '157.25', 'lanthanide', 3, 6, 11, 9, 'Solid', '[Xe] 4f⁷ 5d¹ 6s²', 'Strongly paramagnetic lanthanide widely used in MRI contrast agents.'],
  [65, 'Tb', 'Terbium', '158.93', 'lanthanide', 3, 6, 12, 9, 'Solid', '[Xe] 4f⁹ 6s²', 'Silvery lanthanide producing bright green fluorescence in lamps and solid-state devices.'],
  [66, 'Dy', 'Dysprosium', '162.50', 'lanthanide', 3, 6, 13, 9, 'Solid', '[Xe] 4f¹⁰ 6s²', 'Added to neodymium magnets to retain magnetization at high electric-motor temperatures.'],
  [67, 'Ho', 'Holmium', '164.93', 'lanthanide', 3, 6, 14, 9, 'Solid', '[Xe] 4f¹¹ 6s²', 'Possesses the highest magnetic permeability of any naturally occurring element.'],
  [68, 'Er', 'Erbium', '167.26', 'lanthanide', 3, 6, 15, 9, 'Solid', '[Xe] 4f¹² 6s²', 'Lanthanide used to amplify optical signals in long-distance fiber-optic cables.'],
  [69, 'Tm', 'Thulium', '168.93', 'lanthanide', 3, 6, 16, 9, 'Solid', '[Xe] 4f¹³ 6s²', 'Least abundant non-radioactive rare-earth metal; used in portable X-ray sources.'],
  [70, 'Yb', 'Ytterbium', '173.05', 'lanthanide', 3, 6, 17, 9, 'Solid', '[Xe] 4f¹⁴ 6s²', 'Lanthanide used in high-precision optical lattice atomic clocks and fiber lasers.'],
  [71, 'Lu', 'Lutetium', '174.97', 'lanthanide', 3, 6, 18, 9, 'Solid', '[Xe] 4f¹⁴ 5d¹ 6s²', 'Densest and hardest lanthanide; used in PET scan detectors and petroleum cracking.'],
  [72, 'Hf', 'Hafnium', '178.49', 'transition-metal', 4, 6, 4, 6, 'Solid', '[Xe] 4f¹⁴ 5d² 6s²', 'High neutron-absorbing refractory metal used in submarine reactors and CPU gate dielectrics.'],
  [73, 'Ta', 'Tantalum', '180.95', 'transition-metal', 5, 6, 5, 6, 'Solid', '[Xe] 4f¹⁴ 5d³ 6s²', 'Extremely corrosion-resistant metal essential for compact high-reliability capacitors.'],
  [74, 'W', 'Tungsten', '183.84', 'transition-metal', 6, 6, 6, 6, 'Solid', '[Xe] 4f¹⁴ 5d⁴ 6s²', 'Highest melting point of all pure metals (3422 °C); used in filaments and carbide tools.'],
  [75, 'Re', 'Rhenium', '186.21', 'transition-metal', 7, 6, 7, 6, 'Solid', '[Xe] 4f¹⁴ 5d⁵ 6s²', 'Dense refractory metal critical to single-crystal jet engine turbine blades.'],
  [76, 'Os', 'Osmium', '190.23', 'transition-metal', 8, 6, 8, 6, 'Solid', '[Xe] 4f¹⁴ 5d⁶ 6s²', 'Densest naturally occurring element (22.59 g/cm³); hard bluish-white platinum-group metal.'],
  [77, 'Ir', 'Iridium', '192.22', 'transition-metal', 9, 6, 9, 6, 'Solid', '[Xe] 4f¹⁴ 5d⁷ 6s²', 'Most corrosion-resistant metal known; enriched in the K-Pg asteroid impact clay layer.'],
  [78, 'Pt', 'Platinum', '195.08', 'transition-metal', 10, 6, 10, 6, 'Solid', '[Xe] 4f¹⁴ 5d⁹ 6s¹', 'Dense noble metal prized in catalysis, laboratory electrodes, and fine jewelry.'],
  [79, 'Au', 'Gold', '196.97', 'transition-metal', 11, 6, 11, 6, 'Solid', '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', 'Malleable, corrosion-free precious metal used in electronics bonding and currency reserves.'],
  [80, 'Hg', 'Mercury', '200.59', 'transition-metal', 12, 6, 12, 6, 'Liquid', '[Xe] 4f¹⁴ 5d¹⁰ 6s²', 'Only metallic element liquid at standard room temperature; historically used in barometers.'],
  [81, 'Tl', 'Thallium', '204.38', 'post-transition', 13, 6, 13, 6, 'Solid', '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹', 'Soft heavy post-transition metal used in specialized infrared optics and cardiac imaging.'],
  [82, 'Pb', 'Lead', '207.2', 'post-transition', 14, 6, 14, 6, 'Solid', '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', 'Dense, malleable metal widely used in radiation shielding and lead-acid storage batteries.'],
  [83, 'Bi', 'Bismuth', '208.98', 'post-transition', 15, 6, 15, 6, 'Solid', '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³', 'Diamagnetic heavy metal famous for iridescent hopper crystals and low-toxicity alloys.'],
  [84, 'Po', 'Polonium', '(209)', 'post-transition', 16, 6, 16, 6, 'Solid', '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴', 'Intensely radioactive element discovered by Marie and Pierre Curie in 1898.'],
  [85, 'At', 'Astatine', '(210)', 'metalloid', 17, 6, 17, 6, 'Solid', '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵', 'Rarest naturally occurring element in Earth’s crust; radioactive halogen-like element.'],
  [86, 'Rn', 'Radon', '(222)', 'noble-gas', 18, 6, 18, 6, 'Gas', '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶', 'Colorless, radioactive noble gas formed from the natural decay of radium and uranium.'],
  [87, 'Fr', 'Francium', '(223)', 'alkali-metal', 1, 7, 1, 7, 'Solid', '[Rn] 7s¹', 'Extremely radioactive, short-lived alkali metal; second rarest naturally occurring element.'],
  [88, 'Ra', 'Radium', '(226)', 'alkaline-earth', 2, 7, 2, 7, 'Solid', '[Rn] 7s²', 'Radioactive alkaline earth metal isolated from pitchblende ore by Marie and Pierre Curie.'],
  [89, 'Ac', 'Actinium', '(227)', 'actinide', 3, 7, 4, 10, 'Solid', '[Rn] 6d¹ 7s²', 'Silvery radioactive metal giving its name to the actinide series; glows faintly blue in air.'],
  [90, 'Th', 'Thorium', '232.04', 'actinide', 3, 7, 5, 10, 'Solid', '[Rn] 6d² 7s²', 'Weakly radioactive actinide more abundant than uranium; researched for molten-salt reactors.'],
  [91, 'Pa', 'Protactinium', '231.04', 'actinide', 3, 7, 6, 10, 'Solid', '[Rn] 5f² 6d¹ 7s²', 'Dense, scarce radioactive actinide intermediate between thorium and uranium decay chains.'],
  [92, 'U', 'Uranium', '238.03', 'actinide', 3, 7, 7, 10, 'Solid', '[Rn] 5f³ 6d¹ 7s²', 'Heavy radioactive actinide serving as primary fuel for nuclear fission power reactors.'],
  [93, 'Np', 'Neptunium', '(237)', 'actinide', 3, 7, 8, 10, 'Solid', '[Rn] 5f⁴ 6d¹ 7s²', 'First synthetic transuranium actinide element, produced as a byproduct in nuclear reactors.'],
  [94, 'Pu', 'Plutonium', '(244)', 'actinide', 3, 7, 9, 10, 'Solid', '[Rn] 5f⁶ 7s²', 'Radioactive actinide used in deep-space radioisotope thermoelectric generators (RTGs).'],
  [95, 'Am', 'Americium', '(243)', 'actinide', 3, 7, 10, 10, 'Solid', '[Rn] 5f⁷ 7s²', 'Synthetic actinide commonly used in tiny quantities inside ionization smoke detectors.'],
  [96, 'Cm', 'Curium', '(247)', 'actinide', 3, 7, 11, 10, 'Solid', '[Rn] 5f⁷ 6d¹ 7s²', 'Radioactive actinide used in alpha-particle X-ray spectrometers on Mars rovers.'],
  [97, 'Bk', 'Berkelium', '(247)', 'actinide', 3, 7, 12, 10, 'Solid', '[Rn] 5f⁹ 7s²', 'Synthetic transuranic actinide first synthesized in Berkeley, California in 1949.'],
  [98, 'Cf', 'Californium', '(251)', 'actinide', 3, 7, 13, 10, 'Solid', '[Rn] 5f¹⁰ 7s²', 'Strong neutron emitter used in reactor startup sources and mineral analysis.'],
  [99, 'Es', 'Einsteinium', '(252)', 'actinide', 3, 7, 14, 10, 'Solid', '[Rn] 5f¹¹ 7s²', 'Synthetic radioactive actinide named after Albert Einstein; discovered in 1952.'],
  [100, 'Fm', 'Fermium', '(257)', 'actinide', 3, 7, 15, 10, 'Solid', '[Rn] 5f¹² 7s²', 'Heaviest element producible by neutron bombardment of lighter elements.'],
  [101, 'Md', 'Mendelevium', '(258)', 'actinide', 3, 7, 16, 10, 'Solid', '[Rn] 5f¹³ 7s²', 'Synthetic actinide named in honor of periodic table creator Dmitri Mendeleev.'],
  [102, 'No', 'Nobelium', '(259)', 'actinide', 3, 7, 17, 10, 'Solid', '[Rn] 5f¹⁴ 7s²', 'Synthetic actinide element named after Alfred Nobel; exhibits stable +2 oxidation state.'],
  [103, 'Lr', 'Lawrencium', '(266)', 'actinide', 3, 7, 18, 10, 'Solid', '[Rn] 5f¹⁴ 7s² 7p¹', 'Final member of the actinide series, named after cyclotron inventor Ernest Lawrence.'],
  [104, 'Rf', 'Rutherfordium', '(267)', 'transition-metal', 4, 7, 4, 7, 'Solid', '[Rn] 5f¹⁴ 6d² 7s²', 'First transactinide superheavy element, named after physicist Ernest Rutherford.'],
  [105, 'Db', 'Dubnium', '(268)', 'transition-metal', 5, 7, 5, 7, 'Solid', '[Rn] 5f¹⁴ 6d³ 7s²', 'Synthetic superheavy element named after the Joint Institute for Nuclear Research in Dubna.'],
  [106, 'Sg', 'Seaborgium', '(269)', 'transition-metal', 6, 7, 6, 7, 'Solid', '[Rn] 5f¹⁴ 6d⁴ 7s²', 'Synthetic group 6 element named after nuclear chemist Glenn T. Seaborg.'],
  [107, 'Bh', 'Bohrium', '(270)', 'transition-metal', 7, 7, 7, 7, 'Solid', '[Rn] 5f¹⁴ 6d⁵ 7s²', 'Synthetic superheavy element named in honor of atomic physicist Niels Bohr.'],
  [108, 'Hs', 'Hassium', '(277)', 'transition-metal', 8, 7, 8, 7, 'Solid', '[Rn] 5f¹⁴ 6d⁶ 7s²', 'Synthetic element named after the German state of Hesse, where GSI Darmstadt is located.'],
  [109, 'Mt', 'Meitnerium', '(278)', 'transition-metal', 9, 7, 9, 7, 'Solid', '[Rn] 5f¹⁴ 6d⁷ 7s²', 'Synthetic superheavy element honoring nuclear fission pioneer Lise Meitner.'],
  [110, 'Ds', 'Darmstadtium', '(281)', 'transition-metal', 10, 7, 10, 7, 'Solid', '[Rn] 5f¹⁴ 6d⁸ 7s²', 'Synthetic group 10 element discovered at GSI in Darmstadt, Germany.'],
  [111, 'Rg', 'Roentgenium', '(282)', 'transition-metal', 11, 7, 11, 7, 'Solid', '[Rn] 5f¹⁴ 6d⁹ 7s²', 'Synthetic superheavy element named after Wilhelm Röntgen, discoverer of X-rays.'],
  [112, 'Cn', 'Copernicium', '(285)', 'transition-metal', 12, 7, 12, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s²', 'Synthetic group 12 element honoring astronomer Nicolaus Copernicus.'],
  [113, 'Nh', 'Nihonium', '(286)', 'post-transition', 13, 7, 13, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹', 'First element discovered in Asia (RIKEN, Japan); derived from Nihon (Japan).'],
  [114, 'Fl', 'Flerovium', '(289)', 'post-transition', 14, 7, 14, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²', 'Superheavy element near the theoretical island of stability, named after Georgy Flyorov.'],
  [115, 'Mc', 'Moscovium', '(290)', 'post-transition', 15, 7, 15, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³', 'Synthetic superheavy group 15 element named after the Moscow region.'],
  [116, 'Lv', 'Livermorium', '(293)', 'post-transition', 16, 7, 16, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴', 'Synthetic group 16 element honoring Lawrence Livermore National Laboratory.'],
  [117, 'Ts', 'Tennessine', '(294)', 'metalloid', 17, 7, 17, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵', 'Second-heaviest known element, named in recognition of Tennessee research institutions.'],
  [118, 'Og', 'Oganesson', '(294)', 'noble-gas', 18, 7, 18, 7, 'Solid', '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶', 'Heaviest confirmed element on the periodic table, named after nuclear physicist Yuri Oganessian.'],
];

export const PERIODIC_ELEMENTS: ChemicalElement[] = RAW_ELEMENTS.map((item) => ({
  number: item[0],
  symbol: item[1],
  name: item[2],
  atomicMass: item[3],
  category: item[4],
  group: item[5],
  period: item[6],
  xpos: item[7],
  ypos: item[8],
  phase: item[9],
  electronConfig: item[10],
  summary: item[11],
}));
